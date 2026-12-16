import {mp4,webm} from './vendor.js'

function h264Level(width, height, fps) {
  const blocks = Math.ceil(width / 16) * Math.ceil(height / 16)
  const rate = blocks * fps
  if (blocks <= 3600 && rate <= 108000) return '1f'
  if (blocks <= 8192 && rate <= 245760) return '28'
  if (blocks <= 8704 && rate <= 522240) return '2a'
  return rate <= 983040 ? '33' : '34'
}

async function* formats(width, height, fps) {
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
        const {supported} = await VideoEncoder.isConfigSupported(config)
        if (supported) yield {format, config, track}
      } catch {
        // Some browsers reject unfamiliar codec strings instead of reporting false.
      }
    }
  }
  if (!globalThis.MediaRecorder || !globalThis.HTMLCanvasElement?.prototype.captureStream) return
  for (const mimeType of ['video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      yield {format: mimeType.startsWith('video/mp4') ? 'MP4' : 'WebM', mimeType, bitrate}
    }
  }
}

export async function videoFormat(width, height, fps) {
  for await (const option of formats(width, height, fps)) return option.format
  return null
}

function checkCancelled(signal) {
  if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError')
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

async function encodeFrames(settings, {format, config, track}) {
  const {canvas, draw, width, height, fps, duration, signal, progress} = settings
  const container = format === 'MP4' ? mp4 : webm
  const target = new container.ArrayBufferTarget()
  const video = {codec: track, width, height, frameRate: fps}
  const options = {target, video}
  if (format === 'MP4') options.fastStart = 'in-memory'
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
    const count = Math.ceil(duration * fps)
    const microseconds = index => Math.round(index * 1e6 / fps)
    let lastYield = performance.now()
    for (let index = 0; index < count; index++) {
      // Bound the number of GPU frames in flight and give cancellation time to run.
      while (encoder.encodeQueueSize >= 5 || performance.now() - lastYield > 32) {
        await delay(0)
        lastYield = performance.now()
        checkCancelled(signal)
        if (failure) throw failure
      }
      checkCancelled(signal)
      if (failure) throw failure
      draw(index === count - 1 ? duration : index / fps)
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
    await encoder.flush()
    if (failure) throw failure
    if (written !== count) throw new Error('The video encoder dropped frames.')
    muxer.finalize()
    return new Blob([target.buffer], {type: 'video/' + format.toLowerCase()})
  } finally {
    signal?.removeEventListener('abort', close)
    close()
  }
}

// Older browsers can capture the WebGL canvas in real time.
async function recordCanvas(settings, {mimeType, bitrate}) {
  const {canvas, draw, fps, duration, signal, progress} = settings
  const stream = canvas.captureStream(fps)
  let recorder, failure
  const chunks = []
  try {
    recorder = new MediaRecorder(stream, {mimeType, videoBitsPerSecond: bitrate})
    const stopped = new Promise(resolve => {
      recorder.ondataavailable = event => {
        if (event.data.size) chunks.push(event.data)
      }
      recorder.onerror = event => { failure = event.error || new Error('Recording failed.') }
      recorder.onstop = resolve
    })
    recorder.start()
    const start = performance.now()
    let elapsed = 0
    while (true) {
      checkCancelled(signal)
      if (failure) throw failure
      if (recorder.state === 'inactive') throw new Error('Recording ended early.')
      draw(elapsed)
      stream.getVideoTracks()[0].requestFrame?.()
      if (elapsed === duration) break
      progress?.(elapsed / duration)
      const next = Math.min(duration, (Math.floor(elapsed * fps) + 1) / fps)
      await delay(Math.max(1, start + next * 1000 - performance.now()))
      elapsed = Math.min(duration, (performance.now() - start) / 1000)
    }
    await delay(1000 / fps)
    recorder.stop()
    await stopped
    if (failure) throw failure
    if (!chunks.length) throw new Error('The video recorder produced an empty file.')
    return new Blob(chunks, {type: mimeType.split(';')[0]})
  } finally {
    if (recorder && recorder.state !== 'inactive') recorder.stop()
    for (const track of stream.getTracks()) track.stop()
  }
}

export async function renderVideo(settings) {
  const {width, height, fps, duration, signal, progress} = settings
  if (![width, height, fps, duration].every(value => Number.isFinite(value) && value > 0)) {
    throw new Error('Choose a valid video size, frame rate and duration.')
  }
  checkCancelled(signal)
  let lastError
  for await (const option of formats(width, height, fps)) {
    checkCancelled(signal)
    progress?.(0)
    try {
      const encode = option.config ? encodeFrames : recordCanvas
      const blob = await encode(settings, option)
      checkCancelled(signal)
      progress?.(1)
      return {blob, extension: option.format.toLowerCase()}
    } catch (error) {
      checkCancelled(signal)
      // A supported hardware encoder can still be unavailable at runtime.
      if (!['NotSupportedError', 'EncodingError', 'OperationError'].includes(error.name)) throw error
      lastError = error
    }
  }
  throw lastError || new Error('This browser does not support video export. Try a current desktop browser.')
}
