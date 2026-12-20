import {mp4,webm} from './vendor.js?v=6'

function h264Level(width, height, fps) {
  const blocks = Math.ceil(width / 16) * Math.ceil(height / 16)
  const rate = blocks * fps
  if (blocks <= 3600 && rate <= 108000) return '1f'
  if (blocks <= 8192 && rate <= 245760) return '28'
  if (blocks <= 8704 && rate <= 522240) return '2a'
  return rate <= 983040 ? '33' : '34'
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

function checkCancelled(signal) {
  if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError')
}

// Some browsers stop dispatching codec events after a GPU reset. Never leave
// the export dialog blocked waiting for an encoder or a missing recorder stop.
async function bounded(promise, signal, ms = 15000) {
  let timer, cancel
  const limit = new Promise((_, reject) => {
    cancel = () => reject(new DOMException('Export cancelled', 'AbortError'))
    signal?.addEventListener('abort', cancel)
    if (signal?.aborted) cancel()
    timer = setTimeout(() => reject(new Error('The video encoder stopped responding.')), ms)
  })
  try {
    return await Promise.race([promise, limit])
  } finally {
    signal?.removeEventListener('abort', cancel)
    clearTimeout(timer)
  }
}

async function* formats(width, height, fps, signal) {
  const bitrate = Math.round(Math.max(2e6, Math.min(60e6, width * height * fps * 0.19)))
  if (globalThis.VideoEncoder?.isConfigSupported && globalThis.VideoFrame) {
    const level = h264Level(width, height, fps)
    const codecs = [
      ['MP4', 'avc1.4200' + level, 'avc'],
      ['MP4', 'avc1.6400' + level, 'avc'],
      ['WebM', 'vp09.00.51.08', 'V_VP9'],
      ['WebM', 'vp8', 'V_VP8']
    ]
    for (const [format, codec, track] of codecs) {
      const config = {codec, width, height, framerate: fps, bitrate}
      if (format === 'MP4') config.avc = {format: 'avc'}
      try {
        const {supported} = await bounded(VideoEncoder.isConfigSupported(config), signal, 2200)
        if (supported) yield {format, config, track}
      } catch {
        checkCancelled(signal)
        // Some browsers reject unfamiliar codec strings instead of reporting false.
      }
    }
  }
  if (!globalThis.MediaRecorder || !globalThis.HTMLCanvasElement?.prototype.captureStream) return
  if (!MediaRecorder.isTypeSupported) {
    yield {format: 'video', bitrate}
    return
  }
  for (const mimeType of ['video/mp4', 'video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) {
    try {
      if (MediaRecorder.isTypeSupported(mimeType))
        yield {format: mimeType.startsWith('video/mp4') ? 'MP4' : 'WebM', mimeType, bitrate}
    } catch { /* Continue probing the remaining recorder formats. */ }
  }
}

export async function videoFormat(width, height, fps, framesOnly = false) {
  for await (const option of formats(width, height, fps)) {
    if (option.config || !framesOnly) return option.format
  }
  return null
}

// Keep the encoded bytes in immutable pieces instead of accumulating frame
// data, growing a second output buffer and copying it all again on finalize.
// Both muxers patch earlier offsets when writing file headers and seek data.
function movieTarget(container, format) {
  const size = 1024 * 1024
  const parts = []
  const target = new container.StreamTarget({
    chunked: true,
    chunkSize: size,
    onData(data, position) {
      const index = Math.floor(position / size)
      const start = position % size
      const old = parts[index] || new Blob()
      parts[index] = new Blob([
        old.slice(0, start),
        new Uint8Array(Math.max(0, start - old.size)),
        data,
        old.slice(start + data.length)
      ])
    }
  })
  return {
    target,
    blob() {
      for (let i = 0; i < parts.length - 1; i++) {
        const part = parts[i] || new Blob()
        if (part.size < size) parts[i] = new Blob([part, new Uint8Array(size - part.size)])
      }
      return new Blob(parts, {type: 'video/' + format.toLowerCase()})
    }
  }
}

async function encodeFrames(settings, {format, config, track}) {
  const {canvas, draw, width, height, fps, duration, signal, progress} = settings
  const container = format === 'MP4' ? mp4 : webm
  const count = Math.ceil(duration * fps)
  const output = movieTarget(container, format)
  const video = {codec: track, width, height, frameRate: fps}
  const options = {target: output.target, video}
  if (format === 'MP4') options.fastStart = {expectedVideoChunks: count}
  const muxer = new container.Muxer(options)
  let failure
  let written = 0
  const encoder = new VideoEncoder({
    output(chunk, metadata) {
      try {
        muxer.addVideoChunk(chunk, metadata)
        written++
      } catch (error) {
        failure = error
      }
    },
    error(error) { failure = error }
  })
  const close = () => {
    if (encoder.state !== 'closed') encoder.close()
  }
  signal?.addEventListener('abort', close)
  try {
    encoder.configure(config)
    const maxQueue = width * height >= 1920 * 1080 ? 2 : 4
    const microseconds = index => Math.round(index * 1e6 / fps)
    let lastYield = performance.now()
    for (let index = 0; index < count; index++) {
      // Bound the number of GPU frames in flight and give cancellation time to run.
      const waitStart = performance.now()
      while (encoder.encodeQueueSize >= maxQueue || performance.now() - lastYield > 32) {
        await delay(encoder.encodeQueueSize >= maxQueue ? 4 : 0)
        lastYield = performance.now()
        checkCancelled(signal)
        if (failure) throw failure
        if (lastYield - waitStart > 15000 && encoder.encodeQueueSize >= maxQueue)
          throw new Error('The encoder queue stopped responding.')
      }
      checkCancelled(signal)
      if (failure) throw failure
      await draw(index === count - 1 ? duration : index / fps)
      const timestamp = microseconds(index)
      const frame = new VideoFrame(canvas, {
        timestamp, duration: microseconds(index + 1) - timestamp
      })
      try {
        encoder.encode(frame, {keyFrame: index % Math.round(fps * 2) === 0})
      } finally {
        frame.close()
      }
      progress?.((index + 1) / (count + 1))
    }
    await bounded(encoder.flush(), signal)
    if (failure) throw failure
    if (written !== count) throw new Error('The video encoder dropped frames.')
    muxer.finalize()
    return output.blob()
  } finally {
    signal?.removeEventListener('abort', close)
    close()
  }
}

// Older browsers can capture the WebGL canvas in real time.
async function recordCanvas(settings, {mimeType, bitrate}) {
  const {canvas, draw, fps, duration, signal, progress} = settings
  await draw(0)
  const stream = canvas.captureStream(fps)
  let recorder, failure
  const chunks = []
  try {
    const track = stream.getVideoTracks()[0]
    if (!track) throw new Error('No video track was available.')
    recorder = new MediaRecorder(stream, {mimeType, videoBitsPerSecond: bitrate})
    const stopped = new Promise(resolve => {
      recorder.ondataavailable = event => {
        if (event.data.size) chunks.push(event.data)
      }
      recorder.onerror = event => {
        failure = event.error || new Error('Recording failed.')
        resolve()
      }
      recorder.onstop = resolve
    })
    recorder.start(1000)
    const start = performance.now()
    let elapsed = 0
    while (true) {
      checkCancelled(signal)
      if (failure) throw failure
      if (recorder.state === 'inactive') throw new Error('Recording ended early.')
      if (track.readyState === 'ended') throw new Error('Recording was interrupted.')
      await draw(elapsed)
      track.requestFrame?.()
      if (elapsed === duration) break
      progress?.(elapsed / duration)
      const next = Math.min(duration, (Math.floor(elapsed * fps) + 1) / fps)
      await delay(Math.max(1, start + next * 1000 - performance.now()))
      elapsed = Math.min(duration, (performance.now() - start) / 1000)
    }
    await delay(1000 / fps)
    checkCancelled(signal)
    recorder.stop()
    await bounded(stopped, signal)
    if (failure) throw failure
    if (!chunks.length) throw new Error('The video recorder produced an empty file.')
    const type = (chunks[0].type || recorder.mimeType || mimeType || '').split(';')[0].toLowerCase()
    if (!['video/mp4', 'video/webm'].includes(type)) throw new Error('Unrecognized recording format.')
    return new Blob(chunks, {type})
  } finally {
    try {
      if (recorder && recorder.state !== 'inactive') recorder.stop()
    } catch { /* A failed recorder may already be closing. */ }
    for (const track of stream.getTracks()) track.stop()
  }
}

export async function renderVideo(settings) {
  const {width, height, fps, duration, signal, progress} = settings
  if (![width, height, fps, duration].every(value => Number.isFinite(value) && value > 0)) {
    throw new Error('Choose a valid video size, frame rate and duration.')
  }
  checkCancelled(signal)
  let lastError, drawingFailed = false
  const guarded = {
    ...settings,
    draw(time) {
      try {
        const result = settings.draw(time)
        return result?.catch(error => { drawingFailed = true; throw error })
      } catch (error) {
        drawingFailed = true
        throw error
      }
    }
  }
  for await (const option of formats(width, height, fps, signal)) {
    checkCancelled(signal)
    if (settings.framesOnly && !option.config) break
    if (lastError || !option.config)
      settings.status?.(option.config ? 'Trying another ' + option.format + ' encoder…' : 'Recording in real time. Keep this tab open.')
    progress?.(0)
    try {
      const encode = option.config ? encodeFrames : recordCanvas
      const blob = await encode(guarded, option)
      checkCancelled(signal)
      if (!blob.size) throw new Error('The encoder produced an empty file.')
      progress?.(1)
      return {blob, extension: blob.type.split('/')[1], mode: option.config ? 'frames' : 'realtime'}
    } catch (error) {
      checkCancelled(signal)
      // Encoder/recorder failures have inconsistent names across engines.
      // Only a failure in our own drawing code should skip the other codecs.
      if (drawingFailed) throw error
      lastError = error
    }
  }
  throw lastError || new Error('This browser does not support video export. Try a current desktop browser.')
}
