import { surfaceChange } from './clear-surface.js?v=4'
import { penExchange } from './pen-exchange.js?v=9'
import { toolLabel } from '../animation/silicone.js?v=2'
import { machineSound } from './sound.js?v=12'
import { makeRig } from '../animation/rig.js?v=83'
import { plotterModels } from '../animation/plotter-models.js?v=2'
import { machineEntrance, machineExit } from './assembly.js?v=11'
import { clamp, paperRenderer, trace } from '../animation/sequence.js?v=21'
import { machines, doublePen } from '../animation/machines.js?v=36'
import { machineArt, nozzleArt, toolArt } from '../animation/tool-art.js?v=9'
import { layout, readText, defaultGap, setGelForm } from './type.js?v=21'
import { selectFamily, familyName, offgridSource, keepPrintedGlyphs } from './families.js'
import { fontDrop } from './font-drop.js?v=11'
import { fontPicker } from './font-picker.js?v=5'
import { bed, work } from './work.js?v=17'
import { defaultGelForm, gelProfiles, gelValue } from '../animation/gel-profiles.js?v=3'
import { gelShape, sweepCacheSize, textFrames } from '../animation/gel-print.js?v=9'
import { controls } from './view.js?v=34'
import { mobileDock } from './dock.js?v=15'
import { inkControls, palette, useClassic } from './inks.js?v=4'
import { inkSpace } from '../animation/ink-color.js'
import { exportDrawing } from './still.js?v=18'
import { dial, notify } from './dials.js?v=3'

const el = (id) => document.getElementById(id)
const words = el('words'),
  draw = el('draw'),
  status = el('status')
const sound = machineSound()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const surfaces = new Map()
const paper = document.createElement('canvas')
const coarse = matchMedia('(pointer:coarse)').matches
let paint, clearing
function blankSheet(timeline) {
  const fresh = document.createElement('canvas')
  paperRenderer(fresh, coarse ? 1400 : 2100, inkSpace())(timeline, 0, timeline.clips[0].points[0])
  return fresh
}
function endClear() {
  if (clearing) {
    sound.clear()
    sound.tank()
  }
  clearing?.dispose()
  clearing = null
}
// Direct visits start visible. The terminal opts out during mobileDock()
// until its own entrance has settled.
let viewerVisible = true
let lastFrame, assembly, exchange, exporting = false, contextLost = false
let active,
  rig,
  canvas,
  view,
  queued,
  last,
  placing = false,
  size = 100,
  anchor = null
const lineTools = el('lineTools')
// Some messages wrap. Leave room below the text field without changing
// the camera framing or the position of the field itself.
new ResizeObserver(([{ contentRect }]) => {
  lineTools.style.setProperty('--hint-space', contentRect.height ? contentRect.height + 10 + 'px' : '0px')
}).observe(el('hint'))
const lineGap = el('lineGap')
const letterGap = el('letterGap')
const typeStyle = el('typeStyle')
const styleMenu = el('styleMenu')
const formatting = { lines: 0, gap: defaultGap, tracking: 0, style: typeStyle.value }
const params = new URLSearchParams(location.search)
const experimental = params.get('experimental') === '1' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

function request() {
  queued ??= requestAnimationFrame(frame)
}
function pairedHead(surface) {
  return surface.machine === 'plotter' && (surface.running ? !!surface.drawing.rotary : !!offgridSource())
}
function frame(now) {
  queued = null
  if (contextLost || exporting || !rig || !active || document.hidden || !canvas.clientWidth || !canvas.clientHeight) return
  if (el('specimen')?.open || (viewerVisible === false && !assembly)) {
    sound.clear()
    sound.tank()
    return
  }
  const dt = clamp((now - (last ?? now)) / 1000, 0, 0.12)
  last = now
  const { running, machine, color, tool, speed } = active
  if (clearing && (assembly || running || reduced)) endClear()
  const rotary = pairedHead(active)
  const target = { tool, tool2: active.tool2, machine, color, color2: active.color2, running, rotary }
  exchange = reduced || assembly ? null : penExchange(lastFrame?.shot, target, exchange, dt)
  const moving = running && !active.paused && !assembly && !exchange
  const pixelBudget = rig.hardware ? 4600000 : coarse || moving || !!clearing ? 1300000 : 2600000
  const ratio = Math.min(
    2.25,
    devicePixelRatio,
    Math.sqrt(pixelBudget / (canvas.clientWidth * canvas.clientHeight)),
  )
  rig.resize(Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio), moving || !!assembly || !!exchange || !!clearing)
  if (machine === 'gel') {
    const target = active.drained ? 0 : 1
    active.gelLevel ??= 1
    const delta = target - active.gelLevel
    active.gelLevel += Math.sign(delta) * Math.min(Math.abs(delta), reduced ? 1 : dt*1.25)
    if (active.gelLevel !== target) request()
  }
  const previous = active.timeline
  const point = active.advance(assembly || exchange ? 0 : dt, reduced)
  const { timeline } = active
  if (machine === 'gel' && (timeline !== previous || (running && !active.running))) syncGelForm()
  sound.motion(machine, point, moving && active.running && !el('stage').inert, dt)
  if (assembly) sound.assembly(machine, assembly)
  const index = timeline.clips.length - 1
  const pose = view.pose(dt)
  const shot = {
    ...(assembly ? assembly.view(pose) : pose),
    gelLevel: machine === 'gel' && assembly ? assembly.gelLevel(active.gelLevel) : active.gelLevel,
    gelForm: active.gelForm,
    printingForm: active.running ? timeline.clips[index].shot.gelForm : active.gelForm,
    drained: active.drained,
    cutDepth: active.cutDepth,
    machine,
    tool, tool2: active.tool2, rotary,
    color2: active.color2,
    color,
    speed,
    timeline,
    index,
    seconds: timeline.clips[index].write + active.time,
    layerStart: 0,
  }
  const setting = machine === 'gel' && gelProfiles[active.gelForm].setting
  if (setting) shot[setting.key] = gelValue(active)
  const change = clearing?.sample(dt, shot, point)
  if (clearing) {
    if (!change) endClear()
    else sound.clear(machine, clearing)
    request()
  }
  sound.tank(machine === 'gel' ? (change?.shot ?? shot).gelLevel : null, active.drained, assembly ?? clearing)
  const dirty = !change && paint(timeline, index, point)
  const display = exchange ? {
    ...shot, ...exchange.pen, penScale: exchange.scale, penLift: exchange.lift, penSlot: exchange.slot,
  } : shot
  const camera = change
    ? rig.render(change.shot, change.point, change.point, false, null, clearing)
    : rig.render(display, point, point, dirty, null, assembly)
  document.body.classList.add('ready')
  if (!lastFrame) el('openExport').disabled = false
  // Keep the placement guide and pointer camera live during assembly.
  // Hardware hit targets belong to the seated machine only.
  view.overlay(camera, guide(), machine === 'drill' ? '#ed591c' : color, !!assembly)
  if (assembly) {
    request()
    return
  }
  lastFrame = { shot, point }
  if (exchange) request()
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

