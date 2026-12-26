import { dragView } from '../animation/keyframes.js?v=3'
import { clamp } from '../animation/sequence.js?v=21'

// Pan is measured in visible frame widths/heights. A Surface crop must
// always stay inside the sheet, even when zooming back out at a corner.
function offset(view, x, y) {
  const edge = view.surfaceOnly ? (view.zoom / 100 - 1) / 2 : Math.max(.45, view.zoom / 200)
  const panX = clamp(x, -edge, edge)
  const panY = clamp(y, -edge, edge)
  if (panX === (view.panX ?? 0) && panY === (view.panY ?? 0)) return view
  return { ...view, panX, panY }
}

export function zoomStill(view, factor, x = 0, y = 0) {
  if (!Number.isFinite(factor) || factor <= 0) return view
  const zoom = clamp(view.zoom * factor, view.surfaceOnly ? 100 : 50, 600)
  if (zoom === view.zoom) return view
  // Hold the point under the cursor still as the visible span changes.
  const ratio = zoom / view.zoom
  return offset({ ...view, zoom },
    ((view.panX ?? 0) + x) * ratio - x,
    ((view.panY ?? 0) + y) * ratio - y)
}

export function moveStill(view, dx, dy, width, height, pan = false) {
  if (pan || view.camera === 'Overhead')
    return offset(view, (view.panX ?? 0) - dx / width, (view.panY ?? 0) + dy / height)
  return { ...view, ...dragView(view, dx, dy, width, height) }
}

// The dialog can be shorter than the image, and changing tabs keeps the
// original footprint. Exclude object-fit margins from all gesture distances.
export function imageBox(rect, frame) {
  const scale = Math.min(rect.width / frame.width, rect.height / frame.height)
  return {
    width: frame.width * scale, height: frame.height * scale,
    cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2,
  }
}

export function stillCamera(screen, signal, { current, frame, change, reset, cycle }) {
  const on = (type, fn) => screen.addEventListener(type, fn, { passive: false, signal })
  const bounds = () => imageBox(screen.getBoundingClientRect(), frame())
  const fingers = new Map()
  let dragged = false, gesture
  function zoom(factor, pointer) {
    const { cx, cy, width, height } = bounds()
    const x = clamp(((pointer.clientX ?? cx) - cx) / width, -.5, .5)
    const y = clamp((cy - (pointer.clientY ?? cy)) / height, -.5, .5)
    change(zoomStill(current(), factor, x, y))
  }
  on('wheel', e => {
    e.preventDefault()
    if (gesture) return
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? screen.clientHeight : 1
    if (!e.ctrlKey && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
      const { width, height } = bounds()
      change(moveStill(current(), -e.deltaX * unit, -e.deltaY * unit, width, height, true))
    } else {
      zoom(Math.exp(-clamp(e.deltaY * unit, -90, 90) * (e.ctrlKey ? .009 : .0016)), e)
    }
  })
  // Safari sends native gesture events for trackpad pinches. Touchscreens
  // are handled by the two pointer positions below.
  on('gesturestart', e => {
    e.preventDefault()
    if (fingers.size < 2) gesture = current().zoom
  })
  on('gesturechange', e => {
    e.preventDefault()
    if (gesture && fingers.size < 2) zoom(gesture * e.scale / current().zoom, e)
  })
  on('gestureend', e => {
    e.preventDefault()
    gesture = null
  })
  on('pointerdown', e => {
    if (e.button !== 0 || fingers.size >= 2) return
    screen.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, e)
    dragged = fingers.size > 1
  })
  on('pointermove', e => {
    const last = fingers.get(e.pointerId)
    if (!last) return
    const dx = e.clientX - last.clientX, dy = e.clientY - last.clientY
    if (!dragged && Math.hypot(dx, dy) < 4) return
    dragged = true
    fingers.set(e.pointerId, e)
    if (fingers.size === 1) {
      const { width, height } = bounds()
      change(moveStill(current(), dx, dy, width, height, e.shiftKey))
      return
    }
    const other = [...fingers.values()].find(p => p.pointerId !== e.pointerId)
    const span = p => Math.max(1, Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY))
    zoom(span(e) / span(last), other)
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(type, e => fingers.delete(e.pointerId))
  on('click', e => {
    if (!dragged || !e.detail) cycle()
  })
  on('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === '0' || e.key === 'Home') reset()
    else if (['+', '=', '-'].includes(e.key)) change(zoomStill(current(), e.key === '-' ? 1 / 1.2 : 1.2))
    else return
    e.preventDefault()
  })
}
