// Sweep a rounded solid through each filled Draft contour. The same ordered
// strips drive both the metering needle and the mesh reveal during playback.
import { strand } from './gel-strand.js'
import { font } from './draft.js'
import { outlines } from './gel-outlines.js'

const forms = new Map()
const bounds = new Map()
export function gelBounds(key, mode = 'solid') {
  if (mode === 'strand') {
    const [x0, z0, x1, z1] = font.bounds[key]
    return [x0 - 85, z0 - 85, x1 + 85, z1 + 85]
  }
  if (!bounds.has(key)) {
    const points = outlines[key].flat()
    const xs = points.map((p) => p[0]),
      zs = points.map((p) => p[1])
    bounds.set(key, [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)])
  }
  return bounds.get(key)
}

function form(key, pitch) {
  const cacheKey = key + '/' + pitch
  if (forms.has(cacheKey)) return forms.get(cacheKey)
  const edges = outlines[key].flatMap((loop) =>
    loop
      .map(([x, z], i) => {
        const [ex, ez] = loop[(i + 1) % loop.length]
        const dx = ex - x,
          dz = ez - z
        return { x, z, dx, dz, length: dx * dx + dz * dz }
      })
      .filter((e) => e.length),
  )
  const [left, back, right, front] = gelBounds(key)
  const cols = Math.ceil((right - left) / pitch) + 3,
    rows = Math.ceil((front - back) / pitch) + 3
  const grid = []
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = left + (i - 1.08) * pitch,
        z = back + (j - 1.08) * pitch
      let dist = Infinity,
        nx = 0,
        nz = 0,
        winding = 0
      for (const e of edges) {
        const px = x - e.x,
          pz = z - e.z
        const crossesRow = pz >= 0 !== pz >= e.dz
        if (crossesRow && px < (pz * e.dx) / e.dz) winding += Math.sign(e.dz)
        const t = Math.max(0, Math.min(1, (px * e.dx + pz * e.dz) / e.length))
        const vx = px - t * e.dx,
          vz = pz - t * e.dz,
          d = vx * vx + vz * vz
        if (d < dist) {
          dist = d
          nx = vx
          nz = vz
        }
      }
      const length = Math.sqrt(dist) || 0.00001
      const sign = winding ? 1 : -1
      grid.push({ x, z, d: length * sign, nx: (nx / length) * sign, nz: (nz / length) * sign })
    }
  // Inflate the two faces like a soft membrane with its rim pinned to the
  // outline. The torsion function gives a circular cross-section in a straight
  // stroke and a smooth crown where strokes join. Interpolate the boundary
  // distance inside each edge cell so a diagonal never inherits the grid.
  const inside = []
  const potential = new Float64Array(grid.length)
  for (let i = 0; i < grid.length; i++) {
    const p = grid[i]
    if (p.d <= 0) continue
    const peers = [i - 1, i + 1, i - cols, i + cols]
    const distances = peers.map((id) => (grid[id].d > 0 ? pitch : (pitch * p.d) / (p.d - grid[id].d)))
    const [l, r, b, f] = distances
    const weights = [2 / (l * (l + r)), 2 / (r * (l + r)), 2 / (b * (b + f)), 2 / (f * (b + f))]
    inside.push({ i, peers, distances, weights, total: weights.reduce((a, b) => a + b) })
    potential[i] = p.d * 30
  }
  for (let pass = 0; pass < 150; pass++) {
    let residual = 0
    for (const { i, peers, weights, total } of inside) {
      let sum = 1
      for (let j = 0; j < 4; j++) sum += weights[j] * potential[peers[j]]
      const delta = sum / total - potential[i]
      potential[i] += 1.45 * delta
      residual = Math.max(residual, Math.abs(delta))
    }
    if (residual < 0.035) break
  }
  for (const { i, peers, distances } of inside) {
    const [l, r, b, f] = distances
    const grad = (a, b, da, db) =>
      (((potential[i] - potential[a]) * db) / da + ((potential[b] - potential[i]) * da) / db) / (da + db)
    const p = grid[i],
      raw = Math.sqrt(2 * Math.max(0, potential[i]))
    const capped = Math.tanh(raw / 85)
    p.y = 85 * capped
    const slope = 1 - capped * capped
    p.nx = grad(peers[0], peers[1], l, r) * slope
    p.nz = grad(peers[2], peers[3], b, f) * slope
    p.ny = raw
  }
  const pos = [],
    normal = [],
    indices = [],
    strips = []
  const edgeCache = new Map(),
    vertexCache = new Map()
  function crossing(a, b) {
    const id = Math.min(a, b) * cols * rows + Math.max(a, b)
    if (edgeCache.has(id)) return edgeCache.get(id)
    const p = grid[a],
      q = grid[b],
      t = p.d / (p.d - q.d)
    const plen = Math.hypot(p.nx, p.nz) || 1,
      qlen = Math.hypot(q.nx, q.nz) || 1
    grid.push({
      x: p.x + (q.x - p.x) * t,
      z: p.z + (q.z - p.z) * t,
      d: 0,
      nx: ((1 - t) * p.nx) / plen + (t * q.nx) / qlen,
      nz: ((1 - t) * p.nz) / plen + (t * q.nz) / qlen,
    })
    const v = grid.length - 1
    edgeCache.set(id, v)
    return v
  }
  function vertex(id, side) {
    const k = 2 * id + Number(side > 0)
    if (vertexCache.has(k)) return vertexCache.get(k)
    const p = grid[id],
      y = p.y || 0
    const n = pos.length / 3
    pos.push(p.x, side * y, p.z)
    const ny = p.ny || 0
    const length = Math.hypot(p.nx, ny, p.nz) || 1
    normal.push(-p.nx / length, (side * ny) / length, -p.nz / length)
    vertexCache.set(k, n)
    return n
  }
  function face(a, b, c) {
    const corners = [a, b, c],
      polygon = []
    for (let i = 0; i < 3; i++) {
      const v = corners[i],
        next = corners[(i + 1) % 3]
      const inside = grid[v].d > 0
      if (inside) polygon.push(v)
      if (inside !== grid[next].d > 0) polygon.push(crossing(v, next))
    }
    for (let i = 1; i + 1 < polygon.length; i++) {
      const [u, v, w] = [polygon[0], polygon[i], polygon[i + 1]]
      indices.push(vertex(u, 1), vertex(v, 1), vertex(w, 1), vertex(w, -1), vertex(v, -1), vertex(u, -1))
    }
  }
  for (let j = 0; j < rows - 1; j++) {
    let run
    for (let n = 0; n < cols - 1; n++) {
      const i = j % 2 ? cols - 2 - n : n,
        a = j * cols + i,
        before = indices.length
      face(a, a + cols, a + 1)
      face(a + 1, a + cols, a + cols + 1)
      if (before === indices.length) {
        run = null
        continue
      }
      if (!run) {
        run = []
        strips.push(run)
      }
      const p = grid[a],
        q = grid[a + cols + 1]
      const y = ((p.y || 0) + (q.y || 0)) / 2
      run.push({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, y, end: indices.length })
    }
  }
  const value = { pos, normal, indices, strips }
  forms.set(cacheKey, value)
  return value
}