function canTogglePrint() {
  return active && !exporting && !el('stage').inert && !document.querySelector('main [aria-expanded="true"]')
}
// The homepage keeps focus until the first click inside its embedded viewer.
if (window.parent !== window && document.querySelector('meta[name="plotter-viewport"]')) {
  window.addEventListener('message', ({ source, data }) => {
    if (source === window.parent && data?.type === 'plotter-play' && canTogglePrint()) play()
  })
}

document.addEventListener('keydown', event => {
  const key = event.key.toLowerCase()
  if (![' ', 'e', 's'].includes(key) || event.isComposing || event.defaultPrevented ||
      event.ctrlKey || event.metaKey || event.altKey || event.target.isContentEditable ||
      event.target.closest?.('input, textarea, select, [role="textbox"], dialog')) return
  if (key === ' ') {
    // Keep Space local to open menus and keyboard-focused controls. A mouse
    // click on Clear or a colour can leave a dock button focused as well.
    if (event.shiftKey || !canTogglePrint()) return
    if (event.target !== draw && event.target.closest?.('button, a, [role="button"]') &&
        !event.target.matches('.quiet-focus #dock button')) return
    event.preventDefault()
    if (!event.repeat) play()
    return
  }
  if (event.repeat) return
  event.preventDefault()
  openExport(key === 's')
})
el('openExport').onclick = () => openExport()
async function openExport(surfaceOnly = false) {
  if (assembly && !el('stage').inert) {
    await assembly.finish()
    // The first frame after seating records the actual shot for export.
    await new Promise(requestAnimationFrame)
  }
  if (!lastFrame || contextLost || exporting || el('stage').inert || active.timeline !== lastFrame.shot.timeline) return
  exporting = true
  sound.motion(active.machine, lastFrame.point, false, 0)
  try {
    if (exchange || clearing) {
      endClear()
      exchange = null
      const { shot, point } = lastFrame
      rig.render(shot, point, point, paint(shot.timeline, shot.index, point))
    }
    const cameras = view.exportViews(lastFrame.shot)
    await exportDrawing(rig, lastFrame, cameras, surfaceOnly ? 'surface' : cameras.mode, paint)
  } finally {
    last = null
    exporting = false
    request()
  }
}
function compose(text, form, amount) {
  return layout(text, anchor, size, form, amount, formatting)
}
function guide() {
  if (placing && !draw.disabled) return compose(readText().text)
}
function place(point) {
  if (point && draw.disabled) return
  // Inspecting a running pass only pauses it. As with typing, the first
  // actual change keeps the ink so far and prepares a new pass.
  if (point && placing && active.running) edit()
  if (point) {
    anchor = { x: point.x, z: point.z }
    if (point.size != null) size = point.size
  }
  setPlacement(!!point)
  request()
}
function setPlacement(open) {
  if (placing === open) return
  placing = open
  view.setPlacing(open)
  el('stage').classList.toggle('placing', open)
  el('type').setAttribute('aria-pressed', String(open))
  lineTools.inert = !open
  if (open) {
    syncLines()
    canvas.setAttribute('aria-labelledby', 'type')
    canvas.setAttribute('aria-describedby', 'placementHelp')
    if (styleMenu.inert) canvas.focus({ preventScroll: true })
  } else {
    styles.open(false)
    canvas.removeAttribute('aria-labelledby')
    canvas.removeAttribute('aria-describedby')
  }
}
function refresh() {
  if (active?.machine === 'plotter' && el('penChannels').hidden === pairedHead(active)) updateTools()
  const { text, missing } = readText()
  el('empty').disabled = !words.value
  draw.disabled = !text || !!missing.length || !active
  // Replacing text can briefly leave no drawable glyphs. Keep the editor
  // open and restore the applicable controls as soon as the text fits.
  if (placing) syncLines()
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
  el('type').disabled = !active
  if (!text && !placing) {
    formatting.lines = 0
    formatting.gap = defaultGap
    formatting.tracking = 0
  }
  request()
}
function beginPlacement() {
  if (!active || el('stage').inert) return
  // The portfolio can receive a click before its slide-end message.
  if (!viewerVisible) showViewer(true)
  if (draw.disabled) {
    // The current font may lack these letters. Keep the picker reachable
    // without constructing a guide for missing glyphs.
    words.blur()
    styles.open(true)
    setPlacement(true)
    request()
    styleMenu.querySelector('.picker:not([inert]) [aria-checked=true]').focus({ preventScroll: true })
    return
  }
  words.blur()
  if (active.running && !active.paused) play()
  place(compose(readText().text).origin)
}
el('type').onclick = () => placing ? place(null) : beginPlacement()

