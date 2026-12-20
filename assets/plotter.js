import { machineSound } from './sound.js?v=5'
import { makeRig } from '../animation/rig.js?v=23'
import { clamp, paperRenderer } from '../animation/sequence.js?v=14'
import { machines, doublePen } from '../animation/machines.js?v=34'
import { machineArt, toolArt } from '../animation/tool-art.js?v=2'
import { layout, readText, typesetting, setGelForm } from './type.js?v=7'
import { bed, work } from './work.js?v=8'
import { gelBlue as bathBlue } from '../animation/gel-light.js?v=2'
import { gelProfiles, gelValue } from '../animation/gel-profiles.js'
import { controls } from './view.js?v=12'

const el = (id) => document.getElementById(id)
const words = el('words'),
  canvas = el('machine'),
  draw = el('draw'),
  status = el('status')
const sound = machineSound()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const palette = {
  Black: '#171920',
  Blue: '#005fff',
  Red: '#f93732',
  Orange: '#ff8000',
  Green: '#00896a',
  Violet: '#9e55f6',
}
const surfaces = new Map()
const paper = document.createElement('canvas')
const paint = paperRenderer(paper, matchMedia('(pointer:coarse)').matches ? 1400 : 2100)
let lastFrame, exporting = false
let active,
  rig,
  lightingPreview,
  queued,
  last,
  placing = false,
  size = 100,
  anchor = null
const textControls = typesetting(edit, () => size)
const view = controls(
  canvas,
  request,
  { box: guide, place, play, clear, toggleGel, tools: () => tools.open(true) },
  reduced,
)

function request() {
  queued ??= requestAnimationFrame(frame)
}
function frame(now) {
  queued = null
  if (exporting || !rig || !active || document.hidden || !canvas.clientWidth || !canvas.clientHeight) return
  const dt = clamp((now - (last ?? now)) / 1000, 0, 0.12)
  last = now
  const { running, machine, timeline, color, tool, speed } = active
  const moving = running && !active.paused
  const ratio = Math.min(
    2.25,
    devicePixelRatio,
    Math.sqrt((rig.hardware ? 4600000 : 1300000) / (canvas.clientWidth * canvas.clientHeight)),
  )
  rig.resize(Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio), moving)
  if (machine === 'gel') {
    const target = active.drained ? 0 : 1
    active.gelLevel ??= 1
    const delta = target - active.gelLevel
    active.gelLevel += Math.sign(delta) * Math.min(Math.abs(delta), reduced ? 1 : dt*1.25)
    if (active.gelLevel !== target) request()
  }
  const point = active.advance(dt, reduced)
  sound.motion(machine, point, moving && active.running && !el('stage').inert, dt)
  const index = timeline.clips.length - 1
  const dirty = paint(timeline, index, point)
  const shot = {
    ...view.pose(dt),
    gelLevel: active.gelLevel,
    gelForm: active.gelForm,
    machine,
    tool,
    color2: active.color2,
    color,
    speed,
    timeline,
    index,
    seconds: timeline.clips[index].write + active.time,
    layerStart: 0,
  }
  const camera = rig.render(shot, point, point, dirty)
  lastFrame = { shot, point }
  view.overlay(camera, guide(), machine === 'drill' ? '#ed591c' : color)
  document.body.classList.add('ready')
  if (moving) {
    if (!active.running) {
      status.textContent = machines[machine].label + ' finished.'
      refresh()
    }
    request()
  }
}
document.addEventListener('visibilitychange', () => {
  last = null
  request()
})

