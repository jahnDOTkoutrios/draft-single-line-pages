import { nextView } from './view.js?v=16'
import { paperRenderer } from '../animation/sequence.js?v=16'

const el = id => document.getElementById(id)
const filenames = { angled: '3d', top: 'overhead', follow: 'follow', attached: 'mounted' }

// Keep the raster preview intact underneath. Only the small display layer
// gets the pending tint and corner marks, never the canvas encoded as PNG.
function tracePreview(screen, preview, frame) {
  const layer = document.createElement('canvas')
  layer.className = 'tracePreview'
  layer.setAttribute('aria-hidden', 'true')
  layer.width = preview.width
  layer.height = preview.height
  const ctx = layer.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  ctx.fillStyle = 'rgba(20, 24, 30, .14)'
  ctx.fillRect(0, 0, layer.width, layer.height)
  screen.append(layer)
  const px = x => Math.round(x * layer.width / frame.width)
  const py = y => Math.round(y * layer.height / frame.height)
  return {
    update({ x, y, w, h, image }) {
      // Round shared boundaries once, including on the smaller retry grid.
      const left = px(x), top = py(y), right = px(x + w), bottom = py(y + h)
      const width = right - left, height = bottom - top
      ctx.clearRect(left, top, width, height)
      if (image) {
        ctx.drawImage(image, x, y, w, h, left, top, width, height)
        return
      }
      ctx.save()
      ctx.lineWidth = 3
      ctx.strokeStyle = '#fff'
      ctx.shadowColor = '#0006'
      ctx.shadowBlur = 4
      ctx.beginPath()
      for (const [cx, dx] of [[left + 8, 1], [right - 8, -1]]) {
        for (const [cy, dy] of [[top + 8, 1], [bottom - 8, -1]]) {
          ctx.moveTo(cx + dx * 17, cy)
          ctx.lineTo(cx, cy)
          ctx.lineTo(cx, cy + dy * 17)
        }
      }
      ctx.stroke()
      ctx.restore()
    },
    dispose() {
      layer.remove()
      layer.width = layer.height = 1
    },
  }
}