function syncSpacing(slider, value, description) {
  slider.value = value
  slider.style.setProperty('--fill', (value - slider.min) / (slider.max - slider.min) * 100 + '%')
  slider.setAttribute('aria-valuetext', description)
}
function syncLines(box = guide()) {
  if (!box) {
    lineTools.classList.add('style-only')
    lineTools.classList.remove('single-word')
    return
  }
  const { lines, maxLines, canTrack } = box
  const count = lines.length
  lineTools.classList.toggle('style-only', maxLines === 1 && !canTrack)
  lineTools.classList.toggle('single-word', maxLines === 1 && canTrack)
  el('lineCount').value = count + (count === 1 ? ' line' : ' lines')
  el('fewerLines').disabled = count === 1
  el('moreLines').disabled = count >= maxLines
  lineGap.disabled = count === 1
  letterGap.disabled = !canTrack
  syncSpacing(lineGap, formatting.gap, Math.round(formatting.gap / defaultGap * 100) + '%')
  syncSpacing(letterGap, formatting.tracking, formatting.tracking ? formatting.tracking / 1000 + ' em' : 'Normal')
}
function reflow({ step, gap = formatting.gap, tracking = formatting.tracking, style = formatting.style }) {
  if (!placing || draw.disabled) return
  const before = guide()
  if (step) formatting.lines = before.lines.length + step
  formatting.gap = gap
  formatting.tracking = tracking
  formatting.style = style
  const after = guide()
  place({
    x: before.origin.x + (before.width - after.width) / 2,
    z: before.origin.z + (before.height - after.height) / 2,
  })
  syncLines(after)
}
el('fewerLines').onclick = () => reflow({ step: -1 })
el('moreLines').onclick = () => reflow({ step: 1 })
lineGap.oninput = () => reflow({ gap: lineGap.valueAsNumber })
letterGap.oninput = () => reflow({ tracking: letterGap.valueAsNumber })
for (const slider of [lineGap, letterGap]) {
  const reset = () => {
    slider.value = slider.defaultValue
    slider.dispatchEvent(new Event('input', { bubbles: true }))
  }
  slider.ondblclick = reset
  slider.onkeydown = e => {
    if (e.key === '0' && !e.metaKey && !e.ctrlKey && !e.altKey) reset()
  }
}
document.addEventListener('keydown', e => {
  if (placing && e.key === 'Escape') placementKey(e)
})
// Use the slide and pauses in typing to prepare just the letters on the bed.
// Each slice warms the regular shape cache. Play never waits for a timer.
let gelTimer
function prepareLetters(shot, delay = 0) {
  clearTimeout(gelTimer)
  if (draw.disabled) return
  gelTimer = setTimeout(() => {
    const { text, missing } = readText()
    if (!text || missing.length) return
    const box = compose(text, shot.gelForm, gelValue(shot))
    // Keep the first letters cached even when a long line exceeds the cache.
    const glyphs = box.solidGlyphs()
    const frames = textFrames(glyphs, box.scale, shot.gelForm)
    const keys = glyphs.map(g => g.key)
    const queue = (frames ? keys : [...new Set(keys)]).slice(0, sweepCacheSize)
    let i = 0
    function slice() {
      const until = performance.now() + 5
      while (i < queue.length) {
        gelShape(queue[i], box.scale, shot, trace, frames?.[i])
        i++
        if (performance.now() >= until) break
      }
      if (i < queue.length) gelTimer = setTimeout(slice, 0)
    }
    slice()
  }, delay)
}
function start() {
  if (draw.disabled) return
  clearTimeout(gelTimer)
  place(null)
  const { text } = readText()
  const box = compose(text)
  if (active.start(box) === false) {
    refresh()
    el('hint').textContent = 'Not enough gel above this print. Move or shrink the text, or clear the bath.'
    return
  }
  keepPrintedGlyphs(box)
  last = null
  status.textContent = machines[active.machine].action + ' ' + text
  refresh()
}
function play() {
  if (draw.disabled) return
  if (placing) place(null)
  if (!active.running) return start()
  active.paused = !active.paused
  status.textContent = active.paused ? 'Paused' : 'Resumed'
  last = null
  refresh()
}
function clear() {
  if (!active) return
  if (clearing && !active.drawing) return
  const current = lastFrame?.shot.timeline === active.timeline
  endClear()
  active.clear()
  if (current && !reduced && !assembly) {
    clearing = surfaceChange(lastFrame, active.timeline, blankSheet)
    last = null
  }
  place(null)
  status.textContent = 'Cleared ' + machines[active.machine].surface
  refresh()
}
function edit() {
  if (active?.running) active.stop()
  refresh()
  scheduleTextFade()
  if (active?.machine === 'gel') prepareLetters(active, 75)
}

// Let the browser finish scrolling the caret into view before measuring.
function updateTextFade() {
  const left = words.scrollLeft
  const right = words.scrollWidth - words.clientWidth - left
  words.classList.toggle('fade-left', left > 1)
  words.classList.toggle('fade-right', right > 1)
}
function scheduleTextFade() {
  requestAnimationFrame(updateTextFade)
}
words.addEventListener('scroll', updateTextFade)
words.addEventListener('focus', scheduleTextFade)
words.addEventListener('blur', scheduleTextFade)
new ResizeObserver(updateTextFade).observe(words)
document.fonts.ready.then(updateTextFade)