document.addEventListener('keydown', async event => {
  const key = event.key.toLowerCase()
  if (!['e', 's'].includes(key) || event.repeat || event.isComposing || event.defaultPrevented ||
      event.ctrlKey || event.metaKey || event.altKey || event.target.isContentEditable ||
      event.target.closest?.('input, textarea, select, [role="textbox"], dialog') ||
      !lastFrame || exporting || active.timeline !== lastFrame.shot.timeline) return
  event.preventDefault()
  const { shot, point } = lastFrame
  const surfaceOnly = key === 's'
  exporting = true
  const controller = new AbortController()
  const busy = el('exportProgress')
  busy.querySelector('button').onclick = () => controller.abort()
  busy.oncancel = event => { event.preventDefault(); controller.abort() }
  const bar = busy.querySelector('progress')
  bar.hidden = false
  bar.value = 0
  busy.querySelector('span').textContent = rig.supportsStudio ? 'Path tracing PNG' : 'Rendering PNG'
  busy.querySelector('button').textContent = 'Cancel'
  busy.showModal()
  try {
    let sheet
    if (!['drill', 'mirror', 'gel'].includes(shot.machine)) {
      sheet = document.createElement('canvas')
      paperRenderer(sheet, 4096)(shot.timeline, shot.index, point)
    }
    const png = !rig.supportsStudio && surfaceOnly && ['plotter', 'sewing'].includes(shot.machine)
      ? new Promise(resolve => sheet.toBlob(resolve, 'image/png'))
      : rig.overheadPNG(surfaceOnly, sheet, shot, point, controller.signal, fraction => { bar.value = fraction })
    request()
    const blob = await png
    busy.close()
    controller.signal.throwIfAborted()
    if (!blob) throw new Error('Empty image')
    const url = URL.createObjectURL(blob)
    const name = shot.machine + '-' + (surfaceOnly ? 'surface' : 'overhead') + '.png'
    const dialog = el('exportPreview')
    const img = dialog.querySelector('img')
    const link = el('downloadPNG')
    const restricted = embedded && window.origin === 'null' && !document.querySelector('meta[name="plotter-downloads"]')
    link.hidden = restricted
    el('exportSaveHint').hidden = !restricted
    dialog.querySelector('button').onclick = () => dialog.close()
    img.src = link.href = url
    img.alt = link.download = name
    dialog.onclose = () => {
      img.removeAttribute('src')
      link.removeAttribute('href')
      URL.revokeObjectURL(url)
    }
    dialog.showModal()
  } catch (error) {
    if (!controller.signal.aborted) {
      console.error(error)
      bar.hidden = true
      busy.querySelector('span').textContent = 'Could not export the drawing. ' + error.message
      busy.querySelector('button').textContent = 'Close'
      busy.querySelector('button').onclick = () => busy.close()
      busy.oncancel = null
    }
  } finally {
    if (!bar.hidden) busy.close()
    last = null
    exporting = false
    request()
  }
})
function guide() {
  if (placing) return layout(readText().text, anchor, size)
}
function place(point) {
  if (point && (active.running || draw.disabled)) return
  placing = !!point
  view.setPlacing(placing)
  if (placing) anchor = point
  el('placement').inert = !placing
  el('stage').classList.toggle('placing', placing)
  el('size').textContent = size + '%'
  el('smaller').disabled = size <= 10
  el('larger').disabled = size >= 100
  request()
}
function refresh() {
  const { text, missing } = readText()
  el('empty').disabled = !words.value
  draw.disabled = !text || !!missing.length || !active
  if (placing && draw.disabled) place(null)
  words.setAttribute('aria-invalid', String(!!missing.length))
  el('hint').textContent = missing.length ? 'Missing glyphs  ' + missing.join(' ') : ''
  draw.classList.toggle('running', !!active?.running && !active.paused)
  const action = active?.running
    ? active.paused
      ? 'Resume'
      : 'Pause'
    : machines[active?.machine ?? 'plotter'].action
  draw.querySelector('span').textContent = action
  draw.setAttribute('aria-label', action)
  el('positionText').disabled = draw.disabled || !!active?.running
  textControls.refresh()
  request()
}
el('positionText').onclick = () => {
  textControls.close()
  place(layout(readText().text, anchor, size).origin)
  el('size').focus({ preventScroll: true })
}
function start() {
  if (draw.disabled) return
  textControls.close()
  place(null)
  const { text } = readText()
  active.start(layout(text, anchor, size))
  if (active.machine === 'gel') active.lastPrint = text
  last = null
  status.textContent = machines[active.machine].action + ' ' + text
  refresh()
}
function play() {
  if (draw.disabled) return
  if (!active.running) return start()
  active.paused = !active.paused
  status.textContent = active.paused ? 'Paused' : 'Resumed'
  last = null
  refresh()
}
function clear() {
  if (!active) return
  active.clear()
  place(null)
  status.textContent = 'Cleared ' + machines[active.machine].surface
  refresh()
}
function edit() {
  if (active?.running) active.stop()
  refresh()
}
draw.onclick = play
el('clear').onclick = clear
words.oninput = edit
words.onkeydown = (e) => {
  if (e.isComposing) return
  if (e.altKey && e.key === 'ArrowDown') {
    e.preventDefault()
    if (!draw.disabled) place(layout(readText().text, anchor, size).origin)
    if (placing) el('size').focus({ preventScroll: true })
  }
  if (e.key === 'Enter' && !draw.disabled) {
    words.blur()
    start()
  }
  if (e.key === 'Escape') words.blur()
}
el('empty').onclick = () => {
  words.value = ''
  edit()
  words.focus()
}
const main = document.querySelector('main')
// A sandboxed iframe cannot read the parent Safari viewport. The keyboard
// can pan that viewport without resizing or scrolling the frame itself.
const embedded = window.self !== window.top
const touch = matchMedia('(any-pointer: coarse)')
let clippedTop = 0
function alignInput() {
  const offset = (window.visualViewport?.offsetTop ?? 0) - main.getBoundingClientRect().top + main.scrollTop
  const editing = embedded && touch.matches && document.activeElement === words
  main.classList.toggle('editing', editing)
  const inset = editing ? Math.max(clippedTop, main.clientHeight * 0.29) : 0
  main.style.setProperty('--editor-offset', Math.max(0, offset, inset) + 'px')
}
for (const target of [window, window.visualViewport, main]) target?.addEventListener('scroll', alignInput)
window.visualViewport?.addEventListener('resize', alignInput)
if (embedded) {
  const thresholds = Array.from({ length: 51 }, (_, i) => i / 50)
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    clippedTop = entry.intersectionRect.top - entry.boundingClientRect.top
    alignInput()
  }, { threshold: thresholds }).observe(main)
}
window.addEventListener('resize', alignInput)
words.addEventListener('focus', alignInput)
words.addEventListener('blur', () => requestAnimationFrame(alignInput))
// Keep the field under the finger through the click, even when the keyboard closes.
for (const button of [el('type'), el('empty')]) {
  button.addEventListener('pointerdown', e => {
    if (main.classList.contains('editing')) e.preventDefault()
  })
}
el('type').addEventListener('click', () => words.blur())
words.addEventListener(
  'focus',
  () =>
    requestAnimationFrame(() => {
      if (document.activeElement === words && words.value === words.defaultValue) words.select()
    }),
  { once: true },
)
document.querySelector('.field').onclick = (e) => {
  if (e.target === e.currentTarget) words.focus()
}

