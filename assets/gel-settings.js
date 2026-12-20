import { changeBead, gelBounds } from '../animation/gel-print.js?v=9'
import { gelValue } from '../animation/gel-profiles.js?v=3'
import { clamp, trace } from '../animation/sequence.js?v=20'

// Keep the line breaks and letter positions from the start of the print.
// Share the space between neighbouring letters so a wider replacement nozzle
// can fit the remaining text without moving or touching the earlier letters.
export function gelSlots(drawing, shot, bed) {
  const { scale, glyphs } = drawing
  const cells = glyphs.map(({ key, x, z }) => {
    const [l, t, r, b] = gelBounds(key, shot.gelForm, gelValue(shot))
    return { key, x, z, left: x + l * scale, top: z + t * scale, right: x + r * scale, bottom: z + b * scale }
  })
  return cells.map((cell, i) => {
    let left = -bed.width / 2 + 0.035, right = -left
    let top = -bed.depth / 2 + 0.035, bottom = -top
    for (const [j, other] of cells.entries()) {
      if (cell.z === other.z) {
        if (j < i) left = Math.max(left, (other.right + cell.left) / 2)
        if (j > i) right = Math.min(right, (other.left + cell.right) / 2)
      } else if (other.z < cell.z) top = Math.max(top, (other.bottom + cell.top) / 2)
      else bottom = Math.min(bottom, (other.top + cell.bottom) / 2)
    }
    return { ...cell, left, top, right, bottom, scale }
  })
}

export function remainingGel(slots, shot) {
  const bounds = slots.map(cell => gelBounds(cell.key, shot.gelForm, gelValue(shot)))
  let scale = slots[0].scale
  for (const [i, cell] of slots.entries()) {
    const [l, t, r, b] = bounds[i]
    scale = Math.min(scale, (cell.right - cell.left) / (r - l + 8), (cell.bottom - cell.top) / (b - t + 8))
  }
  const glyphs = slots.map((cell, i) => {
    const [l, t, r, b] = bounds[i]
    return {
      key: cell.key,
      x: clamp(cell.x + (l + r) * (cell.scale - scale) / 2, cell.left - (l - 4) * scale, cell.right - (r + 4) * scale),
      z: clamp(cell.z + (t + b) * (cell.scale - scale) / 2, cell.top - (t - 4) * scale, cell.bottom - (b + 4) * scale),
    }
  })
  return { glyphs, scale, paths: [], missing: [] }
}

// A straight extrusion can grow taller or shorter without moving its base.
// Pin every started course, respace only the remaining rings and translate
// the rounded cap intact. Never lower the face through an existing layer.
function changeDepth(body, points, time, depth) {
  const { cuts, shape, height } = body
  const { strips, courses } = shape
  const count = strips.length / (courses + 1)
  const course = body.layers.findLastIndex(i => points[i - 1].time <= time)
  if (course === courses) return null
  const fixed = strips[course * count][0].y
  const top = strips.at(-1)[0].y
  const goal = clamp(strips[0][0].y + 1.2 * depth, fixed + 5 * (courses - course), 0.41 / height - (shape.extent - top))
  const shift = goal - top
  const move = y => y + shift * clamp((y - fixed) / (top - fixed), 0, 1)
  const pos = shape.pos.slice()
  for (let i = 1; i < pos.length; i += 3) pos[i] = move(pos[i])
  const layers = strips.map(strip => strip.map(p => ({ ...p, y: move(p.y) })))
  const next = { ...shape, pos, strips: layers, extent: shape.extent + shift }
  // Match the corresponding nozzle heights, retaining the original times
  // and the small clearance on the non-printing moves between contours.
  const path = points.slice()
  for (let k = course + 1; k <= courses; k++) {
    const y = strips[k * count][0].y
    const delta = height * (move(y) - y)
    const stop = body.layers[k + 1] ?? path.length
    for (let i = body.layers[k]; i < stop && path[i].time <= cuts.at(-1).time; i++)
      path[i] = { ...points[i], h: points[i].h + delta }
  }
  return { body: { ...body, shape: next }, points: path }
}

export function adjustGel(clip, time, shot, bath) {
  const { bodies, points } = clip
  const i = bodies.findIndex(body => body.cuts.at(-1).time > time)
  if (i < 0) return { clip }
  const body = bodies[i]
  if (time <= body.inkStart) return { clip, boundary: { count: i, time } }
  const boundary = i + 1 < bodies.length ? { count: i + 1, time: body.cuts.at(-1).time } : null
  // Changing the contour or the rotation axis would tear the active glyph.
  // Wait until the needle lifts off that letter to exchange the nozzle.
  let update
  if (clip.shot.gelForm === shot.gelForm) {
    if (shot.gelForm === 'round') {
      const bead = changeBead(body, time, gelValue(shot), trace, bath)
      if (bead) update = { body: bead, points }
    }
    if (shot.gelForm === 'extrude')
      update = changeDepth(body, points, time, gelValue(shot))
  }
  if (!update) return { clip, boundary }
  const revised = bodies.slice()
  revised[i] = update.body
  return { clip: { ...clip, points: update.points, bodies: revised }, boundary, live: true }
}