draw.onclick = () => {
  words.blur()
  play()
}
el('clear').onclick = clear
words.oninput = edit
words.onkeydown = (e) => {
  if (e.isComposing) return
  if (e.altKey && e.key === 'ArrowDown') {
    e.preventDefault()
    beginPlacement()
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
  words.focus({ preventScroll: true })
}
words.addEventListener(
  'focus',
  () =>
    requestAnimationFrame(() => {
      if (document.activeElement === words && words.value === words.defaultValue) words.select()
    }),
  { once: true },
)
document.querySelector('.field').onclick = (e) => {
  if (e.target === e.currentTarget) words.focus({ preventScroll: true })
}

function fit(nextSize = 100) {
  if (active.running) edit()
  size = nextSize
  anchor = null
  request()
}
function placementKey(e) {
  if (!styleMenu.inert || el('colourOpen').getAttribute('aria-expanded') === 'true' ||
      e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
  const key = e.key
  if (!key.startsWith('Arrow') && !['Enter', 'Escape', 'Home', '0', '+', '=', '-'].includes(key)) return
  e.preventDefault()
  if (key === 'Enter' || key === 'Escape') {
    place(null)
    draw.focus({ preventScroll: true })
    return
  }
  const box = guide()
  if (!box) return
  if (key.startsWith('Arrow')) {
    const step = e.shiftKey ? 0.1 : 0.025
    const { x, z } = box.origin
    place({
      x: x + (key === 'ArrowRight' ? step : key === 'ArrowLeft' ? -step : 0),
      z: z + (key === 'ArrowDown' ? step : key === 'ArrowUp' ? -step : 0),
    })
  } else if (key === '0') fit()
  else if (key === 'Home') fit(size)
  else {
    const next = clamp(Math.round(size) + (key === '-' ? -1 : 1) * (e.shiftKey ? 10 : 1), 10, 100)
    const shift = (1 - next / size) / 2
    place({ x: box.origin.x + box.width * shift, z: box.origin.z + box.height * shift, size: next })
  }
  status.textContent = 'Text size ' + Math.round(size) + '%'
}
for (const event of ['pointerdown', 'focusin'])
  document.addEventListener(event, e => {
    // Editing the text, type, pen and ink all compose the same pass.
    if (placing && e.target !== canvas && !e.target.closest('#entry .field, #lineTools, #stylus, #inks, #specimen')) place(null)
  })

const pickers = []
function picker(button, menu, region = menu, onClose, secondary) {
  const triggers = secondary ? [button, secondary] : [button]
  let trigger = button
  function open(on, source = button) {
    if (secondary) {
      if (on) trigger = source
      const styles = trigger === secondary
      if (on) menu.dataset.pane = styles ? 'styles' : 'families'
      // Each panel keeps its own anchor while the other folds away.
      el('familyMenu').inert = !on || styles
      el('faceMenu').inert = !on || !styles
      if (styles) el('faceMenu').setAttribute('aria-label', el('styleChoices').getAttribute('aria-label'))
    }
    if (on) for (const other of pickers) if (other !== open) other(false)
    if (!on) onClose?.()
    for (const item of triggers) item.setAttribute('aria-expanded', String(on && item === trigger))
    menu.inert = !on && !button.hidden
    if (menu.id === 'pens') {
      menu.setAttribute('aria-hidden', String(!on))
      if (on && active.machine === 'gel') {
        // Keep the outgoing menu at its current height while it closes.
        // Lay out the new nozzle's slider before centering its row.
        syncNozzleSetting()
        const list = el('toolOptions')
        const selected = list.querySelector('[aria-pressed=true]')
        list.scrollTop = selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2
      }
    }
  }
  const expanded = () => trigger.getAttribute('aria-expanded') === 'true'
  function close() {
    open(false)
    trigger.focus({ preventScroll: true })
  }
  for (const item of triggers) item.onclick = () => open(item !== trigger || !expanded(), item)
  for (const event of ['pointerdown', 'focusin'])
    document.addEventListener(event, (e) => {
      if (!expanded() || triggers.some(item => item.contains(e.target)) || region.contains(e.target) || e.target.closest('#specimen')) return
      // Keep the font list available for comparison while dragging or
      // resetting an axis. A separate axis or drawing menu replaces it.
      if (menu === styleMenu && e.target.closest('#fontAxis, #axisChoice:disabled')) return
      open(false)
    })
  // Pointer activation doesn't always give the button keyboard focus.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && expanded()) {
      e.stopPropagation()
      close()
    }
  })
  menu.onkeydown = (e) => {
    if (e.defaultPrevented || button.hidden || e.target.matches('input') || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const source = e.currentTarget === menu ? trigger : e.currentTarget
    if (!expanded() || trigger !== source) open(true, source)
    const items = [...menu.querySelectorAll('button, input, a')].filter(item => !item.disabled && !item.closest('[inert]') && item.getClientRects().length)
    const i = items.indexOf(document.activeElement)
    const selected = items.find(item => item.matches('[aria-checked=true],[aria-pressed=true]')) ?? items[0]
    const next = items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]
    const item = e.key === 'Home' ? items[0] : e.key === 'End' ? items.at(-1) : i === -1 ? selected : next
    item?.focus({ preventScroll: true })
    item?.scrollIntoView({ block: 'nearest' })
  }
  for (const item of triggers) item.onkeydown = menu.onkeydown
  pickers.push(open)
  return { open, close }
}
const models = picker(el('machineOpen'), el('machineMenu'))
const tools = picker(el('pen'), el('pens'))
const styles = picker(typeStyle, styleMenu, styleMenu, null, el('faceStyle'))
// Scroll the font list on short displays without zooming the machine.
styleMenu.addEventListener('wheel', e => e.stopPropagation(), { passive: true })
let menuLeft
function fitMenu() {
  if (styleMenu.inert) return
  // A sample can add or remove the spacing controls. Keep the open list
  // in its original screen position as the strip changes width above it.
  const trigger = styleMenu.dataset.pane === 'styles' ? el('faceStyle') : typeStyle
  const panel = el(trigger.getAttribute('aria-controls'))
  const left = lineTools.getBoundingClientRect().left + typeStyle.offsetParent.offsetLeft
  const center = left + trigger.offsetLeft + trigger.offsetWidth / 2
  menuLeft ??= clamp(center - panel.offsetWidth / 2, 15, innerWidth - panel.offsetWidth - 15)
  panel.style.left = (menuLeft - left) + 'px'
  const origin = center - menuLeft
  panel.style.setProperty('--origin', clamp(origin, 24, panel.offsetWidth - 24) + 'px')
  const top = panel.getBoundingClientRect().top
  const bottom = Math.min(...[el('entry'), el('dock')].map(node => node.getBoundingClientRect().top)
    .filter(y => y > top + 80), innerHeight)
  const space = bottom - top
  // On narrow displays leave enough room below the list for a live proof.
  const reserve = innerWidth < 600 ? Math.min(180, space * .32) : 10
  panel.style.setProperty('--menu-room', Math.max(88, space - reserve) + 'px')
}
new MutationObserver(() => {
  menuLeft = null
  if (!styleMenu.inert) {
    fitMenu()
    if (!styleMenu.contains(document.activeElement)) styleMenu.querySelector('.picker:not([inert]) > *').scrollTop = 0
  }
}).observe(styleMenu, { attributes: true, attributeFilter: ['inert', 'data-pane'] })
// Fitting can resize the observed list itself as the keyboard retracts.
const styleSize = new ResizeObserver(() => {
  if (!styleMenu.inert) requestAnimationFrame(fitMenu)
})
styleSize.observe(el('familyMenu'))
styleSize.observe(el('faceMenu'))
styleSize.observe(lineTools)
window.addEventListener('resize', () => {
  menuLeft = null
  if (!styleMenu.inert) requestAnimationFrame(fitMenu)
})
const { loadFont, selectFont, prepareFontSample } = fontDrop({ changeFamily, words, readText, guide, request })
const fonts = fontPicker(selectFont, (id, style) => {
  if (style === formatting.style) return
  typeStyle.value = style
  if (placing && !draw.disabled) reflow({ style })
  else formatting.style = style
  fonts.update(id, familyName(), style)
})
function changeFamily(id, install) {
  const before = guide()
  if (install) install()
  else selectFamily(id)
  prepareFontSample(id)
  const name = id === 'variable' ? 'Offgrid' : familyName()
  fonts.update(id, name, formatting.style)
  // A dropped SVG can replace the current face while its style list is open.
  if (!styleMenu.inert && styleMenu.dataset.pane === 'styles' && el('faceStyle').hidden) styles.open(true)
  edit()
  if (!active || draw.disabled) return
  if (before) {
    const after = guide()
    place({
      x: before.origin.x + (before.width - after.width) / 2,
      z: before.origin.z + (before.height - after.height) / 2,
    })
  } else if (!placing) beginPlacement()
  if (placing && styleMenu.inert && document.activeElement !== words) typeStyle.focus({ preventScroll: true })
  status.textContent = name + ' selected.'
}
for (const trigger of [typeStyle, el('faceStyle')]) {
  trigger.addEventListener('click', e => {
    if (e.detail || styleMenu.inert) return
    const items = [...styleMenu.querySelectorAll('button')].filter(row => !row.closest('[inert]') && row.getClientRects().length)
    const selected = items.find(row => row.getAttribute('aria-checked') === 'true') ?? items[0]
    selected?.focus({ preventScroll: true })
  })
}
styleMenu.addEventListener('keydown', e => {
  if (e.key === 'Tab') styles.close()
})
const inks = inkControls(async (key, color) => {
  if (active[key] !== color) {
    active.change({ [key]: color })
    updateTools()
  }
  if (el('colourOpen').hidden || active.tool === doublePen || pairedHead(active)) return
  // The mixer hides at the end of its fold. Presets and reduced motion
  // have no pending transition, so the rail can close immediately.
  const mixer = el('inkEditor')
  const exit = mixer.getAnimations().find(a => a.transitionProperty === 'visibility')
  if (exit) {
    try { await exit.finished } catch { return } // Reopened or dismissed elsewhere.
    if (!mixer.inert || el('palette').inert || el('colourOpen').hidden) return
  }
  colours.close()
})
const colours = picker(el('colourOpen'), el('palette'), el('inks'), inks.close)
mobileDock(() => view?.resize(), colours, showViewer)
const icon = (id) => '<svg viewBox="0 0 32 28" aria-hidden="true">' + machineArt[id] + '</svg>'
function toolIcon(machine, key) {
  return machine === 'gel'
    ? '<svg class="nozzle" viewBox="0 0 24 24" aria-hidden="true">' + nozzleArt[key] + '</svg>'
    : '<svg viewBox="0 0 24 32" aria-hidden="true"><g stroke="none">' + toolArt[key] + '</g></svg>'
}
for (const [id, model] of Object.entries(machines)) {
  if (id === 'sewing' || id === 'drill') continue
  const row = document.createElement('button')
  row.dataset.model = id
  row.setAttribute('role', 'menuitemradio')
  row.setAttribute('aria-description', model.description)
  row.innerHTML = icon(id) + model.label
  row.onclick = () => {
    models.close()
    switchMachine(id)
  }
  el('machineOptions').append(row)
}
// Draw the nearest icon first as the menu opens upwards.
const machineRows = [...el('machineOptions').children].reverse()
machineRows.forEach((row, i) => {
  row.querySelectorAll('path,circle,rect').forEach((path, j) => {
    path.setAttribute('pathLength', '1')
    path.style.setProperty('--trace-wait', (i * 34 + j * 13) + 'ms')
  })
})
// Number the cartridges, since their left/right order changes as they turn.
const channels = el('penChannels')
let second = false
for (const [index, button] of [...channels.children].entries()) {
  button.onclick = () => {
    if (second === !!index) return
    second = !!index
    updateTools()
  }
}
channels.onkeydown = e => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
  e.preventDefault()
  const button = channels.children[Number(e.key === 'ArrowRight')]
  button.focus({ preventScroll: true })
  button.click()
}
function pairedIcon(first, second) {
  const point = (tool, x) => {
    const tip = tool === 'Pencil' ? '<path d="M-1.6 27h3.2L.6 30v1.5H-.6V30Z"/>'
      : tool === 'Fineliner' ? '<path d="M-.7 27H.7v4.5H-.7Z"/>'
      : tool === 'Broad nib' ? '<path d="M-2 27h4v2l-4 2Z"/>'
      : tool === 'Jumbo' ? '<rect x="-2.8" y="27" width="5.6" height="4" rx=".7"/>'
      : '<rect x="-1.7" y="27" width="3.4" height="4" rx=".7"/>'
    return '<g transform="translate(' + x + ' 0)" fill="#2b2d32"><rect x="-2.3" y="22" width="4.6" height="5" fill="#85898f"/>' + tip + '</g>'
  }
  return `<svg class="doubleNib" viewBox="0 0 24 32" aria-hidden="true"><g stroke="none">
    <path fill="var(--first-ink)" d="M6 6V2q0-2 2-2h3.6v6Z"/>
    <path fill="var(--paint2)" d="M12.4 0H16q2 0 2 2v4h-5.6Z"/>
    <path fill="#b5b6b9" d="M5 7h14v10l-4 3H9l-4-3Z"/>
    <path fill="#2b2d32" d="M5 5h14v2H5Zm4 13h6v3H9Z"/>
    <rect fill="#2b2d32" x="4" y="20" width="16" height="2.5" rx=".8"/>
    ${point(first, 7)}${point(second, 17)}
  </g></svg>`
}
function updateToolIcon(machine, key, other) {
  const options = [...el('toolOptions').children]
  const before = options.findIndex(item => item.getAttribute('aria-pressed') === 'true')
  const after = options.findIndex(item => item.value === (other && second ? other : key))
  options.forEach((item, i) => item.setAttribute('aria-pressed', String(i === after)))

  const slot = el('tool')
  const iconKey = [machine, key, other].join('/')
  if (before >= 0 && slot.dataset.icon === iconKey) return
  slot.dataset.icon = iconKey
  const previous = slot.firstElementChild
  slot.innerHTML = other ? pairedIcon(key, other) : toolIcon(machine, key)
  // A fresh rack belongs to the horizontal machine switch. Within a rack,
  // slide vertically in list order, leaving the button and chevron alone.
  if (before < 0 || reduced || !slot.animate || (machine === 'plotter' && active?.running)) return
  const distance = after > before ? 32 : -32
  const timing = { duration: 340, easing: getComputedStyle(slot).getPropertyValue('--wake').trim() }
  const away = y => ({ translate: '0 ' + y + 'px', scale: .6, opacity: 0 })
  const centre = { translate: '0 0', scale: 1, opacity: 1 }
  slot.firstElementChild.animate([away(distance), centre], timing)
  slot.append(previous)
  previous.animate([centre, away(-distance)], { ...timing, fill: 'forwards' }).onfinish = () => previous.remove()
}