el('centre').onclick = () => {
  anchor = null
  request()
}
el('apply').onclick = () => {
  place(null)
  draw.focus({ preventScroll: true })
}
for (const [id, delta] of [
  ['smaller', -10],
  ['larger', 10],
  ['size', 0],
]) {
  el(id).onclick = () => {
    size = delta ? clamp(size + delta, 10, 100) : 100
    place(guide().origin)
  }
}
el('placement').onkeydown = (e) => {
  if (!e.key.startsWith('Arrow')) return
  e.preventDefault()
  const step = e.shiftKey ? 0.1 : 0.025
  const p = guide().origin
  p.x += e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0
  p.z += e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0
  place(p)
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && placing) place(null)
})

function picker(button, menu, closeOther) {
  function open(on) {
    if (on) closeOther()
    button.setAttribute('aria-expanded', String(on))
    menu.inert = !on
    if (menu.id === 'pens') menu.setAttribute('aria-hidden', String(!on))
  }
  const expanded = () => button.getAttribute('aria-expanded') === 'true'
  function close() {
    open(false)
    button.focus({ preventScroll: true })
  }
  button.onclick = () => open(!expanded())
  for (const event of ['pointerdown', 'focusin'])
    document.addEventListener(event, (e) => {
      if (expanded() && !button.parentElement.contains(e.target)) open(false)
    })
  // Pointer activation doesn't always give the button keyboard focus.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && expanded()) {
      e.stopPropagation()
      close()
    }
  })
  button.parentElement.onkeydown = (e) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    open(true)
    const items = [...menu.children]
    const i = items.indexOf(document.activeElement)
    const selected = menu.querySelector('[aria-checked=true],[aria-pressed=true]')
    const next = items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]
    const item = e.key === 'Home' ? items[0] : e.key === 'End' ? items.at(-1) : i === -1 ? selected : next
    item?.focus()
  }
  return { open, close }
}
const models = picker(el('machineOpen'), el('machineMenu'), () => tools.open(false))
const tools = picker(el('pen'), el('pens'), () => models.open(false))
const icon = (id) => '<svg viewBox="0 0 32 28" aria-hidden="true">' + machineArt[id] + '</svg>'
const art = (tool) =>
  '<svg viewBox="0 0 24 32" aria-hidden="true"><g stroke="none">' + toolArt[tool] + '</g></svg>'