export function gelMovement(drawing, step, points, mode, trace) {
  const bodies = []
  for (const glyph of drawing.glyphs || []) {
    const scale = drawing.scale
    const pitch = scale > 0.001 ? 7 : 12
    const solid = mode === 'solid'
    const shape = solid ? form(glyph.key, pitch) : strand(glyph.key, trace)
    const height = solid ? Math.min(scale * 2.45, 0.22 / 85) : Math.min(scale * 1.6, 0.27 / 150)
    const box = font.bounds[glyph.key]
    const centerZ = glyph.z + ((box[1] + box[3]) * scale) / 2
    // Put neighbouring letters on the same rising plane, including multiple
    // lines, while keeping custom tall beds inside the physical bath.
    const slope = (0.34 * height) / scale
    const elevation = solid ? 0.34 : 0.46 - 0.21 * Math.tanh((centerZ * slope) / 0.21)
    const body = { shape, glyph, scale, height, elevation, cuts: [] }
    bodies.push(body)
    for (const strip of shape.strips) {
      for (const [i, p] of strip.entries()) {
        const pos = { x: glyph.x + p.x * scale, z: glyph.z + p.z * scale }
        const tip = points.at(-1),
          distance = Math.hypot(pos.x - tip.x, pos.z - tip.z)
        const h = elevation + p.y * height
        if (!i) step(pos, h + 0.026, 0.003 + distance * 0.32)
        const duration = solid
          ? ((0.002 + (!i ? 0 : distance * 0.72)) * pitch) / 14
          : 0.003 + Math.hypot(distance, h - points.at(-1).h) * 1.6
        step(pos, h, duration, true)
        body.cuts.push({ time: points.at(-1).time, end: p.end })
      }
    }
  }
  return bodies
}
