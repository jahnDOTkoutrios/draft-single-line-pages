import { Raycaster, Plane, Vector3 } from '../animation/vendor.js?v=6'
import { clamp } from '../animation/sequence.js?v=15'
import { bed } from './work.js?v=9'

export const views = ['angled', 'top', 'follow', 'attached']
export function nextView(mode, step = 1) {
  return views[(views.indexOf(mode) + step + views.length) % views.length]
}

// The export picker and the interactive canvas use the same camera stops.
export function cameraPose(mode, portrait, bath, zoom) {
  if (mode === 'follow') return { camera: 'Follow pen', yaw: -20, tilt: 48, zoom }
  if (mode === 'attached') return { camera: 'Pen mount', yaw: 18, tilt: 23, zoom }
  if (mode === 'top') return { camera: 'Overhead', yaw: 0, tilt: 90, zoom }
  return { yaw: bath ? 13 : portrait ? 15 : 20, tilt: bath ? 55 : portrait ? 52 : 45, zoom }
}

// Blend the two tool views independently so an interrupted move can turn
// toward any stop while the focus continues to track the live tool.
export function interpolateView(from, target, fraction) {
  const t = fraction * fraction * (3 - 2 * fraction)
  const mix = (a, b) => a + (b - a) * t
  const turn = ((target.yaw - from.yaw) % 360 + 540) % 360 - 180
  const mounted = mix(from.mounted, Number(target.camera === 'Pen mount'))
  return {
    yaw: from.yaw + turn * t, tilt: mix(from.tilt, target.tilt), zoom: target.zoom,
    follow: mix(from.follow, Number(target.camera === 'Follow pen')),
    mounted,
    camera: mounted > 0.001 ? 'Pen mount' : undefined,
  }
}