for (const [id, model] of Object.entries(machines)) {
  const row = document.createElement('button')
  row.dataset.model = id
  row.style.setProperty('--n', el('machineMenu').childElementCount)
  row.setAttribute('role', 'menuitemradio')
  row.setAttribute('aria-description', model.description)
  row.innerHTML = icon(id) + model.label
  row.onclick = () => {
    models.close()
    switchMachine(id)
  }
  el('machineMenu').append(row)
}
for (const [name, color] of Object.entries(palette)) {
  const item = document.createElement('button')
  item.value = color
  item.setAttribute('aria-label', name)
  item.style.setProperty('--colour', color)
  item.onclick = () => {
    active.change({ color: item.value })
    updateTools()
  }
  el('palette').append(item)
}
for (const [id, key] of [['leftInk', 'color'], ['rightInk', 'color2']]) {
  el(id).oninput = () => {
    active.change({ [key]: el(id).value })
    updateTools()
  }
}
function updateTools() {
  const { tool, color } = active
  const paired = tool === doublePen
  el('pairInk').hidden = !paired
  el('leftInk').value = color
  el('rightInk').value = active.color2
  for (const item of el('palette').querySelectorAll('button')) item.hidden = paired || active.machine === 'drill'
  el('stylus').style.setProperty('--paint2', active.color2)
  el('stylus').style.setProperty('--paint', color)
  el('tool').innerHTML = art(tool)
  el('pen-name').textContent = active.machine === 'gel' ? tool.split(' ')[0] : tool
  for (const item of el('pens').children) item.setAttribute('aria-pressed', String(item.value === tool))
  for (const item of el('palette').querySelectorAll('button'))
    item.setAttribute('aria-pressed', String(item.value === color))
  request()
}
async function switchMachine(id) {
  if (!active || active.machine === id) return
  const stage = el('stage')
  if (reduced || !stage.animate) return choose(id)
  const order = Object.keys(machines)
  const direction = order.indexOf(id) > order.indexOf(active.machine) ? 1 : -1
  const away = (sign) => ({ transform: `translateX(${sign * direction * 100}%)` })
  const center = { transform: 'translateX(0%)' }
  el('machineOpen').disabled = true
  stage.inert = true
  // Match the speed at the two screen edges, then ease the new machine to rest.
  const exit = stage.animate([center, away(-1)], {
    duration: 300,
    easing: 'cubic-bezier(.5,0,.8,.55)',
    fill: 'forwards',
  })
  try {
    await exit.finished
    choose(id)
    // Render the incoming bed before revealing the canvas again.
    await new Promise(requestAnimationFrame)
    exit.cancel()
    await stage.animate([away(1), center], { duration: 400, easing: 'cubic-bezier(.2,.6,.35,1)' }).finished
  } finally {
    exit.cancel()
    stage.inert = false
    el('machineOpen').disabled = false
  }
}
function choose(id) {
  if (!rig || active?.machine === id) return
  const fresh = !surfaces.has(id)
  const blue = id === 'gel' ? bathBlue : palette.Blue
  const inherited = active?.color
  const swatch = el('palette').querySelector('[aria-label="Blue"]')
  swatch.value = blue
  swatch.style.setProperty('--colour', blue)
  if (fresh) {
    const color = !inherited || [bathBlue, palette.Blue].includes(inherited) ? blue : inherited
    surfaces.set(id, work(id, color))
  }
  active = surfaces.get(id)
  syncGelForm()
  el('gelControls').hidden = id !== 'gel'
  syncDrain()
  const model = machines[id]
  last = null
  place(null)
  view.use(rig.setBed(bed, rig.hardware ? 'high' : 'draft', id, lightingPreview))
  el('machineIcon').innerHTML = icon(id)
  el('machineName').textContent = model.label
  el('machineOpen').setAttribute('aria-label', 'Change machine, currently ' + model.label)
  el('stage').setAttribute('aria-label', model.label)
  canvas.setAttribute(
    'aria-label',
    '3D ' +
      model.label +
      '. Tap or press Enter to cycle through 3D, flat, tool-follow and tool-mounted views. Drag to turn, pinch or scroll to zoom, double click to reset.',
  )
  for (const row of el('machineMenu').children)
    row.setAttribute('aria-checked', String(row.dataset.model === id))
  el('palette').setAttribute('aria-label', id === 'drill' ? 'Cut depth' : model.color + ' colour')
  el('depth').hidden = id !== 'drill'
  for (const item of el('palette').querySelectorAll('button')) item.hidden = id === 'drill'
  el('clear').setAttribute('aria-label', 'Clear ' + model.surface)
  const prompt = 'Choose ' + model.noun.toLowerCase()
  el('pen').setAttribute('aria-description', prompt)
  el('pens').setAttribute('aria-label', prompt)
  el('pens').replaceChildren()
  model.tools.forEach((tool, i) => {
    const row = document.createElement('button')
    row.value = tool
    row.style.setProperty('--n', i)
    row.innerHTML = '<span class="tool">' + art(tool) + '</span>' + tool
    row.onclick = () => {
      if (active.tool !== tool) active.change({ tool })
      updateTools()
      tools.close()
    }
    el('pens').append(row)
  })
  dial.setAttribute('aria-valuenow', active.speed)
  dial.setAttribute('aria-valuetext', active.speed + '×')
  dial.dataset.readout = 'Speed ' + active.speed + '×'
  status.textContent = model.label
  updateTools()
  refresh()
  if (fresh && !draw.disabled) start()
}
const nozzle = el('gelForm')
const amount = el('gelThickness')
const adjustment = el('gelWeightRow')
for (const [id, profile] of Object.entries(gelProfiles)) {
  const option = new Option(profile.name, id)
  option.setAttribute('aria-description', profile.label)
  nozzle.add(option)
}
function syncGelForm() {
  if (active.machine !== 'gel') return setGelForm(null)
  const { gelForm } = active
  const { name, label, setting } = gelProfiles[gelForm]
  const value = gelValue(active)
  setGelForm(gelForm, value)
  nozzle.value = gelForm
  nozzle.setAttribute('aria-description', label)
  el('gelFormRow').querySelector('span').textContent = name
  adjustment.hidden = !setting
  if (!setting) return
  const { min, max, step, unit } = setting
  if (amount.dataset.key !== setting.key) {
    Object.assign(amount, { min, max, step })
    amount.dataset.key = setting.key
    amount.setAttribute('aria-label', setting.label)
    adjustment.querySelector('span').textContent = setting.name
    adjustment.classList.toggle('signed', min < 0)
  }
  amount.value = value
  amount.style.setProperty('--level', (100 * (value - min)) / (max - min) + '%')
  const display = value + unit
  amount.setAttribute('aria-valuetext', display)
  adjustment.querySelector('output').value = display
}
function updateGelForm() {
  syncGelForm()
  const { text } = readText()
  if (!draw.disabled && active.lastPrint === text) active.reshape(layout(text, anchor, size))
  refresh()
}
nozzle.onchange = () => {
  active.gelForm = nozzle.value
  updateGelForm()
}
amount.oninput = () => {
  active[gelProfiles[active.gelForm].setting.key] = +amount.value
  updateGelForm()
}
function syncDrain() {
  const action = active.drained ? 'Refill' : 'Drain'
  el('drainGel').firstElementChild.textContent = action
  el('drainGel').setAttribute('aria-label', action + ' gel')
}
function toggleGel() {
  if (active?.machine !== 'gel') return
  active.drained = !active.drained
  syncDrain()
  request()
}
el('drainGel').onclick = toggleGel
el('cutDepth').oninput = (e) => {
  active.setDepth(+e.target.value)
  el('depth').querySelector('output').value = active.cutDepth.toFixed(1) + ' mm'
  request()
}
const dial = el('speed')
const rates = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4]
let timer,
  drag,
  scroll = 0,
  previous = 0
