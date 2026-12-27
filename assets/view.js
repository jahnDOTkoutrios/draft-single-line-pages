import { interpolateView, dragView } from '../animation/keyframes.js?v=3'
export { interpolateView }
import { Raycaster, Plane, Vector3 } from '../animation/vendor.js?v=6'
import { clamp } from '../animation/sequence.js?v=15'
import { bed } from './work.js?v=9'
import { placementFrame } from './placement.js'
import { font } from '../animation/draft.js'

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

// Two traces leave the upper left together, turn the adjacent corners and
// meet at the far grip. Time each grip to its distance along the projected
// frame, so a single line and a tall column both land on the same beat.
function drawGuide(guide, frame, glyphs, px) {
  const [start, right, , bottom] = frame.corners
  const length = ([x, y]) => Math.hypot(x - start[0], y - start[1])
  const span = length(right) + length(bottom)
  const outline = guide.querySelector('polygon')
  const grips = guide.querySelectorAll('circle')
  const radius = parseFloat(getComputedStyle(grips[0]).r) || grips[0].r.baseVal.value
  // Read all lengths before starting animations to avoid a style flush per glyph.
  const paths = guide.querySelector('g').children
  const distances = glyphs.map((_, i) => Math.ceil(paths[i].getTotalLength() * px) + 2)
  const duration = 460
  outline.animate([
    { strokeDasharray: '0 ' + 2 * span, strokeDashoffset: 0, fillOpacity: 0 },
    { strokeDasharray: 2 * span + ' 0', strokeDashoffset: span, fillOpacity: getComputedStyle(outline).fillOpacity },
  ], { delay: 25, duration, fill: 'backwards', easing: 'cubic-bezier(.445,.05,.55,.95)' })
  const stops = [0, length(right) / span, 1, length(bottom) / span]
  grips.forEach((grip, i) => {
    const arrival = Math.acos(1 - 2 * stops[i]) / Math.PI
    grip.animate([{ r: '0px' }, { r: radius + 1.5 + 'px', offset: .62 }, { r: radius + 'px' }],
      { delay: duration * arrival, duration: 154, fill: 'backwards', easing: 'cubic-bezier(.22,.8,.34,1)' })
  })

  // Stagger by a letter's position on the bed, independently of line breaks.
  // Non-scaling strokes use screen-space dashes even inside the SVG matrix.
  const sweep = glyphs.map(({ x, z }) => x + z)
  const first = Math.min(...sweep)
  const range = Math.max(...sweep) - first
  distances.forEach((distance, i) => {
    const delay = range ? 305 * Math.pow((sweep[i] - first) / range, .76) : 0
    // Leave room for the round cap before the first stroke starts.
    const strokeDasharray = distance + ' ' + (distance + 6)
    paths[i].animate([{ strokeDasharray, strokeDashoffset: distance + 3 }, { strokeDasharray, strokeDashoffset: 0 }],
      { delay: 55 + delay, duration: range ? 305 : 500, fill: 'backwards', easing: 'cubic-bezier(.56,.01,.26,1)' })
  })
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
  const lineTools = document.querySelector('#lineTools')
  const styleMenu = document.querySelector('#styleMenu')
  // Drawing is purely presentational. Never let an in-flight dash hide a
  // freshly reflowed line or delay grabbing a handle.
  function finishGuide() {
    for (const animation of guide.getAnimations?.({ subtree: true }) ?? []) animation.cancel()
  }
  lineTools?.addEventListener('input', finishGuide)
  lineTools?.addEventListener('click', finishGuide)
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
  let drag, frame, lastTap, stations, targets, width, height, visibleHeight, viewport, framing

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    // The portfolio can extend the canvas behind Safari's bars. Measure the
    // controls in canvas coordinates and gestures in the visible area.
    visibleHeight = stage.parentElement.clientHeight
    // On a phone the text row sits above the tools. Frame the model between
    // the shortcuts and that row, independent of the keyboard animation.
    const compact = stage.parentElement.classList.contains('compact')
    const shortcut = getComputedStyle(document.getElementById('openExport'))
    const top = (compact ? parseFloat(shortcut.top) + parseFloat(shortcut.height)
      : entry.offsetTop + entry.offsetHeight) - stage.offsetTop
    const bottom = (compact ? Math.min(entry.offsetTop, dock.offsetTop) : dock.offsetTop) - stage.offsetTop
    // In landscape the strip fits between the two corner shortcuts.
    const wide = stage.parentElement.classList.contains('wide')
    const toolsTop = wide ? parseFloat(shortcut.top) - stage.offsetTop : top + 10
    // Keep a square clear for the machine on tall phones. Otherwise dock
    // under the text field, independent of camera angle and line breaks.
    const edge = (bottom + top - width) / 2
    if (lineTools) lineTools.style.top = 'max(' + toolsTop + 'px, ' + edge + 'px - var(--strip-height))'
    let proofTop = top, leftInset = 0
    if (styleMenu && !styleMenu.inert) {
      // Keep the paper visible throughout a comparison. Choose the larger
      // opening beside or below the picker without changing the user's zoom.
      const menu = styleMenu.getBoundingClientRect(), rect = stage.getBoundingClientRect()
      const right = menu.right - rect.left
      const below = menu.bottom - rect.top + 6
      if (width - right > Math.max(160, (bottom - below) * 1.5)) {
        leftInset = right / width
        proofTop = lineTools.offsetTop + lineTools.offsetHeight
      } else proofTop = below
    }
    viewport = {
      center: (bottom + proofTop) / (2 * height),
      height: Math.max(80, bottom - proofTop) / height,
      leftInset,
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
      // Anchor labels to the panel so the drain key can depress underneath.
      if (handle) stations.push({ element, handle, anchor: handle.position.clone() })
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
      const { element, handle, anchor } = station
      const [x, y] = project(handle.parent.localToWorld(anchor.clone()))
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
    const opening = !frame && !reduced && guide.animate
    frame = placementFrame(box, (x, z) => project(new Vector3(x, 0.326, z)))
    guide.style.color = color
    guide.querySelector('polygon').setAttribute('points', frame.corners.join(' '))
    guide.querySelectorAll('circle').forEach((grip, i) => {
      grip.setAttribute('cx', frame.corners[i][0])
      grip.setAttribute('cy', frame.corners[i][1])
    })
    // Preview the pending pass without putting any ink into the renderer.
    const preview = guide.querySelector('g')
    preview.setAttribute('transform', 'matrix(' + frame.matrix.join(' ') + ') scale(' + box.scale + ')')
    const glyphs = box.solidGlyphs()
    while (preview.childElementCount > glyphs.length) preview.lastElementChild.remove()
    glyphs.forEach(({ key, x, z }, i) => {
      const path = preview.children[i] ?? preview.appendChild(document.createElementNS(guide.namespaceURI, 'path'))
      if (path.dataset.key !== key) {
        path.setAttribute('d', font.strokes[key].join(' '))
        path.dataset.key = key
      }
      path.setAttribute('transform', 'translate(' + (x - box.origin.x) / box.scale + ' ' + (z - box.origin.z) / box.scale + ')')
    })
    if (opening) drawGuide(guide, frame, glyphs, unit * box.scale)
  }
  function localPoint(e) {
    const rect = canvas.getBoundingClientRect()
    return [(e.clientX - rect.left) * width / rect.width, (e.clientY - rect.top) * height / rect.height]
  }
  function placementCursor(handle) {
    const cursor = handle === null ? 'default' : handle === 'move' ? 'move'
      : handle % 2 ? 'nesw-resize' : 'nwse-resize'
    canvas.style.setProperty('--placement-cursor', cursor)
  }
  function updateDrag(shift) {
    const { frame, handle, dx, dy } = drag
    // Choose once per Shift press. Crossing a diagonal must not flip the axis.
    if (shift && handle === 'move') drag.axis ??= frame.moveAxis(dx, dy)
    else drag.axis = null
    actions.place(frame.drag(handle, dx, dy, drag.axis))
  }
  function dragModifier(e) {
    if (e.key === 'Shift' && !e.repeat && drag?.moved && drag.handle === 'move')
      updateDrag(e.shiftKey)
  }
  window.addEventListener('keydown', dragModifier)
  window.addEventListener('keyup', dragModifier)
  function aim(e) {
    ray.setFromCamera({ x: (2 * e.clientX) / width - 1, y: 1 - (2 * e.clientY) / height }, camera)
  }
  function paper(e) {
    if (!camera) return
    aim(e)
    const hit = ray.ray.intersectPlane(plane, new Vector3())
    return hit && Math.abs(hit.x) <= bed.width / 2 && Math.abs(hit.z) <= bed.depth / 2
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
    drag = frame = lastTap = null
    pinch = null
    for (const element of hardware) element.inert = value
    if (value) {
      placementCursor(null)
      // Finish any view transition before mapping touches to the work surface.
      yaw = tilt = 0
      if (bathView || mode === 'follow' || mode === 'attached') setView('top')
      transition = current = null
    } else finishGuide()
  }
  function setView(next) {
    if (mode !== next && current && !reduced && !placing) {
      const duration = next === 'attached' || current.mounted ? 0.72 : next === 'follow' ? 0.58 : 0.42
      transition = { from: current, duration, elapsed: 0 }
    }
    if (mode !== next) yaw = tilt = 0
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
      document.querySelector('#machineMenu:not([inert]), #styleMenu:not([inert]), #pens:not([inert]), #colourOpen[aria-expanded=true], #inkEditor:not([inert])')
    ) {
      document.querySelector('#words').blur()
      return
    }
    if (placing) {
      if (!e.isPrimary || drag || !frame) return
      finishGuide()
      const [x, y] = localPoint(e)
      const handle = frame.hit(x, y, e.pointerType !== 'mouse')
      if (handle === null) return actions.place(null)
      canvas.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId, x, y, handle, frame, moved: false }
      placementCursor(handle)
      return
    }
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      moved: e.isPrimary ? 0 : Infinity,
      mode,
      start: e.timeStamp,
    })
    if (fingers.size > 1) for (const f of fingers.values()) f.pinched = true
  }
  canvas.onpointerleave = () => canvas.removeAttribute('data-over-control')
  canvas.onpointermove = (e) => {
    if (placing) {
      if (!frame) return
      const [x, y] = localPoint(e)
      if (!drag) return placementCursor(frame.hit(x, y, e.pointerType !== 'mouse'))
      if (drag.id !== e.pointerId) return
      const dx = x - drag.x, dy = y - drag.y
      if (!drag.moved && Math.hypot(dx, dy) < 2) return
      drag.moved = true
      drag.dx = dx
      drag.dy = dy
      updateDrag(e.shiftKey)
      return
    }
    const f = fingers.get(e.pointerId)
    if (!f) {
      canvas.toggleAttribute('data-over-control', !!target(e))
      return
    }
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y
    const d = fingers.size === 2 ? distance() : 0
    f.x = e.clientX
    f.y = e.clientY
    f.moved += Math.hypot(dx, dy)
    if (d) scale(distance() / d)
    else if (mode !== 'top' && !f.pinched && !pinch && f.moved >= 6) {
      canvas.setAttribute('data-orbiting', '')
      canvas.removeAttribute('data-over-control')
      const base = cameraPose(mode, width < visibleHeight, bathView, zoom)
      const moved = dragView({ ...base, yaw: base.yaw + yaw, tilt: base.tilt + tilt },
        dx, dy, width, height, visibleHeight)
      yaw = moved.yaw - base.yaw
      tilt = moved.tilt - base.tilt
      request()
    }
  }
  canvas.onpointerup = (e) => {
    canvas.removeAttribute('data-orbiting')
    if (placing) {
      if (drag?.id !== e.pointerId) return
      const tap = !drag.moved && drag.handle === 'move'
      if (tap && lastTap && e.timeStamp - lastTap.time < 350 &&
          Math.hypot(drag.x - lastTap.x, drag.y - lastTap.y) < 18) {
        actions.fit()
        lastTap = null
      } else lastTap = tap ? { x: drag.x, y: drag.y, time: e.timeStamp } : null
      drag = null
      return
    }
    const f = fingers.get(e.pointerId)
    if (!f || f.pinched || pinch || !Number.isFinite(f.moved)) return
    // Wait for release so a second finger can still turn a drag into a pinch.
    if (f.moved + Math.hypot(e.clientX - f.x, e.clientY - f.y) >= 6) {
      if (f.mode === 'top' && mode === 'top') toggleView()
      return
    }
    if (e.timeStamp - f.start > 450) return
    if (mode === 'follow' || mode === 'attached') return toggleView()
    const hit = target(e)
    if (hit)
      return hit.name === 'Key' ? actions.play() : hit.name === 'Key001' ? actions.clear() : actions.tools()
    // Only raycast the complete machine on a tap, never during an orbit.
    if (paper(e) || ray.intersectObject(machine, true).some(({ object }) => object.visible)) toggleView()
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    canvas.removeAttribute('data-orbiting')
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
    if (placing) {
      finishGuide()
      return actions.placementKey(e)
    }
    if (e.key === 'Enter') {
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
    if (mode === 'angled' && !fingers.size && !keys.size && (yaw || tilt)) {
      const k = reduced ? 0 : Math.exp(-dt / 0.145)
      yaw = ((((yaw % 360) + 540) % 360) - 180) * k
      tilt *= k
      if (Math.abs(yaw) + Math.abs(tilt) < 0.05) yaw = tilt = 0
      else request()
    }
    const portrait = width < visibleHeight
    const target = cameraPose(mode, portrait, bathView, placing ? Math.min(zoom, 100) : zoom)
    target.yaw += yaw
    target.tilt += tilt
    if (transition) {
      // The first frame after idle may include seconds of idle time.
      if (transition.started) transition.elapsed += dt
      transition.started = true
      if (transition.elapsed >= transition.duration) transition = null
      else request()
    }
    current = transition ? interpolateView(transition.from, target, transition.elapsed / transition.duration)
      : { ...target, follow: Number(mode === 'follow'), mounted: Number(mode === 'attached') }
    if (!framing || reduced || (!framing.leftInset && !viewport.leftInset && !placing)) framing = { ...viewport }
    for (const key of ['center', 'height', 'leftInset', 'visible']) {
      const delta = viewport[key] - framing[key]
      if (Math.abs(delta) < .001) framing[key] = viewport[key]
      else {
        framing[key] += delta * (1 - Math.exp(-dt / .072))
        request()
      }
    }
    return { ...current, viewport: { ...framing } }
  }
  function exportViews(shot) {
    const poses = Object.fromEntries(views.map(id => [id, cameraPose(id, width < visibleHeight, bathView, shot.zoom)]))
    // Keep a hand-rotated view without capturing an unfinished transition.
    if (!transition) Object.assign(poses[mode], { yaw: shot.yaw, tilt: shot.tilt })
    return { mode, poses }
  }
  return { use, pose, overlay, resize, setPlacing, exportViews }
}
