// Three sheets, all set on the same A4 plotter so the registration of a
// second pass stays exact when changing the video frame.
import { ratios } from './sequence.js'

const black = '#171920',
  blue = '#005fff',
  red = '#f93732',
  violet = '#9e55f6',
  orange = '#ff8000',
  green = '#00896a'
const title = 'Draft\nSingle\nLine'
const sample = '173€84→ı°“•⇪↗⦿◦£↑'
const change = (at, tool, color) => ({ at, tool, color })
const pose = (yaw, tilt, zoom, camera = 'Studio') => ({ camera, yaw, tilt, zoom })
const key = (at, view, ease = 'smooth') => ({ at, ...view, ease })

export function specimen(ratio = '16:9') {
  const [a, b] = ratios[ratio]
  const aspect = a / b
  const portrait = aspect < 0.94
  // zoom is relative to the printable height for paper-framed views.
  const frame = (width, height) =>
    Math.max(25, Math.round((140 / Math.max(height, width / aspect)) * 100) / 100)
  const top = (w, h) => pose(0, 90, frame(w, h), 'Overhead')
  const angled = (yaw, tilt, w, h) => pose(yaw, tilt, frame(w, h))
  const track = (yaw, tilt, zoom) => pose(yaw, tilt, zoom, 'Follow pen')
  const macro = (yaw, tilt, zoom) => pose(yaw, tilt, zoom, 'Pen mount')
  const upright = top(2.04, 1.7)
  const close = top(2.83, 1.68)
  const reveal = portrait ? close : top(3.92, 2.52)
  const side = portrait ? pose(90, 90, frame(1.69, 3.04), 'Overhead') : top(2.95, 1.65)
  const shots = []
  function pass(text, tool, color, speed, view, options = {}) {
    shots.push({
      text,
      tool,
      color,
      speed,
      ...view,
      paper: true,
      size: 92,
      x: 50,
      y: 50,
      delay: 0,
      hold: 0.04,
      alternate: '',
      park: false,
      fresh: false,
      keys: [],
      changes: [],
      ...options,
    })
  }

  // First sheet. Draw a hairline master, then change nib mid-word on the
  // return pass. The original, thin centre line shows through the wide marks.
  pass(title, 'Fineliner', blue, 2.1, upright, {
    size: 90,
    keys: [key(0.96, top(1.94, 1.54))],
    hold: 0.12,
  })
  pass(title, 'Marker', red, 2.45, top(1.94, 1.54), {
    size: 90,
    park: true,
    hold: 0.72,
    changes: [
      change(0.265, 'Jumbo', red),
      change(0.44, 'Pencil', black),
      change(0.55, 'Marker', black),
      change(0.665, 'Jumbo', black),
      change(0.767, 'Fineliner', blue),
      change(0.84, 'Marker', black),
    ],
    keys: [key(0.3, angled(-4, 73, 2, 1.59)), key(0.85, upright)],
  })

  // Second sheet. Six intersecting passes. Retain the pale edges of the
  // jumbo inks and leave the title visible through the accumulated colour.
  pass('8', 'Jumbo', violet, 1.77, angled(15, 54, 3.38, 1.85), { fresh: true, x: 10, size: 88 })
  pass('2', 'Jumbo', orange, 1.62, angled(15, 54, 3.38, 1.85), { x: 50, size: 88, keys: [key(1, close)] })
  pass('3', 'Jumbo', violet, 1.83, close, { x: 90, size: 88 })
  pass('1234', 'Jumbo', green, 2.05, close, {
    size: 60,
    x: 25,
    y: 7,
    changes: [change(0.74, 'Marker', green)],
  })
  pass('1234', 'Jumbo', red, 2.08, close, { size: 60, x: 87, y: 66 })
  pass(title, 'Pencil', black, 2.52, close, {
    size: 90,
    park: true,
    hold: 0.63,
    changes: [change(0.34, 'Fineliner', black), change(0.66, 'Pencil', blue)],
    keys: [key(0.79, top(2.62, 1.58)), key(0.96, reveal)],
  })

  // Third sheet. The same specimen in five weights, then three very large
  // glyphs plotted over the grid. The last camera turns with a vertical reel.
  const row = (y) => ({ y, size: 98 })
  pass(sample, 'Pencil', violet, 3.95, close, { ...row(2), fresh: true })
  pass(sample, 'Fineliner', red, 4.14, track(-9, 57, 127), {
    ...row(26),
    keys: [key(0.97, track(8, 68, 124), 'linear')],
  })
  pass(sample, 'Marker', black, 3.84, angled(13, 57, 3.04, 1.8), { ...row(49) })
  pass(sample, 'Jumbo', black, 4.36, angled(13, 57, 3.04, 1.8), { ...row(75), keys: [key(0.95, close)] })
  pass(sample, 'Pencil', blue, 4.26, close, { ...row(98) })
  pass('1', 'Fineliner', blue, 1.64, macro(-10, 22, 93), {
    x: 4,
    size: 96,
    keys: [key(0.95, macro(12, 28, 102))],
  })
  pass('a', 'Fineliner', blue, 1.66, angled(-9, 61, 3.08, 1.83), {
    size: 96,
    x: 49,
    changes: [change(0.64, 'Pencil', orange)],
    keys: [key(1, close)],
  })
  pass('6', 'Fineliner', red, 1.63, close, {
    x: 97,
    size: 96,
    park: true,
    hold: 2.22,
    changes: [change(0.42, 'Pencil', orange)],
    keys: [key(0.36, close), key(0.8, side)],
  })
  return { ratio, bed: 'A4', quality: 'high', story: 'specimen', shots }
}
