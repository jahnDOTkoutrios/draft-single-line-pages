import { nextView } from './view.js?v=16'
import { paperRenderer } from '../animation/sequence.js?v=15'

const el = id => document.getElementById(id)
const filenames = { angled: '3d', top: 'overhead', follow: 'follow', attached: 'mounted' }

// Keep the live job frozen until the dialog closes. Only the chosen frame
// goes through the full-resolution render and the existing download flow.
export async function exportDrawing(rig, { shot, point }, cameras) {
  const dialog = el('exportPreview')
  const busy = el('exportProgress')
  const bar = busy.querySelector('progress')
  const message = busy.querySelector('span')
  const cancel = busy.querySelector('button')
  const picker = el('exportCameras')
  const screen = el('exportFrame')
  const previewCanvas = screen.querySelector('canvas')
  const image = screen.querySelector('img')
  const render = el('renderPNG')
  const link = el('downloadPNG')
  const hint = el('exportSaveHint')
  const surfaceOnly = !cameras
  const restricted = window.self !== window.top && window.origin === 'null' &&
    !document.querySelector('meta[name="plotter-downloads"]')
  const session = new AbortController()
  const listen = (element, type, fn) => element.addEventListener(type, fn, { signal: session.signal })
  let mode = cameras?.mode, frame, url, sheetImage
  let endSession
  const closed = new Promise(resolve => { endSession = resolve })
  function close(event) {
    // Release the export lock immediately, even if the native close event
    // arrives after the next keyboard shortcut.
    event.preventDefault()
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
    if (id === mode && frame) return
    mode = id
    release()
    image.hidden = link.hidden = hint.hidden = true
    render.hidden = previewCanvas.hidden = false
    for (const button of picker.children)
      button.setAttribute('aria-pressed', String(button.dataset.view === mode))
    frame = rig.stillFrame(shot, cameras.poses[mode])
    sizeLabel()
    showPreview()
  }
  function sizeLabel() {
    el('exportSize').textContent = frame.width + ' × ' + frame.height
  }
  function showPreview() {
    rig.renderStill(frame, { previewCanvas }).catch(error => {
      console.error(error)
      el('exportSize').textContent = 'Preview unavailable'
    })
  }
  async function finish() {
    if (busy.open) return
    const controller = new AbortController()
    const { signal } = controller
    cancel.onclick = () => controller.abort()
    busy.oncancel = event => { event.preventDefault(); controller.abort() }
    bar.hidden = false
    bar.value = 0
    message.textContent = rig.supportsStudio ? 'Path tracing PNG' : 'Rendering PNG'
    cancel.textContent = 'Cancel'
    busy.showModal()
    try {
      await rig.readyLighting()
      signal.throwIfAborted()
      if (!sheetImage && !['drill', 'mirror', 'gel'].includes(shot.machine)) {
        sheetImage = document.createElement('canvas')
        paperRenderer(sheetImage, 4096)(shot.timeline, shot.index, point)
      }
      const blob = !rig.supportsStudio && surfaceOnly && ['plotter', 'sewing'].includes(shot.machine)
        ? await new Promise(resolve => sheetImage.toBlob(resolve, 'image/png'))
        : await rig.renderStill(frame, { sheetImage, signal, progress: value => { bar.value = value } })
      signal.throwIfAborted()
      if (!blob) throw new Error('Empty image')
      url = URL.createObjectURL(blob)
      image.src = link.href = url
      image.alt = link.download = shot.machine + '-' + (surfaceOnly ? 'surface' : filenames[mode]) + '.png'
      await image.decode()
      signal.throwIfAborted()
      image.hidden = false
      render.hidden = previewCanvas.hidden = true
      link.hidden = restricted
      hint.hidden = !restricted
      busy.close()
      if (!dialog.open) dialog.showModal()
      if (!restricted) link.focus({ preventScroll: true })
      else el('closeExport').focus({ preventScroll: true })
    } catch (error) {
      release()
      if (!signal.aborted) {
        console.error(error)
        bar.hidden = true
        message.textContent = 'Could not export the drawing. ' + error.message
        busy.oncancel = null
        cancel.onclick = () => busy.close()
        cancel.textContent = 'Close'
        await new Promise(resolve => busy.addEventListener('close', resolve, { once: true }))
      }
    } finally {
      if (busy.open) busy.close()
      busy.oncancel = cancel.onclick = null
    }
  }

  try {
    picker.hidden = surfaceOnly
    listen(el('closeExport'), 'click', close)
    listen(dialog, 'cancel', close)
    if (surfaceOnly) {
      frame = rig.stillFrame(shot, null)
      sizeLabel()
      await finish()
    } else {
      screen.setAttribute('role', 'button')
      screen.setAttribute('aria-label', 'Next camera angle')
      screen.tabIndex = 0
      for (const button of picker.children) listen(button, 'click', () => choose(button.dataset.view))
      listen(screen, 'click', () => choose(nextView(mode)))
      listen(dialog, 'keydown', event => {
        const cycle = event.target === screen && ['Enter', ' '].includes(event.key)
        if (!cycle && !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
        event.preventDefault()
        choose(nextView(mode, event.key === 'ArrowLeft' ? -1 : 1))
        if (picker.contains(event.target) || event.target === link)
          picker.querySelector('[aria-pressed=true]').focus()
      })
      listen(render, 'click', finish)
      choose(mode)
      dialog.showModal()
      picker.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
      if (!frame.lit) rig.readyLighting().then(count => {
        if (count && !session.signal.aborted && dialog.open && !busy.open && !url) showPreview()
      })
    }
    if (dialog.open) {
      listen(dialog, 'close', () => { if (!dialog.open) endSession() })
      await closed
    }
  } finally {
    session.abort()
    release()
    screen.removeAttribute('role')
    screen.removeAttribute('aria-label')
    screen.removeAttribute('tabindex')
    previewCanvas.width = previewCanvas.height = 1
  }
}