export function controls(canvas, request, actions, reduced) {
  const hardware = [...document.querySelectorAll('#stage .hardware')]
  const handles = {
    speed: 'Feed_dial', gelForm: 'Nozzle_dial', gelThickness: 'Amount_dial',
    drainGel: 'Drain_key', cutDepth: 'Depth_dial',
  }
  let machine,
    placing = false
  const guide = document.querySelector('#guide')
  const entry = document.querySelector('#entry')
  const dock = document.querySelector('#dock')
  const ray = new Raycaster()
  const plane = new Plane(new Vector3(0, 1, 0), -0.326)
  const fingers = new Map()
  const keys = new Set()
  const labels = ['3D', 'flat', 'tool-follow', 'tool-mounted']
  let mode = 'angled'
  let bathView = false
  let camera,
    yaw = 0,
    tilt = 0,
    zoom = 100
  let transition, current
  const stage = canvas.parentElement
  let drag, stations, targets, width, height, visibleHeight, viewport

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    // The portfolio can extend the canvas behind Safari's bars. Measure the
    // controls in canvas coordinates and gestures in the visible area.
    visibleHeight = stage.parentElement.clientHeight
    // On a phone the text row sits above the tools. Frame the model between
    // the shortcuts and that row, independent of the keyboard animation.
    const compact = stage.parentElement.classList.contains('compact')
    const studio = getComputedStyle(document.getElementById('studio'))
    const top = (compact ? parseFloat(studio.top) + parseFloat(studio.height)
      : entry.offsetTop + entry.offsetHeight) - stage.offsetTop
    const bottom = (compact ? Math.min(entry.offsetTop, dock.offsetTop) : dock.offsetTop) - stage.offsetTop
    viewport = {
      center: (bottom + top) / (2 * height),
      height: Math.max(100, bottom - top) / height,
      visible: visibleHeight / height,
    }
    request()
  }
  const observer = new ResizeObserver(resize)
  for (const el of [canvas, stage.parentElement, dock, entry]) observer.observe(el)
  window.addEventListener('resize', resize)
  resize()

  function use(model) {
    setView(mode)
    machine = model
    stations = []
    for (const element of hardware) {
      const handle = model.getObjectByName(handles[element.id])
      element.hidden = true
      element.classList.remove('show', 'turning')
      if (handle) stations.push({ element, handle })
    }
    bathView = !!model.getObjectByName('Drain_key')
    targets = []
    if (model.getObjectByName('Steel_nib')) {
      const tools = model.getObjectByName('Steel_nib').parent
      targets = [...tools.children, model.getObjectByName('Key'), model.getObjectByName('Key001')].filter(
        (o) => o?.isMesh,
      )
    }
  }
  function project(v) {
    const p = v.project(camera)
    return [((1 + p.x) * width) / 2, ((1 - p.y) * height) / 2]
  }
  function overlay(next, box, color) {
    camera = next
    const unit = width / (camera.right - camera.left)
    for (const station of stations) {
      const { element, handle } = station
      const [x, y] = project(handle.getWorldPosition(new Vector3()))
      station.x = x
      station.y = y
      element.hidden = camera.isPerspectiveCamera || handle.userData.enabled === false ||
        x < 0 || x > width || y < 0 || y > height
    }
    for (const station of stations) {
      const { element, x, y } = station
      if (element.hidden) continue
      // Split the space between neighbouring controls along the projected
      // row. Keep the full touch height on phones, even with tight spacing.
      let w = stations.length > 1 ? Math.max(44, 0.36 * unit) : Math.max(36, 0.25 * unit)
      let h = w
      for (const other of stations) {
        if (other === station || other.element.hidden) continue
        const dx = Math.abs(other.x - x), dy = Math.abs(other.y - y)
        if (dx >= dy) w = Math.min(w, dx)
        else h = Math.min(h, dy)
      }
      element.style.width = w + 'px'
      element.style.height = h + 'px'
      element.style.setProperty('--x', x + 'px')
      element.style.top = y + 'px'
    }
    guide.toggleAttribute('hidden', !box)
    if (!box) return
    const { x, z } = box.origin
    const point = (dx, dz) => project(new Vector3(x + dx, 0.326, z + dz)).join(',')
    guide.style.color = color
    guide
      .querySelector('polygon')
      .setAttribute(
        'points',
        [point(0, 0), point(box.width, 0), point(box.width, box.height), point(0, box.height)].join(' '),
      )
    guide
      .querySelector('path')
      .setAttribute(
        'd',
        'M' + point(-0.06, 0) + 'L' + point(0.06, 0) + 'M' + point(0, -0.06) + 'L' + point(0, 0.06),
      )
  }
  function aim(e) {
    ray.setFromCamera({ x: (2 * e.clientX) / width - 1, y: 1 - (2 * e.clientY) / height }, camera)
  }
  function paper(e, outside = false) {
    if (!camera) return
    aim(e)
    const hit = ray.ray.intersectPlane(plane, new Vector3())
    if (hit && (outside || (Math.abs(hit.x) <= bed.width / 2 && Math.abs(hit.z) <= bed.depth / 2)))
      return { x: hit.x, z: hit.z }
  }
  function target(e) {
    if (!camera) return
    aim(e)
    return ray.intersectObjects(
      targets.filter((o) => o.visible),
      false,
    )[0]?.object
  }
  function distance() {
    const [a, b] = fingers.values()
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
  }
  function scale(factor) {
    for (const f of fingers.values()) f.moved = Infinity
    zoom = clamp(zoom * factor, 70, 260)
    request()
  }
  function reset() {
    zoom = 100
    yaw = tilt = 0
    request()
  }
  function setPlacing(value) {
    if (placing === value) return
    placing = value
    fingers.clear()
    keys.clear()
    drag = null
    pinch = null
    for (const element of hardware) element.inert = value
    if (value) {
      // Finish any view transition before mapping touches to the work surface.
      yaw = tilt = 0
      if (bathView || mode === 'follow' || mode === 'attached') setView('top')
      transition = current = null
    }
  }
  function setView(next) {
    if (mode !== next && current && !reduced && !placing) {
      const duration = next === 'attached' || current.mounted ? 0.72 : next === 'follow' ? 0.58 : 0.42
      transition = { from: current, duration, elapsed: 0 }
    }
    mode = next
    canvas.dataset.view = mode
    canvas.setAttribute('aria-description', labels[views.indexOf(mode)] + ' view')
    request()
  }
  function toggleView() {
    if (!placing) setView(nextView(mode))
  }
  // If either finger lands on a control, transfer both touches to the
  // canvas when the pinch starts, cancelling any pending turn or tap.
  let panelTouch
  stage.addEventListener('pointerdown', e => {
    if (placing || e.pointerType !== 'touch') return
    const onPanel = e.target.classList.contains('hardware')
    if (e.isPrimary) {
      panelTouch = onPanel ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null
      return
    }
    if (!panelTouch && !(onPanel && fingers.size)) return
    if (panelTouch) {
      canvas.setPointerCapture(panelTouch.id)
      fingers.set(panelTouch.id, panelTouch)
      panelTouch = null
    }
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    for (const f of fingers.values()) f.pinched = true
    e.stopPropagation()
  }, true)
  for (const event of ['pointerup', 'pointercancel'])
    stage.addEventListener(event, e => {
      if (e.pointerId === panelTouch?.id) panelTouch = null
    })
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || !camera) return
    // The document dismisses open controls as this event bubbles up.
    // The same press must not also move the guide or toggle the camera.
    if (
      document.activeElement === document.querySelector('#words') ||
      document.querySelector('#typesetting:not([inert]), #machineMenu:not([inert]), #pens:not([inert]), #colourOpen[aria-expanded=true]')
    ) {
      document.querySelector('#words').blur()
      return
    }
    canvas.setPointerCapture(e.pointerId)
    const box = actions.box()
    if (box) {
      if (!e.isPrimary || drag) return
      const hit = paper(e)
      if (!hit) return
      const dx = hit.x - box.origin.x,
        dz = hit.z - box.origin.z
      const inside = dx >= 0 && dx <= box.width && dz >= 0 && dz <= box.height
      drag = { id: e.pointerId, dx: inside ? dx : 0, dz: inside ? dz : 0 }
      if (!inside) actions.place(hit)
      return
    }
    fingers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      moved: e.isPrimary ? 0 : Infinity,
      start: e.timeStamp,
    })
    if (fingers.size > 1) for (const f of fingers.values()) f.pinched = true
  }
  canvas.onpointermove = (e) => {
    if (drag?.id === e.pointerId) {
      const hit = paper(e, true)
      if (hit) actions.place({ x: hit.x - drag.dx, z: hit.z - drag.dz })
      return
    }
    const f = fingers.get(e.pointerId)
    if (!f) {
      canvas.style.cursor = target(e) ? 'pointer' : actions.box() ? 'move' : 'grab'
      return
    }
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y
    const d = fingers.size === 2 ? distance() : 0
    f.x = e.clientX
    f.y = e.clientY
    f.moved += Math.hypot(dx, dy)
    if (d) scale(distance() / d)
    else if (!f.pinched && !pinch && f.moved >= 6) {
      if (mode !== 'angled') setView('angled')
      const k = 218 / Math.min(width, visibleHeight)
      yaw -= dx * k
      tilt = clamp(tilt + dy * k, -34, bathView ? 35 : 38)
      request()
    }
  }
  canvas.onpointerup = (e) => {
    if (placing) return
    const f = fingers.get(e.pointerId)
    if (
      !f ||
      f.pinched ||
      pinch ||
      f.moved + Math.hypot(e.clientX - f.x, e.clientY - f.y) >= 6 ||
      e.timeStamp - f.start > 450
    )
      return
    if (mode === 'follow' || mode === 'attached') return toggleView()
    const hit = target(e)
    if (hit)
      return hit.name === 'Key' ? actions.play() : hit.name === 'Key001' ? actions.clear() : actions.tools()
    // Only raycast the complete machine on a tap, never during an orbit.
    if (paper(e) || ray.intersectObject(machine, true).some(({ object }) => object.visible)) toggleView()
  }
  canvas.onlostpointercapture = (e) => {
    fingers.delete(e.pointerId)
    if (drag?.id === e.pointerId) drag = null
    request()
  }
  canvas.ondblclick = () => {
    if (!placing) reset()
  }
  stage.addEventListener(
    'wheel',
    (e) => {
      if (e.defaultPrevented) return
      e.preventDefault()
      if (placing) return
      scale(Math.exp(-clamp(e.deltaY, -90, 90) * (e.ctrlKey ? 0.009 : 0.0016)))
    },
    { passive: false },
  )
  let pinch
  for (const event of ['gesturestart', 'gestureend', 'gesturechange'])
    stage.addEventListener(
      event,
      (e) => {
        e.preventDefault()
        if (placing) return
        if (event === 'gesturestart') pinch = zoom
        if (event === 'gesturechange' && pinch) scale((pinch * e.scale) / zoom)
        if (event === 'gestureend') pinch = null
      },
      { passive: false },
    )
  canvas.onkeydown = (e) => {
    if (placing) return
    if (['Enter', ' '].includes(e.key)) {
      e.preventDefault()
      if (!e.repeat) toggleView()
    }
    if (['0', 'Home'].includes(e.key)) reset()
    if (['+', '='].includes(e.key)) scale(1.2)
    if (e.key === '-') scale(1 / 1.2)
    if (mode === 'angled' && e.key.startsWith('Arrow')) {
      e.preventDefault()
      keys.add(e.key)
      const delta = ['ArrowRight', 'ArrowUp'].includes(e.key) ? 8 : -8
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) yaw += delta
      else tilt = clamp(tilt + delta, -34, 38)
      request()
    }
  }
  canvas.onkeyup = (e) => {
    keys.delete(e.key)
    request()
  }
  canvas.onblur = () => {
    keys.clear()
    fingers.clear()
    request()
  }
  function pose(dt) {
    if (!fingers.size && !keys.size && (yaw || tilt)) {
      const k = reduced ? 0 : Math.exp(-dt / 0.145)
      yaw = ((((yaw % 360) + 540) % 360) - 180) * k
      tilt *= k
      if (Math.abs(yaw) + Math.abs(tilt) < 0.05) yaw = tilt = 0
      else request()
    }
    const portrait = width < visibleHeight
    const target = cameraPose(mode, portrait, bathView, zoom)
    if (mode === 'angled') {
      target.yaw += yaw
      target.tilt += tilt
    }
    if (transition) {
      // The first frame after idle may include seconds of idle time.
      if (transition.started) transition.elapsed += dt
      transition.started = true
      if (transition.elapsed >= transition.duration) transition = null
      else request()
    }
    current = transition ? interpolateView(transition.from, target, transition.elapsed / transition.duration)
      : { ...target, follow: Number(mode === 'follow'), mounted: Number(mode === 'attached') }
    return { ...current, viewport }
  }
  function exportViews(shot) {
    const poses = Object.fromEntries(views.map(id => [id, cameraPose(id, width < visibleHeight, bathView, shot.zoom)]))
    // Keep a hand-rotated view without capturing an unfinished transition.
    if (mode === 'angled' && !transition) poses.angled = { yaw: shot.yaw, tilt: shot.tilt, zoom: shot.zoom }
    return { mode, poses }
  }
  return { use, pose, overlay, resize, setPlacing, exportViews }
}
