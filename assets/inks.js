import { p3Ink, inkHex } from '../animation/ink-color.js'

export const classic = {
  Black: '#171920',
  Blue: '#005fff',
  Red: '#f93732',
  Orange: '#ff8000',
  Green: '#00896a',
  Violet: '#9e55f6',
}

export const vivid = {
  Red: p3Ink(1, .3098, .3098),
  Cyan: p3Ink(0, .6706, .9412),
  Mint: p3Ink(.4235, .9059, .6431),
  Yellow: p3Ink(1, .9, 0),
  Grey: '#b8b8b8',
  Black: '#000000',
}

// One switch restores both the swatches and starting inks.
const defaultPalette = 'classic'
const choice = new URLSearchParams(globalThis.location?.search).get('palette')
export const useClassic = (choice === 'vivid' || choice === 'classic' ? choice : defaultPalette) === 'classic'
const supported = globalThis.CSS?.supports('color', vivid.Red) ?? true
export const palette = useClassic ? classic : supported ? vivid :
  Object.fromEntries(Object.entries(vivid).map(([name, value]) => [name, inkHex(value)]))

export function parseHex(text) {
  const match = /^#?([a-f0-9]{3}|[a-f0-9]{6})$/i.exec(text.trim())
  if (!match) return null
  const digits = match[1].toLowerCase()
  return '#' + (digits.length === 3 ? digits.replace(/./g, '$&$&') : digits)
}

// The field overlays white from the left and black from below. Keep hue
// through grey and black so dragging back into colour doesn't jump to red.
export function fromHex(hex, previousHue = 0) {
  const [r, g, b] = hex.slice(1).match(/../g).map(pair => parseInt(pair, 16))
  const max = Math.max(r, g, b)
  const span = max - Math.min(r, g, b)
  if (!span) return { h: previousHue, s: 0, v: max / 255 }
  const sector = max === r ? (g - b) / span : max === g ? 2 + (b - r) / span : 4 + (r - g) / span
  return { h: (sector * 60 + 360) % 360, s: span / max, v: max / 255 }
}

export function toHex({ h, s, v }) {
  function channel(offset) {
    const k = (h / 60 + offset) % 6
    const amount = v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))
    return Math.round(255 * amount).toString(16).padStart(2, '0')
  }
  return '#' + channel(5) + channel(3) + channel(1)
}

function darkInk(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(pair => parseInt(pair, 16))
  return .299 * r + .587 * g + .114 * b < 140
}

