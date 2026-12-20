// The motion samples follow the material. Sample the programmed path directly
// so a seek, a pause and a slow-motion render produce the same liquid interface.
import { gelParkHeight } from './machines.js?v=34'
import { MathUtils, BufferGeometry, Float32BufferAttribute } from './vendor.js?v=6'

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
    for (let i = 0; i < n; i++) {
      const a = loop[(i + n - 1) % n], b = loop[i], c = loop[(i + 1) % n]
      const dx = c.x - a.x, dz = c.z - a.z
      const length = Math.hypot(dx, dz) || 1
      // Directed boundaries place the material to the same side for both
      // outside contours and the counters of a letter.
      const nx = -dz / length, nz = dx / length
      for (let j = 0; j < sides; j++) {
        const angle = j * Math.PI * 2 / sides
        const u = Math.cos(angle), v = Math.sin(angle)
        const offset = lip * (u - 0.96)
        const k3 = 3 * vertex++
        pos[k3] = b.x + .21 * (a.x + c.x - 2 * b.x) + nx * offset
        pos[k3 + 1] = b.y + lip * v
        pos[k3 + 2] = b.z + .21 * (a.z + c.z - 2 * b.z) + nz * offset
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
    const straight = form === 'extrude', twist = form === 'twist'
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
