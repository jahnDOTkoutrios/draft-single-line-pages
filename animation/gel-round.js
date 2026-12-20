// Lay down complete circular cross sections in print order. Neither a return
// to the same point nor a later change of width can take faces from a bead.
import { font } from './draft.js'

const sides = 32
const steps = 8
const circle = Array.from({ length: sides }, (_, i) => {
  const angle = 2 * Math.PI * i / sides
  return [Math.cos(angle), Math.sin(angle)]
})

function join(indices, a, b) {
  for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides
    indices.push(a + j, b + j, a + k, a + k, b + j, b + k)
  }
}

// Carry the side vector through a bend by the shortest rotation between
// tangents. A fixed world-up axis would flip a section at a vertical tangent.
function ringAt(p, { tx, ty, tz }, previous) {
  const ring = { ...p, tx, tz }
  if (!ty && !previous?.side) return ring
  let x = -tz, y = 0, z = tx
  if (previous) {
    const { tx: a, ty: b = 0, tz: c, side = [-c, 0, a] } = previous
    const [sx, sy, sz] = side
    const denom = 1 + a * tx + b * ty + c * tz
    if (denom > 1e-8) {
      const k = (sx * tx + sy * ty + sz * tz) / denom
      x = sx - k * (a + tx)
      y = sy - k * (b + ty)
      z = sz - k * (c + tz)
    }
  }
  const len = Math.hypot(x, y, z)
  ring.side = len ? [x / len, y / len, z / len] : [0, 0, 1]
  ring.ty = ty
  return ring
}

function section(mesh, p, angle, previous) {
  const { pos, normal } = mesh
  const base = pos.length / 3
  const axial = Math.sin(angle), radial = Math.cos(angle)
  function vertex(x, y, z) {
    pos.push(p.x + p.radius * x, p.y + p.radius * y, p.z + p.radius * z)
    normal.push(x, y, z)
  }
  const { tx, ty, tz, side } = p
  if (side) {
    const [sx, sy, sz] = side
    const ux = sy * tz - sz * ty, uy = sz * tx - sx * tz, uz = sx * ty - sy * tx
    for (const [u, v] of circle)
      vertex(axial * tx + radial * (u * sx + v * ux),
             axial * ty + radial * (u * sy + v * uy),
             axial * tz + radial * (u * sz + v * uz))
  } else {
    for (const [u, v] of circle)
      vertex(axial * tx - radial * u * tz, radial * v, axial * tz + radial * u * tx)
  }
  if (previous != null) join(mesh.indices, previous, base)
  return base
}

// Use one pole rather than a collapsed ring. The same profile seals the
// permanent ends and the last ring of a paused or interrupted stroke.
function cap(mesh, p, base, sign) {
  const { pos, normal, indices } = mesh
  for (let i = 1; i < steps; i++) {
    const next = section(mesh, p, sign * i * Math.PI / (2 * steps))
    if (sign > 0) join(indices, base, next)
    else join(indices, next, base)
    base = next
  }
  const pole = pos.length / 3
  const ty = p.ty ?? 0
  pos.push(p.x + sign * p.radius * p.tx, p.y + sign * p.radius * ty, p.z + sign * p.radius * p.tz)
  normal.push(sign * p.tx, ty ? sign * ty : 0, sign * p.tz)
  for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides
    if (sign > 0) indices.push(base + j, pole, base + k)
    else indices.push(base + k, pole, base + j)
  }
}

function directions(strip) {
  const segments = []
  for (let i = 1; i < strip.length; i++) {
    const a = strip[i - 1], b = strip[i]
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz)
    segments.push(len ? { tx: dx / len, ty: dy / len, tz: dz / len, len } : null)
  }
  return segments
}

export function roundShape(key, trace, radius, radii, lifts) {
  const mesh = { pos: [], normal: [], indices: [], strips: [], tips: [] }
  let index = 0
  for (const path of font.strokes[key]) {
    const strip = trace(path).map((p, i) => ({
      x: p.x, z: p.y, y: lifts?.[index + i] ?? 0, radius: radii?.[index + i] ?? radius,
    }))
    index += strip.length
    const segments = directions(strip)
    let previous, base
    for (const [i, p] of strip.entries()) {
      const before = segments[i - 1], after = segments[i]
      let tangent = after ?? before ?? { tx: 1, ty: 0, tz: 0 }
      if (!before) previous = undefined
      if (before && after) {
        const x = before.tx + after.tx, y = before.ty + after.ty, z = before.tz + after.tz
        const length = Math.hypot(x, y, z)
        // If adjacent rings would fold through each other inside a tight
        // corner, finish the incoming stroke and restart at the same centre.
        const turn = Math.hypot(before.tx - after.tx, before.ty - after.ty, before.tz - after.tz)
        if (!length || turn * p.radius > 0.95 * Math.min(before.len, after.len)) {
          const end = ringAt(p, before, previous)
          cap(mesh, end, section(mesh, end, 0, base), 1)
          previous = undefined
        } else {
          tangent = { tx: x / length, ty: y / length, tz: z / length }
        }
      }
      const ring = ringAt(p, tangent, previous)
      base = section(mesh, ring, 0, previous && base)
      if (previous == null) cap(mesh, ring, base, -1)
      if (!after) cap(mesh, ring, base, 1)
      previous = ring
      p.end = mesh.indices.length
      mesh.tips.push(after ? ring : null)
    }
    mesh.strips.push(strip)
  }
  mesh.pos = new Float32Array(mesh.pos)
  mesh.normal = new Float32Array(mesh.normal)
  return mesh
}

export function roundTip(ring) {
  const mesh = { pos: [], normal: [], indices: [] }
  cap(mesh, ring, section(mesh, ring, 0), 1)
  return mesh
}
