import { Raycaster, Plane, Vector3 } from '../animation/vendor.js?v=6'
import { clamp } from '../animation/sequence.js?v=14'
import { bed } from './work.js?v=8'

export function controls(canvas, request, actions, reduced) {
  const dial = document.querySelector('#speed')
  let machine,
    placing = false
  const guide = document.querySelector('#guide')
  const entry = document.querySelector('#entry')
  const dock = document.querySelector('#dock')
  const gelControls = document.querySelector('#gelControls')
  const ray = new Raycaster()
  const plane = new Plane(new Vector3(0, 1, 0), -0.326)
  const fingers = new Map()
  const keys = new Set()
  const views = ['angled', 'top', 'follow', 'attached']
  const labels = ['3D', 'flat', 'tool-follow', 'tool-mounted']
  let mode = 'angled'
  let bathView = false
  let camera,
    yaw = 0,
    tilt = 0,
    zoom = 100,
    blend = 0
  const stage = canvas.parentElement
  let drag, knob, targets, width, height, visibleHeight, viewport

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    // The portfolio can extend the canvas behind Safari's bars. Measure the
    // controls in canvas coordinates and gestures in the visible area.
    visibleHeight = stage.parentElement.clientHeight
    const top = entry.offsetTop + entry.offsetHeight - stage.offsetTop
    const bottom = dock.offsetTop - stage.offsetTop + Math.min(0, gelControls.offsetTop)
    viewport = {
      center: (bottom + top) / (2 * height),
      height: Math.max(100, bottom - top) / height,
      visible: visibleHeight / height,
    }
    request()
  }
  const observer = new ResizeObserver(resize)
  for (const el of [canvas, stage.parentElement, dock, entry, gelControls]) observer.observe(el)
  window.addEventListener('resize', resize)
  resize()

  function use(model) {
    setView(mode)
    machine = model
    knob = model.getObjectByName('Feed_dial')
    dial.hidden = !knob
    const drain = model.getObjectByName('Drain_key')
    bathView = !!drain
    targets = drain ? [drain] : []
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
    if (knob) {
      const [x, y] = project(knob.getWorldPosition(new Vector3()))
      dial.hidden = camera.isPerspectiveCamera || x < 0 || x > width || y < 0 || y > height
      if (!dial.hidden) dial.style.setProperty('--hit', Math.max(36, (0.25 * width) / (camera.right - camera.left)) + 'px')
      dial.style.left = x + 'px'
      dial.style.top = y + 'px'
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
    dial.inert = value
    if (value) {
      // Finish any view transition before mapping touches to the work surface.
      yaw = tilt = 0
      if (bathView || mode === 'follow' || mode === 'attached') setView('top')
      blend = Number(mode === 'top')
    }
  }
  function setView(next) {
    mode = next
    canvas.dataset.view = mode
    canvas.title = 'Tap for ' + labels[(views.indexOf(mode) + 1) % views.length] + ' view'
    request()
  }
  function toggleView() {
    if (!placing) setView(views[(views.indexOf(mode) + 1) % views.length])
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || !camera) return
    // The document dismisses open controls as this event bubbles up.
    // The same press must not also move the guide or toggle the camera.
    if (
      document.activeElement === document.querySelector('#words') ||
      document.querySelector('#typesetting:not([inert]), #machineMenu:not([inert]), #pens:not([inert])')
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
    if (hit?.name === 'Drain_key') return actions.toggleGel()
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
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      if (placing) return
      scale(Math.exp(-clamp(e.deltaY, -90, 90) * (e.ctrlKey ? 0.009 : 0.0016)))
    },
    { passive: false },
  )
  let pinch
  for (const event of ['gesturestart', 'gestureend', 'gesturechange'])
    canvas.addEventListener(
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
    if (mode === 'follow' || mode === 'attached') {
      blend = 0
      return mode === 'follow'
        ? { camera: 'Follow pen', yaw: -20, tilt: 48, zoom, viewport }
        : { camera: 'Pen mount', yaw: 18, tilt: 23, zoom, viewport }
    }
    const overhead = mode === 'top'
    blend = reduced ? Number(overhead) : clamp(blend + ((overhead ? 1 : -1) * dt) / 0.42, 0, 1)
    if (blend !== Number(overhead)) request()
    const r = 1 - blend * blend * (3 - 2 * blend)
    return {
      yaw: ((bathView ? 13 : width < visibleHeight ? 15 : 20) + yaw) * r,
      tilt: 90 + ((bathView ? 55 : width < visibleHeight ? 52 : 45) + tilt - 90) * r,
      zoom,
      viewport,
    }
  }
  return { use, pose, overlay, resize, setPlacing }
}