export function inkControls(commit) {
  const get = id => document.getElementById(id)
  const panel = get('inkEditor'), field = get('inkField'), hue = get('inkHue')
  const hex = get('inkHex'), apply = get('inkApply'), presets = get('inkPresets')
  const custom = get('customInk'), left = get('leftInk'), right = get('rightInk')
  const lastCustom = new Map()
  const names = new Map()
  let trigger, hsv, draft

  const swatch = custom.querySelector('.swatch')
  for (const [name, color] of Object.entries(palette)) {
    names.set(color, name)
    const item = document.createElement('button')
    item.value = color
    item.setAttribute('aria-label', name)
    item.style.setProperty('--colour', color)
    item.onclick = () => commit('color', color)
    item.append(swatch.cloneNode(true))
    custom.before(item)
    const quick = item.cloneNode(true)
    quick.onclick = () => accept(color)
    presets.append(quick)
  }

  function preview(value) {
    draft = value
    panel.style.setProperty('--sample', value)
    panel.style.setProperty('--hue', hsv.h)
    field.style.setProperty('--x', hsv.s * 100 + '%')
    field.style.setProperty('--y', (1 - hsv.v) * 100 + '%')
    hue.value = hsv.h
    apply.disabled = false
    hex.removeAttribute('aria-invalid')
    if (document.activeElement !== hex) hex.value = inkHex(value).toUpperCase()
    for (const item of presets.children) item.setAttribute('aria-pressed', String(item.value === value))
  }
  function close() {
    if (!trigger) return
    trigger.setAttribute('aria-expanded', 'false')
    trigger = null
    panel.inert = true
  }
  function toggle(button) {
    const alreadyOpen = button === trigger
    close()
    if (alreadyOpen) return
    trigger = button
    trigger.setAttribute('aria-expanded', 'true')
    panel.setAttribute('aria-label', button === custom ? 'Custom colour' : button.textContent + ' ink')
    presets.hidden = button === custom
    hsv = fromHex(inkHex(button.value))
    preview(button.value)
    panel.inert = false
    if (button.matches(':focus-visible')) field.focus({ preventScroll: true })
  }
  // Changing a running print records a permanent ink change. Only commit
  // the final choice, never the intermediate colours crossed while dragging.
  function accept(value) {
    if (!trigger || !value) return
    const button = trigger
    close()
    button.focus({ preventScroll: true })
    commit(button === right ? 'color2' : 'color', value)
  }
  for (const button of [custom, left, right]) button.onclick = () => toggle(button)
  for (const event of ['pointerdown', 'focusin']) {
    document.addEventListener(event, e => {
      if (trigger && !panel.contains(e.target) && !trigger.contains(e.target)) close()
    })
  }
  document.addEventListener('keydown', e => {
    if (!trigger || e.key !== 'Escape') return
    e.stopPropagation()
    const button = trigger
    close()
    button.focus({ preventScroll: true })
  }, true)
  panel.onkeydown = e => {
    if (e.key === 'Enter' && !e.target.closest('button') && !e.isComposing) {
      e.preventDefault()
      accept(draft)
    }
  }
  apply.onclick = () => accept(draft)
  hex.onfocus = () => hex.select()
  hex.oninput = () => {
    draft = parseHex(hex.value)
    if (!draft) {
      apply.disabled = true
      hex.setAttribute('aria-invalid', 'true')
      return
    }
    hsv = fromHex(draft, hsv.h)
    preview(draft)
  }
  hex.onblur = () => { if (draft) hex.value = inkHex(draft).toUpperCase() }
  hue.oninput = () => {
    hsv.h = hue.valueAsNumber
    preview(toHex(hsv))
  }
  const clamp = n => Math.min(1, Math.max(0, n))
  function point(e) {
    const rect = field.getBoundingClientRect()
    hsv.s = clamp((e.clientX - rect.left) / rect.width)
    hsv.v = clamp((rect.bottom - e.clientY) / rect.height)
    preview(toHex(hsv))
  }
  field.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return
    field.setPointerCapture(e.pointerId)
    point(e)
  }
  field.onpointermove = e => {
    if (e.isPrimary && field.hasPointerCapture(e.pointerId)) point(e)
  }
  field.onkeydown = e => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const step = e.shiftKey ? .1 : .01
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      hsv.s = clamp(hsv.s + (e.key === 'ArrowLeft' ? -step : step))
    else hsv.v = clamp(hsv.v + (e.key === 'ArrowDown' ? -step : step))
    preview(toHex(hsv))
  }

  function update(surface, paired) {
    const { color, color2 } = surface
    const machine = surface.machine
    const swatch = get('colourOpen')
    swatch.style.setProperty('--ink-one', color)
    swatch.style.setProperty('--ink-two', color2)
    swatch.classList.toggle('paired', paired)
    swatch.setAttribute('aria-label', paired ? 'Left and right ink colours' :
      get('palette').getAttribute('aria-label') + ', ' + (names.get(color) || color))
    get('pairInk').hidden = !paired
    for (const button of [left, right]) {
      button.value = button === left ? color : color2
      button.style.setProperty('--colour', button.value)
      button.setAttribute('aria-label', button.textContent + ' ink, ' + (names.get(button.value) || button.value))
    }
    if (!names.has(color)) lastCustom.set(machine, color)
    const saved = lastCustom.get(machine)
    custom.value = saved || color
    custom.style.setProperty('--sample', saved || '')
    custom.classList.toggle('dark', !!saved && darkInk(saved))
    custom.setAttribute('aria-label', saved ? 'Custom colour, ' + saved : 'Custom colour')
    for (const item of get('palette').querySelectorAll(':scope > button')) {
      item.hidden = paired
      const selected = item === custom ? !names.has(color) : item.value === color
      item.setAttribute('aria-pressed', String(selected))
    }
  }
  return { update, close }
}