function updateTools(surface = active) {
  const { machine, tool, tool2, color, color2 } = surface
  const rotary = pairedHead(surface)
  if (!rotary) second = false
  channels.hidden = !rotary
  channels.children[0].setAttribute('aria-pressed', String(!second))
  channels.children[1].setAttribute('aria-pressed', String(second))
  if (rotary) {
    channels.children[0].setAttribute('aria-label', 'Pen 1, ' + (tool === doublePen ? 'Fineliner' : tool))
    channels.children[1].setAttribute('aria-label', 'Pen 2, ' + tool2)
  }
  const options = el('toolOptions')
  const double = [...options.children].find(item => item.value === doublePen)
  if (double) double.hidden = rotary
  const paired = rotary || tool === doublePen
  const switching = el('pairInk').hidden === paired
  el('leftInk').textContent = rotary ? 'Pen 1' : 'Left'
  el('rightInk').textContent = rotary ? 'Pen 2' : 'Right'
  if (machine !== 'drill') inks.update(surface, paired)
  if (rotary) el('colourOpen').setAttribute('aria-label', 'Pen 1 and Pen 2 ink colours')
  if (switching && !reduced && active === surface && !surface.running) {
    const palette = el('palette')
    const items = paired ? el('pairInk').children : palette.querySelectorAll(':scope > button')
    for (const [i, item] of [...items].entries()) {
      item.animate?.([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }],
        { duration: 240, delay: i * 15, easing: 'ease-out', fill: 'backwards' })
    }
  }
  el('stylus').style.setProperty('--first-ink', color)
  el('stylus').style.setProperty('--paint2', color2)
  el('stylus').style.setProperty('--paint', color)
  options.style.setProperty('--paint', second ? color2 : color)
  const key = machine === 'gel' ? surface.gelForm : rotary && tool === doublePen ? 'Fineliner' : tool
  updateToolIcon(machine, key, rotary ? tool2 : null)
  el('pen-name').textContent = rotary ? 'Pen 1 ' + key + ', Pen 2 ' + tool2 : machine === 'gel' ? gelProfiles[key].name : tool
  request()
}

