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

function section(mesh, p, angle, previous) {
  const { pos, normal } = mesh
  const base = pos.length / 3
  const axial = Math.sin(angle), radial = Math.cos(angle)
  for (const [u, v] of circle) {
    const x = axial * p.tx - radial * u * p.tz
    const z = axial * p.tz + radial * u * p.tx
    const y = radial * v
    pos.push(p.x + p.radius * x, p.radius * y, p.z + p.radius * z)
    normal.push(x, y, z)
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
  pos.push(p.x + sign * p.radius * p.tx, 0, p.z + sign * p.radius * p.tz)
  normal.push(sign * p.tx, 0, sign * p.tz)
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
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz)
    segments.push(len ? { tx: dx / len, tz: dz / len, len } : null)
  }
  return segments
}

export function roundShape(key, trace, radius, radii) {
  const mesh = { pos: [], normal: [], indices: [], strips: [], tips: [] }
  let index = 0
  for (const path of font.strokes[key]) {
    const strip = trace(path).map(p => ({
      x: p.x, z: p.y, y: 0, radius: radii ? radii[index++] : radius,
    }))
    const segments = directions(strip)
    let previous
    for (const [i, p] of strip.entries()) {
      const before = segments[i - 1], after = segments[i]
      const start = after ?? before ?? { tx: 1, tz: 0 }
      let tx = start.tx, tz = start.tz
      if (before && after) {
        const x = before.tx + after.tx, z = before.tz + after.tz
        const length = Math.hypot(x, z)
        // If adjacent rings would fold through each other inside a tight
        // corner, finish the incoming stroke and restart at the same centre.
        const turn = Math.hypot(before.tx - after.tx, before.tz - after.tz)
        if (!length || turn * p.radius > 0.95 * Math.min(before.len, after.len)) {
          const end = { ...p, tx: before.tx, tz: before.tz }
          cap(mesh, end, section(mesh, end, 0, previous), 1)
          previous = undefined
        } else {
          tx = x / length
          tz = z / length
        }
      }
      const ring = { ...p, tx, tz }
      if (!before) previous = undefined
      const base = section(mesh, ring, 0, previous)
      if (previous == null) cap(mesh, ring, base, -1)
      if (!after) cap(mesh, ring, base, 1)
      previous = base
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