// Both shortcuts start with a lightweight preview of one frozen frame.
// Only Render PNG can start a high-resolution render or load the ray tracer.
export async function exportDrawing(rig, { shot, point }, cameras) {
  const dialog = el('exportPreview')
  const busy = el('exportProgress')
  const bar = busy.querySelector('progress')
  const message = el('renderStatus')
  const percent = el('renderPercent')
  const cancel = el('cancelPNG')
  const errorText = el('exportError')
  const picker = el('exportCameras')
  const screen = el('exportFrame')
  const previewCanvas = screen.querySelector('canvas')
  const image = screen.querySelector('img')
  const trace = el('rayTrace')
  const render = el('renderPNG')
  const link = el('downloadPNG')
  const hint = el('exportSaveHint')
  const surfaceOnly = !cameras
  const flatSheet = surfaceOnly && ['plotter', 'sewing'].includes(shot.machine)
  const restricted = window.self !== window.top && window.origin === 'null' &&
    !document.querySelector('meta[name="plotter-downloads"]')
  const session = new AbortController()
  const listen = (element, type, fn) => element.addEventListener(type, fn, { signal: session.signal })
  let mode, frame, url, sheetImage, job
  let endSession
  const closed = new Promise(resolve => { endSession = resolve })

  function stop() {
    job?.abort()
    cancel.disabled = true
    message.textContent = 'Cancelling…'
  }
  function close(event) {
    event.preventDefault()
    if (job) return stop()
    dialog.close()
    endSession()
  }
  function release() {
    image.removeAttribute('src')
    link.removeAttribute('href')
    if (url) URL.revokeObjectURL(url)
    url = null
  }
  function choose(id) {
    if (job || (id === mode && frame)) return
    mode = id
    for (const button of picker.children)
      button.setAttribute('aria-pressed', String(button.dataset.view === mode))
    frame = rig.stillFrame(shot, surfaceOnly ? null : cameras.poses[mode])
    el('exportSize').textContent = frame.width + ' × ' + frame.height
    showPreview()
  }
  function showPreview() {
    release()
    image.hidden = link.hidden = hint.hidden = errorText.hidden = true
    render.hidden = previewCanvas.hidden = false
    if (flatSheet && !trace.checked) {
      paperRenderer(previewCanvas, 1280)(shot.timeline, shot.index, point)
      return
    }
    rig.renderStill(frame, { previewCanvas }).catch(error => {
      console.error(error)
      errorText.hidden = false
      errorText.textContent = 'Preview unavailable.'
    })
  }
  function setBusy(active) {
    busy.hidden = !active
    el('exportHeader').inert = screen.inert = el('exportSettings').inert = active
    if (active) message.focus({ preventScroll: true })
  }
  async function finish() {
    if (job) return
    job = new AbortController()
    const { signal } = job
    const rayTrace = trace.checked && rig.supportsStudio
    let preview
    function progress(value, retry, tile) {
      if (signal.aborted) return
      if (retry) {
        message.textContent = 'Retrying with less memory'
        preview?.dispose()
        preview = null
      }
      if (tile) {
        preview ??= tracePreview(screen, previewCanvas, frame)
        preview?.update(tile)
      }
      bar.value = value
      const text = Math.floor(value * 100) + '%'
      if (percent.textContent !== text) percent.textContent = text
    }
    errorText.hidden = true
    message.textContent = rayTrace ? 'Ray tracing' : 'Rendering PNG'
    cancel.disabled = false
    percent.hidden = !rayTrace
    if (rayTrace) progress(0)
    else bar.removeAttribute('value')
    setBusy(true)
    try {
      await rig.readyLighting()
      signal.throwIfAborted()
      if (!sheetImage && !['drill', 'mirror', 'gel'].includes(shot.machine)) {
        sheetImage = document.createElement('canvas')
        paperRenderer(sheetImage, 4096)(shot.timeline, shot.index, point)
      }
      const blob = flatSheet && !rayTrace
        ? await new Promise(resolve => sheetImage.toBlob(resolve, 'image/png'))
        : await rig.renderStill(frame, { rayTrace, sheetImage, signal, progress })
      signal.throwIfAborted()
      if (!blob) throw new DOMException('Empty image', 'EncodingError')
      url = URL.createObjectURL(blob)
      image.src = link.href = url
      image.alt = link.download = shot.machine + '-' + (surfaceOnly ? 'surface' : filenames[mode]) + '.png'
      await image.decode()
      signal.throwIfAborted()
      image.hidden = false
      render.hidden = previewCanvas.hidden = true
      link.hidden = restricted
      hint.hidden = !restricted
    } catch (error) {
      release()
      if (!signal.aborted) {
        console.error(error)
        errorText.hidden = false
        if (error.name === 'GraphicsRetryError')
          errorText.textContent = 'The graphics device failed twice. Turn off ray tracing for a standard PNG.'
        else if (error.name === 'EncodingError')
          errorText.textContent = 'The browser could not create the PNG. Free some memory and try again.'
        else errorText.textContent = rayTrace
          ? 'Ray tracing failed. Turn it off to export a standard PNG.'
          : 'Could not render the PNG. Please try again.'
      }
    } finally {
      preview?.dispose()
      job = null
      setBusy(false)
      const target = !url ? render : restricted ? el('closeExport') : link
      target.focus({ preventScroll: true })
    }
  }

  try {
    trace.checked = false
    trace.disabled = !rig.supportsStudio
    el('traceUnavailable').hidden = !trace.disabled
    picker.hidden = surfaceOnly
    el('exportSurface').hidden = !surfaceOnly
    listen(el('closeExport'), 'click', close)
    listen(dialog, 'cancel', close)
    listen(cancel, 'click', stop)
    listen(render, 'click', finish)
    listen(trace, 'change', showPreview)
    if (!surfaceOnly) {
      screen.setAttribute('role', 'button')
      screen.setAttribute('aria-label', 'Next camera angle')
      screen.tabIndex = 0
      for (const button of picker.children) listen(button, 'click', () => choose(button.dataset.view))
      listen(screen, 'click', () => choose(nextView(mode)))
      listen(dialog, 'keydown', event => {
        if (job || event.target === trace) return
        const cycle = event.target === screen && ['Enter', ' '].includes(event.key)
        if (!cycle && !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
        event.preventDefault()
        choose(nextView(mode, event.key === 'ArrowLeft' ? -1 : 1))
        if (picker.contains(event.target) || event.target === link)
          picker.querySelector('[aria-pressed=true]').focus()
      })
    }
    choose(cameras?.mode)
    dialog.showModal()
    // Safari blocks page-load autofocus in the homepage's embedded frame.
    // Focus the header on the export shortcut, leaving every action neutral.
    el('exportHeader').focus({ preventScroll: true })
    if (!frame.lit) rig.readyLighting().then(count => {
      if (count && !session.signal.aborted && dialog.open && !job && !url) showPreview()
    })
    listen(dialog, 'close', () => { if (!dialog.open) endSession() })
    await closed
  } finally {
    session.abort()
    release()
    screen.removeAttribute('role')
    screen.removeAttribute('aria-label')
    screen.removeAttribute('tabindex')
    previewCanvas.width = previewCanvas.height = 1
  }
}