// Keep the controls themselves in place. Like the homepage switch, only
// their contents travel with the outgoing and incoming machines.
function changeDock(next, direction) {
  const dock = el('dock')
  const slots = [el('machineIcon'), el('machineName'), el('tool')]
  const previous = slots.map(slot => slot.firstElementChild)
  const oldTool = el('tool').firstElementChild
  oldTool.style.setProperty('--first-ink', active.color)
  oldTool.style.setProperty('--paint', active.color)
  oldTool.style.setProperty('--paint2', active.color2)
  dock.classList.add('switching')
  dock.parentElement.style.setProperty('--direction', direction)
  showControls(next)
  slots.forEach((slot, i) => {
    const old = previous[i]
    old.setAttribute('aria-hidden', 'true')
    old.classList.add('outgoing')
    slot.firstElementChild.classList.add('incoming')
    slot.append(old)
  })
}
async function switchMachine(id) {
  if (!rig || active?.machine === id) return
  if (assembly) {
    if (el('stage').inert) return
    await assembly.finish()
  }
  const next = surfaces.get(id) ?? work(id, active?.color ?? palette.Cyan ?? palette.Blue, palette.Red)
  if (active && !reduced && el('stage').animate) return transitionMachine(next)
  showControls(next)
  choose(next)
}
// The homepage keeps the same frame mounted. Ignore resize and scroll
// messages that repeat its current state and never replace the drawing.
function showViewer(visible) {
  if (visible === viewerVisible) return
  viewerVisible = visible
  last = null
  if (!active) return
  request()
  if (assembly) {
    assembly.setVisible(visible)
    return
  }
  if (!exporting && !placing) transitionMachine()
}

