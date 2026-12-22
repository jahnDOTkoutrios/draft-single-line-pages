import { materialInk } from './ink-color.js'
import { Color, Float32BufferAttribute, MathUtils } from './vendor.js?v=6'

const distance = (a, b) => Math.hypot(a.x - b.x, a.h - b.h, a.z - b.z)

function channel(initial, length) {
  let from = initial, to = initial, start = 0
  function at(d) {
    if (from === to || d >= start + length) return to
    return from.clone().lerp(to, MathUtils.smoothstep(d - start, 0, length))
  }
  return {
    at,
    change(target, d) {
      if (target.equals(to)) return
      from = d > 0 ? at(d) : target
      start = d
      to = target
    },
  }
}

function mix(a, b, t) {
  return { color: a.color.clone().lerp(b.color, t), finish: a.finish.clone().lerp(b.finish, t) }
}

// The Blender assembly has its own buffers. Store pigment by deposition time
// so a seek, a camera cut or a different export FPS produces the same print.
export function gelPigment({ shot, base, bodies, points }, finish) {
  if (!bodies?.length || !shot.changes?.some(c => c.color !== shot.color)) return null
  const { bead, scale } = bodies[0]
  const width = 2 * (bead || scale * (shot.gelForm === 'strand' ? 85 : 56))
  const length = width * 2.5
  const arc = new Float64Array(points.length)
  const samples = [], indexByTime = new Map()
  const pigment = channel(new Color(materialInk(shot.color)), length)
  const surface = channel(finish(shot.tool), length)
  let change = 0
  for (const [i, p] of points.entries()) {
    const prev = points[i - 1] ?? p
    const step = p.ink ? distance(prev, p) : 0
    arc[i] = (arc[i - 1] ?? 0) + step
    while (change < shot.changes.length && shot.changes[change].at * base <= p.time) {
      const next = shot.changes[change++]
      // Only fresh material flushes the nozzle. A second switch during
      // a flush starts with the actual mix, even across a travel move.
      const d = arc[i] - (step ? step * (p.time - next.at * base) / (p.time - prev.time) : 0)
      pigment.change(new Color(materialInk(next.color)), d)
      surface.change(finish(next.tool), d)
    }
    indexByTime.set(p.time, i)
    samples.push({ color: pigment.at(arc[i]), finish: surface.at(arc[i]) })
  }
  if (bead) blendJoins(bodies, points, arc, samples, indexByTime)
  return {
    at: time => samples[indexByTime.get(time)],
    tip({ index, time }) {
      const a = points[index], b = points[index + 1]
      if (!b?.ink || !a.ink) return samples[b?.ink ? index + 1 : index]
      return mix(samples[index], samples[index + 1], (time - a.time) / (b.time - a.time))
    },
  }
}

// Where the end of a round stroke lands back on its own letter, feather
// only the incoming end. Separate letters, crossings and older layers stay put.
function blendJoins(bodies, points, arc, samples, index) {
  for (const { cuts, shape, bead } of bodies) {
    let cursor = 0
    for (const strip of shape.strips) {
      const first = index.get(cuts[cursor].time)
      cursor += strip.length
      const last = index.get(cuts[cursor - 1].time)
      const reach = Math.min(bead * 3, (arc[last] - arc[first]) * .45)
      for (const end of [first, last]) {
        let near = bead * .7, contact
        for (let j = 0; j < cursor; j++) {
          const i = index.get(cuts[j].time)
          if (arc[end] - arc[i] < bead * 3) break
          const d = distance(points[i], points[end])
          if (d < near) {
            near = d
            contact = samples[i]
          }
        }
        if (!contact) continue
        for (let i = end; i >= first && i <= last; i += end === first ? 1 : -1) {
          const d = Math.abs(arc[i] - arc[end])
          if (d >= reach) break
          samples[i] = mix(contact, samples[i], MathUtils.smoothstep(d, Math.min(bead * .55, reach * .5), reach))
        }
      }
    }
  }
}

// Each ring is referenced by both adjoining sections. Colour it on first
// use, before the GLB exporter splits the geometry by frame and finish.
export function pigmentAttributes(tint, { shape, cuts }, pigment, rimSides = 0) {
  const color = tint.clone()
  const finish = new Float32BufferAttribute(color.count * 3, 3)
  const seen = new Uint8Array(color.count)
  let cursor = 0
  for (const [i, cut] of cuts.entries()) {
    const { color: c, finish: f } = pigment.at(cut.time)
    // The temporary lip on swept contours has a fixed ring per cut.
    const end = rimSides ? (i + 1) * rimSides : cut.end
    if (rimSides && end > color.count) break
    while (cursor < end) {
      const v = rimSides ? cursor : shape.indices[cursor]
      cursor++
      if (seen[v]) continue
      seen[v] = 1
      finish.setXYZ(v, f.x, f.y, f.z)
      color.setXYZ(v, c.r * tint.getX(v), c.g * tint.getY(v), c.b * tint.getZ(v))
    }
  }
  return { color, finish }
}
