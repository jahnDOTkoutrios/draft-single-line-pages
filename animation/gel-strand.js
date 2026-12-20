// Sweep an inflated elliptical bead along Draft's pen paths. Rotation and lift
// follow arc length, so the roll continues smoothly through curves and loops.
import { Vector3 } from './vendor.js?v=6'
import { font } from './draft.js'

const cache = new Map()
const tau = 2 * Math.PI
export function strand(key, trace) {
  if (cache.has(key)) return cache.get(key)
  const pos = [],
    normal = [],
    indices = [],
    strips = []
  for (const [stroke, path] of font.strokes[key].entries()) {
    const source = trace(path)
    const length = source.reduce(
      (n, p, i) => (i ? n + Math.hypot(p.x - source[i - 1].x, p.y - source[i - 1].y) : 0),
      0,
    )
    const closed = length > 35 && Math.hypot(source[0].x - source.at(-1).x, source[0].y - source.at(-1).y) < 1
    const steps = Math.max(2, Math.ceil(length / 10))
    const periods = closed ? Math.max(1, Math.round(length / 1250)) : length / 1250
    const phaseAt = (t) => tau * (periods * t + 0.21 * stroke)
    function sample(t) {
      t = closed ? ((t % 1) + 1) % 1 : Math.max(0, Math.min(1, t))
      const q = t * (source.length - 1)
      const a = source[Math.floor(q)],
        b = source[Math.ceil(q)],
        k = q % 1
      return { x: a.x + (b.x - a.x) * k, z: a.y + (b.y - a.y) * k }
    }
    function center(t) {
      // A soft corner fillet prevents an inflated right angle pinching shut.
      const k = 18 / Math.max(1, length),
        p = sample(t),
        a = sample(t - k),
        b = sample(t + k)
      const x = (a.x + 2 * p.x + b.x) / 4,
        z = (a.z + 2 * p.z + b.z) / 4
      // Shared height at each XY junction keeps a crossbar welded to its stem.
      // The inclined baseline lets the letter stand up inside the bath.
      const bounds = font.bounds[key],
        mid = (bounds[1] + bounds[3]) / 2
      const lift = 0.34 * (mid - z) + 26 * Math.sin((x + 0.4 * z) / 172) + 12 * Math.cos((z - 0.21 * x) / 142)
      return new Vector3(x, lift, z)
    }
    const rings = [],
      strip = []
    const sides = 32
    function ring(t, capAngle = 0) {
      const c = center(t),
        phase = phaseAt(t)
      const d = 0.4 / steps
      const tangent = center(closed ? t + d : Math.min(1, t + d))
        .sub(center(closed ? t - d : Math.max(0, t - d)))
        .normalize()
      if (tangent.lengthSq() < 0.5) tangent.set(1, 0, 0)
      const side = new Vector3(-tangent.z, 0, tangent.x)
      if (side.lengthSq() < 0.00001) side.set(1, 0, 0)
      side.normalize()
      const up = side.clone().cross(tangent).normalize()
      const roll = phase + 0.5,
        ca = Math.cos(roll),
        sa = Math.sin(roll)
      const long = 78 + 11 * Math.sin(phase - 0.8),
        short = long * (0.62 + 0.07 * Math.cos(phase))
      c.addScaledVector(tangent, Math.sin(capAngle) * short)
      const cap = Math.cos(capAngle),
        offset = pos.length / 3
      for (let j = 0; j < sides; j++) {
        const a = (tau * j) / sides,
          x = Math.cos(a),
          y = Math.sin(a)
        const n = c
          .clone()
          .addScaledVector(side, (long * x * ca - short * y * sa) * cap)
          .addScaledVector(up, (long * x * sa + short * y * ca) * cap)
        pos.push(n.x, n.y, n.z)
        const surf = side
          .clone()
          .multiplyScalar(((x * ca) / long - (y * sa) / short) * cap)
          .addScaledVector(up, ((x * sa) / long + (y * ca) / short) * cap)
          .addScaledVector(tangent, Math.sin(capAngle) / short)
          .normalize()
        normal.push(surf.x, surf.y, surf.z)
      }
      if (rings.length) {
        const prev = rings.at(-1)
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides
          indices.push(prev + j, offset + j, prev + k, prev + k, offset + j, offset + k)
        }
      }
      strip.push({ x: c.x, z: c.z, y: c.y, end: indices.length })
      rings.push(offset)
    }
    if (!closed) for (let j = 6; j >= 1; j--) ring(0, (-j * Math.PI) / 12)
    for (let i = 0; i <= steps; i++) ring(i / steps)
    if (!closed) for (let j = 1; j <= 6; j++) ring(1, (j * Math.PI) / 12)
    strips.push(strip)
  }
  const value = { pos, normal, indices, strips }
  cache.set(key, value)
  return value
}