// A machine selection runs both halves. The homepage invokes one half at
// a time, after its panel arrives or as it starts returning to the terminal.
async function transitionMachine(next) {
  const stage = el('stage')
  if (reduced || !stage.animate) return
  const dock = el('dock')
  el('machineOpen').disabled = true
  stage.inert = true
  let incoming, prepare, finished
  try {
    if (next || !viewerVisible) {
      assembly = machineExit(!next)
      finished = assembly.play(stage)
      request()
    }
    if (next) {
      dock.inert = true
      const order = Object.keys(machines)
      const direction = order.indexOf(next.machine) > order.indexOf(active.machine) ? 1 : -1
      changeDock(next, direction)
      if (next.machine === 'gel') {
        if (!surfaces.has('gel')) prepareLetters({ gelForm: defaultGelForm })
        prepare = requestAnimationFrame(() => { incoming = rig.prepareGel(bed) })
      }
    }
    if (finished) {
      await finished
      // Don't leave the last outgoing pixels on screen during the rebuild.
      stage.style.visibility = 'hidden'
    }
    if (next) {
      cancelAnimationFrame(prepare)
      const action = draw.getAttribute('aria-label')
      choose(next, incoming)
      dock.inert = false
      draw.classList.toggle('changed', action !== draw.getAttribute('aria-label'))
    }
    if (viewerVisible === false) return
    // Draw the offscreen starting pose before revealing the incoming machine.
    assembly = machineEntrance()
    request()
    await new Promise(requestAnimationFrame)
    if (viewerVisible === false) return
    stage.style.visibility = ''
    stage.inert = false
    el('machineOpen').disabled = false
    await assembly.play(stage)
  } finally {
    assembly = null
    sound.assembly()
    last = null
    stage.style.visibility = viewerVisible === false ? 'hidden' : ''
    if (next) {
      cancelAnimationFrame(prepare)
      dock.inert = false
      dock.querySelectorAll('.outgoing').forEach(node => node.remove())
      dock.querySelectorAll('.incoming').forEach(node => node.classList.remove('incoming'))
      dock.classList.remove('switching')
      dock.parentElement.style.removeProperty('--direction')
      draw.classList.remove('changed')
    }
    stage.inert = false
    el('machineOpen').disabled = false
    request()
  }
}
function choose(next, incoming) {
  const id = next.machine
  clearTimeout(gelTimer)
  const fresh = !surfaces.has(id)
  if (fresh) surfaces.set(id, next)
  active = next
  syncPanel()
  const model = machines[id]
  last = null
  place(null)
  view.use(rig.setBed(bed, rig.hardware ? 'high' : 'draft', id, incoming))
  el('stage').setAttribute('aria-label', model.label)
  canvas.setAttribute(
    'aria-label',
    '3D ' +
      model.label +
      '. Tap or press Enter to cycle through 3D, flat, tool-follow and tool-mounted views. Drag in flat view to follow the tool. Drag in other views to turn. Pinch or scroll to zoom, double click to reset.',
  )
  status.textContent = model.label
  refresh()
  if (fresh && !draw.disabled) start()
}
function showControls(next) {
  const id = next.machine
  const model = machines[id]
  el('machineIcon').innerHTML = icon(id)
  el('machineName').innerHTML = '<span>' + model.label + '</span>'
  el('machineOpen').setAttribute('aria-label', 'Change machine, currently ' + model.label)
  for (const row of el('machineOptions').children)
    row.setAttribute('aria-checked', String(row.dataset.model === id))
  el('palette').setAttribute('aria-label', model.color + ' colour')
  el('inks').inert = id === 'drill'
  colours.open(false)
  el('clear').setAttribute('aria-label', 'Clear ' + model.surface)
  const gel = id === 'gel'
  const prompt = gel ? 'Choose a nozzle' : 'Choose ' + model.noun.toLowerCase()
  el('stylus').classList.toggle('nozzles', gel)
  el('pen').setAttribute('aria-description', prompt)
  el('pens').setAttribute('aria-label', prompt)
  const options = el('toolOptions')
  options.replaceChildren()
  const choices = gel ? forms : model.tools
  choices.forEach((tool, i) => {
    const row = document.createElement('button')
    row.value = tool
    if (gel) row.setAttribute('aria-description', gelProfiles[tool].label)
    const label = gel ? gelProfiles[tool].name : toolLabel(tool)
    row.innerHTML = '<span class="tool">' + toolIcon(id, tool) + '</span>' + label
    row.onclick = () => {
      if (gel) nozzle.select(i)
      else {
        const field = second ? 'tool2' : 'tool'
        if (active[field] !== tool) {
          active.change({ [field]: tool })
          updateTools()
        }
        if (pairedHead(active)) return
      }
      tools.close()
    }
    options.append(row)
  })
  updateTools(next)
}
const forms = Object.keys(gelProfiles)
const nozzle = dial(el('gelForm'), sound, index => {
  active.gelForm = forms[index]
  syncGelForm()
  updateTools()
  reshape(el('gelForm'))
})
const slider = el('nozzleAmount')
slider.oninput = () => amount.select(slider.valueAsNumber)
const amount = dial(el('gelThickness'), sound, value => {
  const { setting } = gelProfiles[active.gelForm]
  if (!setting) return
  active[setting.key] = value
  syncGelForm()
  syncNozzleSetting()
  reshape(el('gelThickness'))
})
const depth = dial(el('cutDepth'), sound, value => {
  active.setDepth(value)
  request()
})
const speed = dial(el('speed'), sound, value => {
  active.speed = value
  request()
})
function syncPanel() {
  speed({ values: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4], name: 'Speed', value: 1, unit: '×' }, active.speed)
  if (active.machine === 'drill') {
    depth({
      min: 0.3, max: 2.5, step: 0.1, value: 1.6, name: 'Cut depth',
      text: n => n.toFixed(1) + ' mm',
    }, active.cutDepth)
  }
  if (active.machine !== 'gel') {
    el('nozzleSetting').hidden = true
    return setGelForm(null)
  }
  nozzle({
    min: 0, max: forms.length - 1, value: forms.indexOf(defaultGelForm), name: 'Gel nozzle',
    text: index => gelProfiles[forms[index]].name,
  }, forms.indexOf(active.gelForm))
  syncDrain()
  syncGelForm()
  syncNozzleSetting()
}
function syncGelForm() {
  const { gelForm } = active
  const { name, label, setting } = gelProfiles[gelForm]
  el('gelForm').dataset.readout = name
  el('gelForm').setAttribute('aria-description', label)
  const value = gelValue(active)
  if (setting) {
    amount(setting, value)
    el('gelThickness').setAttribute('aria-description', setting.label)
  }
  setGelForm(gelForm, value)
}
function syncNozzleSetting() {
  const { setting } = gelProfiles[active.gelForm]
  const panel = el('nozzleSetting')
  panel.hidden = !setting
  if (!setting) return
  const value = gelValue(active)
  const { min, max, step, unit } = setting
  Object.assign(slider, { min, max, step, value })
  slider.setAttribute('aria-valuetext', value + unit)
  slider.style.setProperty('--fill', (value - min) / (max - min) * 100 + '%')
  panel.querySelector('label').textContent = setting.name
  panel.querySelector('output').value = value + unit
}
function reshape(control) {
  const when = active.reshape(() => compose(readText().text))
  if (when) control.dataset.readout += ' · ' + when
  if (!active.running || when === 'next print') prepareLetters(active, 75)
  refresh()
}
function syncDrain() {
  const action = active.drained ? 'Refill gel' : 'Drain gel'
  el('drainGel').setAttribute('aria-label', action)
  el('drainGel').dataset.readout = active.drained ? 'Gel drained' : 'Gel filled'
}
el('drainGel').onclick = () => {
  if (active.machine !== 'gel') return
  sound.detents(1)
  active.drained = !active.drained
  syncDrain()
  notify(el('drainGel'))
  request()
}

