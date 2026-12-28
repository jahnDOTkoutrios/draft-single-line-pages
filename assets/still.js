import { tracePreview } from '../animation/trace-preview.js'
import { paperRenderer, penAt, position } from '../animation/sequence.js?v=21'
import { inkSpace } from '../animation/ink-color.js'
import { stillCamera } from './still-camera.js?v=1'

const el = id => document.getElementById(id)
const filenames = { angled: '3d', top: 'overhead', follow: 'follow', attached: 'mounted', surface: 'surface' }

function downloadScene(blob, name) {
  const download = document.createElement('a')
  const url = URL.createObjectURL(blob)
  download.href = url
  download.download = name
  download.hidden = true
  document.body.append(download)
  try {
    download.click()
  } finally {
    download.remove()
    // Safari may start reading the blob after the click handler returns.
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
}

// Sample only what had been drawn when the dialog opened. An interrupted
// pass retains its original duration, and gel can split one print into clips.
export function lastDrawing(frozen) {
  const { shot } = frozen
  const { clips } = shot.timeline
  let first = shot.index
  while (first > 0 && clips[first].continuation) first--
  const start = clips[first].write
  const duration = shot.seconds - start
  if (!(duration > 0)) return null
  return fraction => {
    if (fraction >= 1) return frozen
    const seconds = start + Math.max(0, fraction) * duration
    let index = shot.index
    while (index > first && clips[index].write > seconds) index--
    const clip = clips[index]
    const point = position(clip, seconds)
    const { tool, tool2, color, color2 = clip.shot.color2 } = penAt(clip, point.time)
    return {
      point,
      shot: {
        ...shot, index, seconds, tool, tool2, color, color2, rotary: !!clip.rotary,
        printingForm: clip.shot.gelForm,
        cutDepth: clip.shot.cutDepth,
      },
    }
  }
}

// All export views start with a lightweight preview of the selected frame.
// Only Render PNG can start a high-resolution render or load the ray tracer.
export async function exportDrawing(rig, frozen, cameras, initial, paint) {
  const sample = lastDrawing(frozen)
  let { shot, point } = frozen
  let pending, selected = 100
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
  // Create the 2D context with the same settings whichever view opens first.
  // A surface preview can then advance incrementally while dragging forward.
  previewCanvas.getContext('2d', { colorSpace: inkSpace(), alpha: false, willReadFrequently: true })
  let paintSurface
  const image = screen.querySelector('img')
  const trace = el('rayTrace')
  const scrub = el('exportTime')
  const readout = el('exportPosition')
  const glb = el('exportGLB')
  const render = el('renderPNG')
  const link = el('downloadPNG')
  const hint = el('exportSaveHint')
  const views = Array.from(picker.children, button => button.dataset.view)
  const initialPoses = {
    ...cameras.poses,
    surface: { camera: 'Overhead', surfaceOnly: true, yaw: 0, tilt: 90, zoom: 100 },
  }
  // Replace poses on edit. The live camera and the other tabs stay untouched.
  const poses = { ...initialPoses }
  const flatSheet = () => mode === 'surface' && ['plotter', 'sewing'].includes(shot.machine)
  const embedded = window.parent !== window && document.querySelector('meta[name="plotter-viewport"]')
  function notifyHost(open) {
    if (embedded) window.parent.postMessage({ type: 'plotter-export', open }, '*')
  }
  function cycleView(step = 1) {
    choose(views[(views.indexOf(mode) + step + views.length) % views.length])
  }
  const restricted = window.self !== window.top && window.origin === 'null' &&
    !document.querySelector('meta[name="plotter-downloads"]')
  const session = new AbortController()
  const listen = (element, type, fn) => element.addEventListener(type, fn, { signal: session.signal })
  let mode, frame, url, sheetImage, job
  let staged = shot
  let closing = false, startedOutside = false, renderTask
  let endSession
  const closed = new Promise(resolve => { endSession = resolve })

  function stop() {
    job?.abort()
    cancel.disabled = true
    message.textContent = 'Cancelling…'
  }
  function outside(event) {
    if (event.target !== dialog) return false
    const box = dialog.getBoundingClientRect()
    return event.clientX < box.left || event.clientX >= box.right ||
      event.clientY < box.top || event.clientY >= box.bottom
  }
  async function close(event) {
    event.preventDefault()
    if (closing) return
    if (job && event.type === 'cancel') return stop()
    closing = true
    cancelAnimationFrame(pending)
    if (job) stop()
    dialog.classList.add('closing')
    // Keep the modal and its preview intact until both the fade and any
    // interrupted render have finished. Reduced motion has no animations.
    await Promise.allSettled([renderTask, ...dialog.getAnimations().map(a => a.finished)])
    dialog.close()
    endSession()
  }
  function release() {
    image.removeAttribute('src')
    link.removeAttribute('href')
    if (url) URL.revokeObjectURL(url)
    url = null
  }
  // Percentages stay accurate during the dialog's opening scale animation.
  function alignPill() {
    const track = picker.getBoundingClientRect()
    if (!track.width) return
    const selected = picker.querySelector('[aria-pressed=true]').getBoundingClientRect()
    picker.style.setProperty('--view-left', (selected.left - track.left) / track.width * 100 + '%')
    picker.style.setProperty('--view-width', selected.width / track.width * 100 + '%')
  }
  const sizes = new ResizeObserver(alignPill)
  function choose(id) {
    if (closing || job) return
    if (id === mode) return resetCamera()
    mode = id
    const action = mode === 'surface' ? 'Zoom in, then drag to pan' :
      mode === 'top' ? 'Drag to pan' : 'Drag to rotate · Shift-drag to pan'
    screen.setAttribute('aria-description', action + ' · Scroll or pinch to zoom · Click to change view')
    for (const button of picker.children) {
      const selected = button.dataset.view === mode
      button.setAttribute('aria-pressed', String(selected))
      if (selected) button.setAttribute('aria-description', 'Reset framing')
      else button.removeAttribute('aria-description')
    }
    if (dialog.open) {
      picker.classList.add('sliding')
      alignPill()
    }
    showPreview()
  }
  function setCamera(pose) {
    if (closing || job || pose === poses[mode]) return
    poses[mode] = pose
    queuePreview()
  }
  function resetCamera() {
    setCamera(initialPoses[mode])
  }
  function resetOutput() {
    release()
    image.hidden = link.hidden = hint.hidden = errorText.hidden = true
    render.hidden = previewCanvas.hidden = false
  }
  function updateProgress() {
    const text = scrub.value + '%'
    readout.textContent = text
    scrub.setAttribute('aria-valuetext', text + ' of the last drawing')
    scrub.style.setProperty('--fill', text)
  }
  function seek() {
    if (closing || job || !sample) return
    updateProgress()
    queuePreview()
  }
  function queuePreview() {
    // Invalidate a rendered download as soon as framing or time changes.
    if (url) resetOutput()
    pending ??= requestAnimationFrame(showPreview)
  }
  function stageFrame() {
    const angle = poses[mode]
    if (staged !== shot) {
      frame = rig.stillFrame(shot, angle, point, paint(shot.timeline, shot.index, point))
      staged = shot
    } else frame = rig.stillFrame(shot, angle)
  }
  function showPreview() {
    cancelAnimationFrame(pending)
    pending = null
    if (closing || job) return
    resetOutput()
    const angle = poses[mode]
    if (sample && selected !== scrub.valueAsNumber) {
      selected = scrub.valueAsNumber
      const next = sample(selected / 100)
      shot = next.shot
      point = next.point
      sheetImage = null
    }
    if (flatSheet() && !trace.checked) {
      if (frame?.pose !== angle || !paintSurface) {
        frame = rig.stillFrame(shot, angle)
        paintSurface = paperRenderer(previewCanvas, 1280, inkSpace(), angle)
      }
      paintSurface(shot.timeline, shot.index, point)
      return
    }
    paintSurface = null
    stageFrame()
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
  async function finish(scene) {
    if (pending != null) showPreview()
    job = new AbortController()
    const { signal } = job
    const rayTrace = !scene && trace.checked && rig.supportsStudio
    let preview
    function progress(value, retry, tile) {
      if (signal.aborted) return
      if (retry) {
        message.textContent = retry === 'webgl' ? 'Ray tracing with WebGL' : 'Retrying with less memory'
        preview?.reset()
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
    message.textContent = scene ? 'Preparing GLB' : rayTrace ? 'Ray tracing' : 'Rendering PNG'
    cancel.disabled = false
    percent.hidden = !rayTrace
    if (rayTrace) progress(0)
    else bar.removeAttribute('value')
    setBusy(true)
    try {
      if (scene) {
        // A flat Surface preview scrubs just the paper. Bring the actual
        // machine, camera and geometry to that instant before serializing.
        stageFrame()
        const blob = await rig.exportStillGLB({ ...frame, point }, signal)
        signal.throwIfAborted()
        downloadScene(blob, shot.machine + '-' + filenames[mode] + '.glb')
        return
      }
      await rig.readyLighting()
      signal.throwIfAborted()
      const direct = flatSheet() && !rayTrace
      let paper = sheetImage
      if (direct && frame.pose.zoom !== 100) {
        // Keep a cropped print separate from the whole-sheet texture used
        // by the physical machine and the ray tracer.
        paper = document.createElement('canvas')
        paperRenderer(paper, 4096, inkSpace(), frame.pose)(shot.timeline, shot.index, point)
      } else if (!sheetImage && !['drill', 'mirror', 'gel'].includes(shot.machine)) {
        sheetImage = document.createElement('canvas')
        paperRenderer(sheetImage, 4096, inkSpace())(shot.timeline, shot.index, point)
        paper = sheetImage
      }
      const blob = direct
        ? await new Promise(resolve => paper.toBlob(resolve, 'image/png'))
        : await rig.renderStill(frame, { rayTrace, sheetImage, signal, progress })
      signal.throwIfAborted()
      if (!blob) throw new DOMException('Empty image', 'EncodingError')
      url = URL.createObjectURL(blob)
      image.src = link.href = url
      image.alt = link.download = shot.machine + '-' + filenames[mode] + '.png'
      await image.decode()
      signal.throwIfAborted()
      image.hidden = false
      render.hidden = previewCanvas.hidden = true
      link.hidden = restricted
      hint.hidden = !restricted
    } catch (error) {
      if (!scene) release()
      if (!signal.aborted) {
        console.error(error)
        errorText.hidden = false
        if (scene) errorText.textContent = 'Could not export the GLB. Please try again.'
        else if (error.name === 'GraphicsRetryError')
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
      const target = scene ? glb : !url ? render : restricted ? el('closeExport') : link
      if (!closing) target.focus({ preventScroll: true })
    }
  }

  try {
    el('exportScrub').hidden = !sample
    scrub.value = '100'
    updateProgress()
    listen(scrub, 'input', seek)
    trace.checked = false
    trace.disabled = !rig.supportsStudio
    listen(el('closeExport'), 'click', close)
    listen(dialog, 'cancel', close)
    // A drag from the image to the backdrop is not an outside click.
    listen(dialog, 'pointerdown', event => { startedOutside = outside(event) })
    listen(dialog, 'click', event => {
      if (startedOutside && outside(event)) close(event)
      startedOutside = false
    })
    listen(cancel, 'click', stop)
    glb.hidden = restricted
    for (const button of [render, glb]) listen(button, 'click', () => {
      if (!closing && !job) renderTask = finish(button === glb)
    })
    listen(trace, 'change', showPreview)
    screen.setAttribute('role', 'button')
    screen.setAttribute('aria-label', 'Next export view')
    screen.tabIndex = 0
    for (const button of picker.children) listen(button, 'click', () => choose(button.dataset.view))
    stillCamera(screen, session.signal, {
      current: () => poses[mode], frame: () => frame,
      change: setCamera, reset: resetCamera, cycle: cycleView,
    })
    listen(dialog, 'keydown', event => {
      if (job || event.target === trace || event.target === scrub) return
      const cycle = event.target === screen && ['Enter', ' '].includes(event.key)
      if (!cycle && !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
      event.preventDefault()
      cycleView(event.key === 'ArrowLeft' ? -1 : 1)
      if (picker.contains(event.target) || event.target === link)
        picker.querySelector('[aria-pressed=true]').focus()
    })
    choose(initial)
    // Keep the first view's footprint. The paper and the machine have
    // different proportions, and both must fit without cropping the PNG.
    screen.style.setProperty('--preview-ratio', frame.width + ' / ' + frame.height)
    dialog.showModal()
    alignPill()
    for (const button of picker.children) sizes.observe(button)
    notifyHost(true)
    listen(window, 'pagehide', () => notifyHost(false))
    listen(window, 'pageshow', () => notifyHost(dialog.open))
    // Safari blocks page-load autofocus in the homepage's embedded frame.
    // Focus the header on the export shortcut, leaving every action neutral.
    el('exportHeader').focus({ preventScroll: true })
    if (!frame.lit) rig.readyLighting().then(count => {
      if (count && !session.signal.aborted && dialog.open && !job && !url) showPreview()
    })
    listen(dialog, 'close', () => { if (!dialog.open) endSession() })
    await closed
  } finally {
    cancelAnimationFrame(pending)
    dialog.classList.remove('closing')
    notifyHost(false)
    sizes.disconnect()
    picker.classList.remove('sliding')
    session.abort()
    release()
    screen.removeAttribute('role')
    screen.removeAttribute('aria-label')
    screen.removeAttribute('tabindex')
    previewCanvas.width = previewCanvas.height = 1
    if (staged !== frozen.shot) {
      const { shot: original, point: tip } = frozen
      rig.render(original, tip, tip, paint(original.timeline, original.index, tip))
    }
  }
}
