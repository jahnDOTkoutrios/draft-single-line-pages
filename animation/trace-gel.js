import { meshField } from './gel-field.js'
import { BufferGeometry, Float32BufferAttribute } from './vendor.js?v=6'

// Coplanar round strokes of one pigment occupy a single volume. Trace
// just its outer surface so the ray doesn't cross extra interfaces inside
// a junction. Leave bent, mixed and variable-width deposits on their path.
export function roundEnvelope(shape, count = Infinity) {
  const { strips } = shape
  if (!strips[0]?.length) return null
  const r = strips[0][0].radius
  const pitch = Math.sqrt(r * .83)
  let left = Infinity, right = -Infinity, back = Infinity, front = -Infinity
  const segments = []
  for (const strip of strips) {
    for (let n = 0; n < strip.length; n++) {
      const p = strip[n]
      left = Math.min(left, p.x)
      right = Math.max(right, p.x)
      back = Math.min(back, p.z)
      front = Math.max(front, p.z)
      if (p.end > count) continue
      if (n) segments.push([strip[n - 1], p])
      else if (!strip[1] || strip[1].end > count) segments.push([p, p])
    }
  }
  if (!segments.length) return null

  // Keep the grid fixed as a stroke grows, including at a paused nozzle.
  // Leave two cells for smoothing, one for derivatives and a clear border.
  const pad = r + 5.13 * pitch
  left -= pad
  back -= pad
  const cols = Math.ceil((right + pad - left) / pitch) + 1
  const rows = Math.ceil((front + pad - back) / pitch) + 1
  const field = new Float64Array(cols * rows).fill(r * r - pad * pad)
  // Squared half-height of the union, evaluated only near each segment.
  for (const [p, q] of segments) {
    const dx = q.x - p.x, dz = q.z - p.z, dd = dx * dx + dz * dz || 1
    const i0 = Math.ceil((Math.min(p.x, q.x) - pad - left) / pitch)
    const i1 = Math.floor((Math.max(p.x, q.x) + pad - left) / pitch)
    const j0 = Math.ceil((Math.min(p.z, q.z) - pad - back) / pitch)
    const j1 = Math.floor((Math.max(p.z, q.z) + pad - back) / pitch)
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = left + i * pitch - p.x, z = back + j * pitch - p.z
      const t = Math.max(0, Math.min(1, (dx * x + dz * z) / dd))
      const h2 = r * r - (x - dx * t) ** 2 - (z - dz * t) ** 2
      const k = j * cols + i
      if (h2 > field[k]) field[k] = h2
    }
  }

  // Soften the crease at a junction. The separable kernel subtracts
  // pitch² on a straight cylinder, so add it back to keep the width.
  const blur = (f, k, s) =>
    (f[k - 2*s] + 4*f[k - s] + 6*f[k] + 4*f[k + s] + f[k + 2*s]) / 16
  const temp = new Float64Array(field.length)
  for (let k = 2; k < field.length - 2; k++) temp[k] = blur(field, k, 1)
  for (let k = 2 * cols; k < field.length - 2 * cols; k++) field[k] = blur(temp, k, cols) + pitch * pitch
  const grid = []
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i
    const d = field[k], y = Math.sqrt(Math.max(0, d))
    grid.push({
      x: left + i * pitch, z: back + j * pitch, y, d, ny: y,
      nx: (field[k + 1] - field[k - 1]) / (4 * pitch) || 0,
      nz: (field[k + cols] - field[k - cols]) / (4 * pitch) || 0,
    })
  }
  const out = { pos: [], normal: [], indices: [] }
  meshField({grid, cols, rows}, out)
  orientNormals(out)
  return out
}

function orientNormals({ pos, normal, indices }) {
  // Only process upper faces. Each lower face follows its upper twin.
  // Across a sub-cell gap the sampled gradient can point into the mesh.
  // Tilt it toward the vertical, or use the contour bisector on the rim.
  const rim = new Set()
  for (let k = 0; k < indices.length; k += 6) {
    const a = 3*indices[k], b = 3*indices[k+1], c = 3*indices[k+2]
    const x = pos[b]-pos[a], y = pos[b+1]-pos[a+1], z = pos[b+2]-pos[a+2]
    const X = pos[c]-pos[a], Y = pos[c+1]-pos[a+1], Z = pos[c+2]-pos[a+2]
    const nx = y*Z-z*Y, ny = z*X-x*Z, nz = x*Y-y*X
    for (let j = 0; j < 3; j++) {
      const t = 3*indices[k+j]
      const dot = nx*normal[t] + ny*normal[t+1] + nz*normal[t+2]
      if (dot >= 0 || !ny) continue
      if (!pos[t+1]) {
        rim.add(t)
        continue
      }
      const u = normal[t], v = normal[t+1] - dot / ny + .05, w = normal[t+2]
      const d = Math.hypot(u, v, w)
      const lower = 3*indices[k+5-j]
      normal[t] = normal[lower] = u/d
      normal[t+1] = v/d
      normal[lower+1] = -v/d
      normal[t+2] = normal[lower+2] = w/d
    }
  }
  if (rim.size) {
    for (const t of rim) normal[t] = normal[t+2] = 0
    for (let k = 0; k < indices.length; k += 6) {
      for (let j = 0; j < 3; j++) {
        const a = 3*indices[k+j], b = 3*indices[k+(j+1)%3]
        if (pos[a+1] || pos[b+1]) continue
        const nx = pos[a+2]-pos[b+2], nz = pos[b]-pos[a]
        const d = Math.hypot(nx, nz) || 1
        for (const t of [a,b]) if (rim.has(t)) {
          normal[t] += nx/d
          normal[t+2] += nz/d
        }
      }
    }
    for (const t of rim) {
      const d = Math.hypot(normal[t], normal[t+2]) || 1
      normal[t] /= d
      normal[t+2] /= d
    }
  }
}

// Finished letters can be shared across frames and repeated glyphs.
// A partially printed letter has a new sealed end on every frame.
export function traceBead(shape, count, finished, cropped) {
  const complete = count >= shape.indices.length
  if (complete && finished.has(shape)) return finished.get(shape)
  const envelope = roundEnvelope(shape, count)
  if (!envelope) return null
  const { pos, normal, indices } = envelope
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  geometry.setIndex(indices)
  if (complete) finished.set(shape, geometry)
  else cropped.push(geometry)
  return geometry
}