async function init() {
  el('machineOpen').disabled = el('pen').disabled = el('colourOpen').disabled = true
  el('palette').inert = true
  refresh()
  if (experimental) {
    try {
      const { experiment } = await import('../local-fonts/experiment.js?v=3')
      await experiment({ loadFont })
      refresh()
    } catch (error) {
      console.warn('Local font tools failed to load.', error)
    }
  }
  try {
    rig = await makeRig(el('machine'), paper, request, !useClassic, plotterModels)
    paint = paperRenderer(paper, coarse ? 1400 : 2100, inkSpace())
    canvas = rig.canvas
    view = controls(
      canvas,
      request,
      { place, fit, placementKey, play, clear, tools: () => tools.open(true) },
      reduced,
    )
    if (rig.enableLighting && new URLSearchParams(location.search).get('lighting') === 'cycles') {
      const group = document.createElement('div')
      group.id = 'lighting'
      group.setAttribute('role', 'group')
      group.setAttribute('aria-label', 'Machine lighting')
      for (const label of ['Original', 'Blender']) {
        const button = document.createElement('button')
        button.textContent = label
        button.setAttribute('aria-pressed', String(label === 'Blender'))
        button.onclick = () => {
          for (const choice of group.children) choice.setAttribute('aria-pressed', String(choice === button))
          rig.enableLighting(label === 'Blender')
        }
        group.append(button)
      }
      el('entry').append(group)
    }
    // Keep the print at the last visible point while the browser restores
    // the renderer. Resume through the existing controls and timeline.
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault()
      contextLost = true
      last = null
      sound.assembly()
      sound.clear()
      sound.tank()
      if (lastFrame) sound.motion(active.machine, lastFrame.point, false, 0)
    })
    canvas.addEventListener('webglcontextrestored', () => {
      contextLost = false
      request()
    })
    switchMachine('plotter')
    el('machineOpen').disabled = el('pen').disabled = el('colourOpen').disabled = false
    colours.open(false)
    // A cached homepage can finish its slide before the model is ready.
    if (viewerVisible) transitionMachine()
  } catch (error) {
    console.error(error)
    el('hint').textContent = 'Could not load the machines. Reload to try again.'
  }
}
init()
