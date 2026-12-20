import { clamp } from '../animation/sequence.js?v=15'

let shown, timer
export function notify(element) {
  shown?.classList.remove('show')
  shown = element
  element.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => element.classList.remove('show'), 950)
}

// A knob can have either a fixed set of stops or a linear range.
// Keep integer stop indices throughout the gesture, even for 0.1 mm cuts.
export function dial(element, sound, apply) {
  let index, stops, home, label, format, pixels, drag
  function sync(options, current) {
    const { min, max, step = 1, values, name, unit = '', value, text } = options
    stops = values ?? Array.from({ length: Math.round((max - min) / step) + 1 },
      (_, i) => Number((min + step * i).toFixed(2)))
    home = stops.indexOf(value)
    label = name
    format = text ?? (n => n + unit)
    pixels = stops.length <= 9 ? 18 : stops.length <= 24 ? 10 : 7
    element.setAttribute('aria-label', name)
    element.setAttribute('aria-valuemin', stops[0])
    element.setAttribute('aria-valuemax', stops.at(-1))
    read(stops.indexOf(current))
  }
  function read(next) {
    index = next
    const text = format(stops[index])
    element.setAttribute('aria-valuenow', stops[index])
    element.setAttribute('aria-valuetext', text)
    element.dataset.readout = label + ' ' + text
  }
  function turn(target, wrap = false) {
    const next = wrap ? (target + stops.length) % stops.length : clamp(target, 0, stops.length - 1)
    if (next !== index) {
      sound.detents(wrap ? 1 : Math.abs(next - index))
      read(next)
      apply(stops[next])
    }
    notify(element)
  }
  element.onkeydown = e => {
    const keys = {
      ArrowRight: index + 1, ArrowUp: index + 1, ArrowLeft: index - 1, ArrowDown: index - 1,
      Home: 0, End: stops.length - 1, Enter: home, ' ': home,
    }
    if (Object.hasOwn(keys, e.key)) {
      e.preventDefault()
      turn(keys[e.key])
    }
  }
  let previous = 0, scroll = 0
  element.onwheel = e => {
    if (e.ctrlKey) return
    e.preventDefault()
    if (e.timeStamp - previous > 180) scroll = 0
    previous = e.timeStamp
    scroll += (e.deltaX - e.deltaY) * (e.deltaMode ? 30 : 1)
    if (Math.abs(scroll) >= 22) {
      turn(index + Math.sign(scroll))
      scroll = 0
    }
  }
  element.onpointerdown = e => {
    if (e.button || !e.isPrimary) return
    element.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, index }
    shown?.classList.remove('show')
    element.classList.add('turning')
  }
  element.onpointermove = e => {
    if (e.pointerId !== drag?.id) return
    const dx = e.clientX - drag.x, dy = drag.y - e.clientY
    if (!drag.moved && Math.hypot(dx, dy) < 6) return
    drag.moved = true
    const next = clamp(drag.index + Math.round((dx + dy) / pixels), 0, stops.length - 1)
    if (index !== next) turn(next)
  }
  element.onpointerup = e => {
    if (e.pointerId === drag?.id && !drag.moved) turn(index + (e.shiftKey ? -1 : 1), true)
  }
  element.onlostpointercapture = () => {
    element.classList.remove('turning')
    drag = null
  }
  // Picking an exact stop in the menu makes one click, like tapping the dial.
  sync.select = value => {
    const next = stops.indexOf(value)
    if (next >= 0 && next !== index) turn(next, true)
  }
  return sync
}