function speed(index, wrap = false) {
  const next = clamp(index, 0, rates.length - 1)
  const value = rates[next]
  if (value !== active.speed) sound.detents(wrap ? 1 : Math.abs(next - rates.indexOf(active.speed)))
  active.speed = value
  dial.setAttribute('aria-valuenow', value)
  dial.setAttribute('aria-valuetext', value + '×')
  dial.dataset.readout = 'Speed ' + value + '×'
  dial.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => dial.classList.remove('show'), 950)
  request()
}
dial.onkeydown = (e) => {
  const i = rates.indexOf(active.speed)
  const steps = {
    ArrowRight: i + 1,
    ArrowUp: i + 1,
    ArrowLeft: i - 1,
    ArrowDown: i - 1,
    Home: 0,
    End: rates.length - 1,
    Enter: 3,
    ' ': 3,
  }
  if (Object.hasOwn(steps, e.key)) {
    e.preventDefault()
    speed(steps[e.key])
  }
}
dial.onwheel = (e) => {
  if (e.ctrlKey) return
  e.preventDefault()
  if (e.timeStamp - previous > 180) scroll = 0
  previous = e.timeStamp
  scroll += (e.deltaX - e.deltaY) * (e.deltaMode ? 30 : 1)
  if (Math.abs(scroll) >= 22) {
    speed(rates.indexOf(active.speed) + Math.sign(scroll))
    scroll = 0
  }
}
dial.onpointerdown = (e) => {
  if (e.button || !e.isPrimary) return
  dial.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, index: rates.indexOf(active.speed) }
  dial.classList.add('turning')
}
dial.onpointermove = (e) => {
  if (e.pointerId !== drag?.id) return
  const dx = e.clientX - drag.x,
    dy = drag.y - e.clientY
  if (Math.hypot(dx, dy) > 5) drag.moved = true
  const index = clamp(drag.index + Math.round((dx + dy) / 18), 0, rates.length - 1)
  if (active.speed !== rates[index]) speed(index)
}
dial.onpointerup = (e) => {
  if (e.pointerId === drag?.id && !drag.moved) speed((drag.index + 1) % rates.length, true)
}
dial.onlostpointercapture = () => {
  dial.classList.remove('turning')
  drag = null
}

async function init() {
  el('machineOpen').disabled = el('pen').disabled = el('palette').inert = true
  refresh()
  try {
    rig = await makeRig(canvas, paper)
    if (rig.hardware && new URLSearchParams(location.search).get('lighting') === 'cycles') {
      try {
        const { preview } = await import('../animation/plotter-light.js')
        lightingPreview = await preview(request)
      } catch (error) {
        console.warn('Using the original lighting.', error)
      }
    }
    canvas.addEventListener('webglcontextrestored', () => {
      view.use(rig.setBed(bed, 'high', active.machine, lightingPreview))
      request()
    })
    choose('plotter')
    el('machineOpen').disabled = el('pen').disabled = el('palette').inert = false
  } catch (error) {
    console.error(error)
    el('hint').textContent = 'Could not load the machines. Reload to try again.'
  }
}
init()
