// The motion samples follow the material. Sample the programmed path directly
// so a seek, a pause and a slow-motion render produce the same liquid interface.
import { gelParkHeight } from './machines.js?v=34'
import { MathUtils, BufferGeometry, Float32BufferAttribute, Vector3, Matrix4 } from './vendor.js?v=6'

const { clamp, smoothstep } = MathUtils
const lip = 19 // Draft font units, before scaling the glyph to the bed

// Build the rounded upper edge of an unfinished pass. Each successive pass
// covers the previous edge in the same order. The motion sampler can merge
// different short segments after rotation. Match successive passes by arc
// length within each loop, never by assuming a fixed number of samples.
function arc(loop) {
  const length = new Float64Array(loop.length)
  for (let i = 1; i < loop.length; i++) {
    const a = loop[i - 1], b = loop[i]
    length[i] = length[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
  }
  const total = length.at(-1) || 1
  for (let i = 1; i < loop.length; i++) length[i] /= total
  return length
}

// The wet bead reaches a little beyond the contour to cover the wall.
const inset = .96

function rimSections(loop) {
  const n = loop.length - 1
  const rings = []
  for (let i = 0; i < n; i++) {
    const a = loop[(i + n - 1) % n], b = loop[i], c = loop[(i + 1) % n]
    const dx = c.x - a.x, dz = c.z - a.z
    const length = Math.hypot(dx, dz) || 1
    rings.push({
      x: b.x + .21 * (a.x + c.x - 2 * b.x),
      y: b.y + .21 * (a.y + c.y - 2 * b.y),
      z: b.z + .21 * (a.z + c.z - 2 * b.z),
      nx: -dz / length, nz: dx / length, radius: lip,
    })
  }
  // Round the turn across neighbouring sections without changing the path.
  // Revolved layers tilt out of plane, compressing the projected turns.
  const passes = loop.some(p => p.y !== loop[0].y) ? 9 : 4
  for (let pass = 0; pass < passes; pass++) {
    for (let i = 0; i < n; i++) {
      const a = rings[(i + n - 1) % n], b = rings[i], c = rings[(i + 1) % n]
      const x = a.nx + 2 * b.nx + c.nx, z = a.nz + 2 * b.nz + c.nz
      const length = Math.hypot(x, z) || 1
      b.nextX = x / length
      b.nextZ = z / length
    }
    for (const ring of rings) {
      ring.nx = ring.nextX
      ring.nz = ring.nextZ
    }
  }
  // At a tight corner two inward rays can intersect inside the bead.
  // Limit each radius just before that crossing so its triangles stay
  // front-facing. Keep the height, cut offsets and nozzle motion intact.
  for (let i = 0; i < n; i++) {
    const a = rings[i], b = rings[(i + 1) % n]
    const turn = a.nz * b.nx - a.nx * b.nz
    if (turn <= 0) continue
    const dx = b.x - a.x, dz = b.z - a.z
    const projected = Math.hypot(dx, dz) / (Math.hypot(dx, b.y - a.y, dz) || 1)
    const factor = .8 * projected / ((1 + inset) * turn)
    a.radius = clamp((dx * b.nz - dz * b.nx) * factor, .02 * lip, a.radius)
    b.radius = clamp((dx * a.nz - dz * a.nx) * factor, .02 * lip, b.radius)
  }
  return rings
}

export function crest(shape) {
  const { strips, courses } = shape
  const count = strips.length / (courses + 1)
  const offsets = [0]
  for (const loop of strips) offsets.push(offsets.at(-1) + loop.length - 1)
  const covered = new Uint32Array(offsets.at(-1) + 1)
  for (let i = count; i < strips.length; i++) {
    const old = arc(strips[i - count]), next = arc(strips[i])
    let k = 0
    for (let j = 1; j < next.length; j++) {
      while (k + 1 < old.length && old[k + 1] <= next[j] + 1e-6) k++
      covered[offsets[i] + j] = offsets[i - count] + k
    }
  }
  const limit = offsets[strips.length - count]
  const sides = 12
  const vertices = limit * sides
  const starts = new Uint32Array(limit)
  const pos = new Float32Array(3 * vertices)
  const normal = new Float32Array(pos.length)
  const indices = new Array(6 * vertices)
  let vertex = 0, index = 0
  for (const loop of shape.strips.slice(0, -count)) {
    const start = vertex
    const n = loop.length - 1
    starts.fill(start / sides, start / sides, start / sides + n)
    const rings = rimSections(loop)
    for (let i = 0; i < n; i++) {
      const { x, y, z, nx, nz, radius } = rings[i]
      for (let j = 0; j < sides; j++) {
        const angle = j * Math.PI * 2 / sides
        const u = Math.cos(angle), v = Math.sin(angle)
        const offset = radius * (u - inset)
        const k3 = 3 * vertex++
        pos[k3] = x + nx * offset
        pos[k3 + 1] = y + lip * v
        pos[k3 + 2] = z + nz * offset
        normal[k3] = nx * u
        normal[k3 + 1] = v
        normal[k3 + 2] = nz * u
        const k = start + i * sides, m = start + ((i + 1) % n) * sides
        const next = (j + 1) % sides
        indices[index++] = k + j
        indices[index++] = m + j
        indices[index++] = k + next
        indices[index++] = k + next
        indices[index++] = m + j
        indices[index++] = m + next
      }
    }
  }
  return { pos, normal, indices, covered, limit, starts, lip, sides, foundation: offsets[count], stride: sides * 6 }
}

// A solid scan deposits paired upper and lower triangles in opposite
// order. Only unpaired upper edges need a wall down to the lower face.
// Retain the moving boundary between samples, rebuilding on a reverse seek.
export function solidFront({ pos, indices }) {
  const edges = new Map(), count = pos.length / 3
  let cursor = 0
  return end => {
    if (end < cursor) {
      cursor = 0
      edges.clear()
    }
    for (; cursor < end; cursor += 6) {
      for (let j = 0; j < 3; j++) {
        const k = (j + 1) % 3
        const a = indices[cursor + j], b = indices[cursor + k]
        if (edges.delete(b * count + a)) continue
        const lowerA = indices[cursor + 5 - j], lowerB = indices[cursor + 5 - k]
        const faces = []
        if (pos[3 * a + 1]) faces.push(a, lowerA, b)
        if (pos[3 * b + 1]) faces.push(b, lowerA, lowerB)
        if (faces.length) edges.set(a * count + b, { a, b, offset: cursor, faces })
      }
    }
    return edges
  }
}

// Match the actual elliptical cross section, including its roll. A closed
// stroke also needs a backwards cap until it meets its starting ring.
export function strandEnds({ pos, indices, strips }, end) {
  const strip = strips.find(s => s[0].end < end && end < s.at(-1).end)
  if (!strip) return []
  const start = strip[0].end
  const sides = (strip[1].end - start) / 6
  const caps = []
  function cap(base, sign, offset) {
    const point = j => new Vector3().fromArray(pos, (base + j) * 3)
    const center = point(0).lerp(point(sides / 2), .5)
    const x = point(0).sub(center), z = point(sides / 4).sub(center).multiplyScalar(sign)
    // Open strokes are already rounded down to one point at their start.
    if (z.lengthSq() < 1e-8) return
    const y = new Vector3().crossVectors(z, x).setLength(z.length() * .72)
    caps.push({ offset, transform: new Matrix4().makeBasis(x, y, z).setPosition(center) })
  }
  cap(indices[end - 1], 1, end - 1)
  cap(indices[start], -1, start)
  return caps
}

export function outlet(clip, tip) {
  const body = clip?.bodies?.findLast(b => b.start <= tip.index)
  if (!body) return { h: tip.h }
  const { scale, height, shape } = body
  let bead = body.bead
  if (body.radii) {
    const next = body.cuts.findIndex(cut => cut.time >= tip.time)
    bead = body.radii.at(next) * scale
  }
  const rim = shape.courses ? lip * height : 0
  const strand = clip.shot.gelForm === 'strand'
  const gap = clamp(0.018 + scale * 36, 0.027, 0.095)
  const rise = bead || (strand ? 80 * height : rim)
  const h = Math.min(gelParkHeight, tip.h + gap + rise)
  const points = clip.points
  if (tip.time >= points.at(-1).time || !points[tip.index + 1]) return { h }
  const i = tip.index, a = points[i], b = points[i + 1]
  // Stretch and pinch off the very last filament as the die retracts.
  // Cut flow entirely before moving laterally to a separate stroke.
  const retract = !tip.ink && a.ink && b.h > a.h && a.x === b.x && a.z === b.z
  if (!tip.ink && !retract) return { h }
  const release = retract
    ? smoothstep(tip.time - a.time, 0, Math.min(.055, b.time - a.time))
    : 0
  if (release >= 1) return { h }
  // Blend the tangents at each end of the segment. Never sample through
  // a non-printing move or draw a strand between disconnected contours.
  const prev = a.ink && i ? points[i - 1] : a
  const next = points[i + 2]?.ink ? points[i + 2] : b
  const t = retract ? 0 : (tip.time - a.time) / (b.time - a.time)
  const dx = (b.x - prev.x) * (1 - t) + (next.x - a.x) * t
  const dz = (b.z - prev.z) * (1 - t) + (next.z - a.z) * t
  const length = Math.hypot(dx, dz) || 1
  const ux = dx / length, uz = dz / length
  const radius = clamp(scale * (shape.courses ? lip : 14), 0.007, 0.05)
  const lag = radius * (shape.courses ? .48 : .22) * (a.ink ? 1 : smoothstep(t, 0, 1))
  const inward = shape.courses ? scale * lip * .82 : 0
  return {
    h, radius, release, bead, rim,
    x: -ux * lag + uz * inward,
    z: -uz * lag - ux * inward,
    depth: h - (retract ? a.h : tip.h) - (bead || (strand ? 49 * height : 0)),
  }
}

// A fixed, indexed surface of revolution bends into the recent toolpath.
// Update only its vertices, so playback does not create one mesh per frame.
export function wetFoot() {
  const sides = 24
  const profile = [
    // Axial fraction, neck weight, pool weight, multiple of pool radius below the path.
    [0, 1, 0, 0], [.12, .91, 0, 0], [.25, .84, 0, 0],
    [.42, .83, .01, 0], [.56, .8, .05, 0], [.70, .72, .15, 0],
    [.82, .55, .38, 0], [.91, .27, .73, 0], [.96, 0, .94, 0],
    [1, 0, 1, 0], [1, 0, .97, .27], [1, 0, .83, .54],
    [1, 0, .56, .80], [1, 0, .24, .93], [1, 0, 0, .97],
  ]
  const geometry = new BufferGeometry()
  const position = new Float32BufferAttribute(new Float32Array(sides * profile.length * 3), 3)
  const indices = []
  const ring = Array.from({length: sides}, (_, j) => {
    const angle = j * 2 * Math.PI / sides
    return [Math.cos(angle), Math.sin(angle)]
  })
  for (let i = 0; i < profile.length - 1; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  geometry.setAttribute('position', position)
  geometry.setIndex(indices)
  function update(flow, form, roll = 0) {
    const { x, z, depth, radius, release } = flow
    const straight = form === 'extrude', twist = form === 'twist' || form === 'twistAll'
    const ca = Math.cos(roll), sa = Math.sin(roll)
    let i = 0
    for (const [t, neck, swell, bottom] of profile) {
      const bend = smoothstep(t, .06, 1)
      const thread = (1 - release) * neck
      const pool = radius * swell * (1 - release)
      const width = (straight ? .008 : twist ? .0036 : .0046) * thread + pool
      const thickness = (straight ? .003 : twist ? .008 : .0046) * thread + pool
      for (const [u, v] of ring) {
        const rx = width * u, rz = thickness * v
        position.setXYZ(i++, x * bend + ca * rx + sa * rz, .0005 - depth * t - radius * bottom,
                        z * bend + ca * rz - sa * rx)
      }
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
  return { geometry, update }
}
