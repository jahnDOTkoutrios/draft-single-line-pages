// Sweep a rounded solid through each filled Draft contour. The same ordered
// strips drive both the metering needle and the mesh reveal during playback.
import { strand } from './gel-strand.js'
import { font } from './draft.js'
import { outlines } from './gel-outlines.js'
import { defaultGelForm, gelProfiles, gelValue, wholeText } from './gel-profiles.js?v=2'
import { sweep, swept, sweepBounds } from './gel-sweep.js?v=2'

const forms = new Map()
const bounds = new Map()

// The round nozzle deposits a circular bead along the original centreline.
// Thickness is relative to type size, so resizing text also scales the nozzle.
const beadRadius = (thickness) => (56 * thickness) / 100
const gridPitch = scale => (scale > 0.001 ? 7 : 12)
export function gelBounds(key, mode = defaultGelForm, amount = gelProfiles[mode].setting?.value) {
  if (wholeText(mode)) return gelBounds(key, 'solid')
  if (swept(mode)) {
    const id = key + '/' + mode + '/' + amount
    if (!bounds.has(id)) bounds.set(id, sweepBounds(gelBounds(key, 'solid'), outlines[key], mode, amount))
    return bounds.get(id)
  }
  if (mode !== 'solid') {
    const radius = mode === 'strand' ? 85 : beadRadius(amount)
    const [x0, z0, x1, z1] = font.bounds[key]
    return [x0 - radius, z0 - radius, x1 + radius, z1 + radius]
  }
  if (!bounds.has(key)) {
    const points = outlines[key].flat()
    const xs = points.map((p) => p[0]),
      zs = points.map((p) => p[1])
    bounds.set(key, [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)])
  }
  return bounds.get(key)
}

// Expand only the side bearings that a rotating letter actually uses.
// Adjacent sweeps must not fuse at the foot of a pair like "MW".
export function gelSpacing(mode, left, cursor, right) {
  return mode === 'twist' ? Math.max(cursor, right + 26 - left) : cursor
}

function solidField(key, pitch) {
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
  const [left, back, right, front] = gelBounds(key, 'solid')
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
  return { grid, cols, rows }
}

// Small, overlapping sweeps keep a crossing that comes later in a glyph
// from cutting a hole in the previously deposited stroke. Neighbouring
// runs share their endpoint and use a common grid and radius there.
function roundField(strip, pitch) {
  const radius = beadRadius(gelProfiles.round.setting.max)
  const xs = strip.map(p => p.x), zs = strip.map(p => p.z)
  const left = Math.floor((Math.min(...xs) - radius) / pitch) * pitch
  const back = Math.floor((Math.min(...zs) - radius) / pitch) * pitch
  const right = Math.max(...xs) + radius, front = Math.max(...zs) + radius
  const cols = Math.ceil((right - left) / pitch) + 3
  const rows = Math.ceil((front - back) / pitch) + 3
  const startX = left - 1.08 * pitch,
    startZ = back - 1.08 * pitch
  const grid = Array.from({ length: cols * rows }, (_, i) => ({
    x: startX + (i % cols) * pitch,
    z: startZ + Math.floor(i / cols) * pitch,
    distance: Infinity,
    owner: null,
  }))
  const reach = radius + pitch * 3
  for (let i = 1; i < strip.length; i++) {
    const a = strip[i - 1],
      b = strip[i]
    const dx = b.x - a.x,
      dz = b.z - a.z
    const length2 = dx * dx + dz * dz
    const minX = Math.max(0, Math.floor((a.x - reach - startX) / pitch))
    const maxX = Math.min(cols - 1, Math.ceil((a.x + reach - startX) / pitch))
    const minZ = Math.max(0, Math.floor((a.z - reach - startZ) / pitch))
    const maxZ = Math.min(rows - 1, Math.ceil((a.z + reach - startZ) / pitch))
    for (let j = minZ; j <= maxZ; j++)
      for (let k = minX; k <= maxX; k++) {
        const cell = grid[j * cols + k]
        const x = cell.x - a.x,
          z = cell.z - a.z
        const t = Math.max(0, Math.min(1, (x * dx + z * dz) / (length2 || 1)))
        const vx = t * dx - x,
          vz = t * dz - z
        const r = a.radius + (b.radius - a.radius) * t
        const distance = vx * vx + vz * vz + (radius * radius - r * r)
        if (distance >= cell.distance) continue
        cell.distance = distance
        cell.nx = vx
        cell.nz = vz
        cell.owner = t < 0.5 ? a : b
      }
  }
  for (let i = 0; i < grid.length; i++) {
    const p = grid[i]
    p.d = radius - Math.sqrt(Math.max(0, p.distance))
    if (p.d <= 0) continue
    p.y = p.ny = Math.sqrt(radius * radius - p.distance)
    p.nx = (grid[i - 1].distance - grid[i + 1].distance) / (4 * pitch)
    p.nz = (grid[i - cols].distance - grid[i + cols].distance) / (4 * pitch)
  }
  return { grid, cols, rows }
}

function form(key, pitch, mode, thickness, trace, radii) {
  if (mode === 'strand') return strand(key, trace)
  const round = mode === 'round'
  const cacheKey = [key, pitch, mode, round ? thickness : 0].join('/')
  if (!radii && forms.has(cacheKey)) return forms.get(cacheKey)
  const value = { pos: [], normal: [], indices: [], strips: [] }
  if (round) {
    let index = 0
    for (const path of font.strokes[key]) {
      const strip = trace(path).map(p => ({
        x: p.x, z: p.y, y: 0, faces: [], radius: radii ? radii[index++] : beadRadius(thickness),
      }))
      // trace() samples every five font units. Cap each run separately
      // but keep a single uninterrupted motion and time for each sample.
      for (let i = 0; i < strip.length - 1; i += 64)
        meshField(roundField(strip.slice(i, i + 65), pitch), value, true)
      for (const p of strip) {
        for (const index of p.faces) value.indices.push(index)
        p.end = value.indices.length
        delete p.faces
      }
      value.strips.push(strip)
    }
  } else meshField(solidField(key, pitch), value, false)
  if (radii) return value
  // Thickness previews can generate many variants. Active clips retain
  // their own references after a shape leaves the cache.
  if (forms.size >= 64) forms.delete(forms.keys().next().value)
  forms.set(cacheKey, value)
  return value
}

function meshField({ grid, cols, rows }, { pos, normal, indices, strips }, round) {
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
    let target = indices
    for (let i = 0; i < 3; i++) {
      const v = corners[i],
        next = corners[(i + 1) % 3]
      const inside = grid[v].d > 0
      if (inside) {
        if (round && target === indices) target = grid[v].owner.faces
        polygon.push(v)
      }
      if (inside !== grid[next].d > 0) polygon.push(crossing(v, next))
    }
    for (let i = 1; i + 1 < polygon.length; i++) {
      const [u, v, w] = [polygon[0], polygon[i], polygon[i + 1]]
      target.push(vertex(u, 1), vertex(v, 1), vertex(w, 1), vertex(w, -1), vertex(v, -1), vertex(u, -1))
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
      if (round) continue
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
}

// A live width change leaves the needle path and its timestamps intact.
// Leave the section at the needle and its immediate normal samples alone,
// then blend to the new diameter over fresh material. The radii belong to
// this occurrence of the glyph, never the shared shape cache.
export function changeBead(body, time, thickness, trace) {
  const { cuts, scale, glyph } = body
  const start = cuts.findIndex(cut => cut.time > time)
  if (start < 0) return body
  const radii = body.radii?.slice() ?? new Float64Array(cuts.length).fill(body.bead / scale)
  const initial = radii[Math.max(0, start - 1)]
  const target = beadRadius(thickness)
  for (let i = start; i < cuts.length; i++) {
    const t = Math.min(1, Math.max(0, i - start - 3) / 18)
    radii[i] = initial + (target - initial) * t * t * (3 - 2 * t)
  }
  const pitch = gridPitch(scale)
  const shape = form(glyph.key, pitch, 'round', thickness, trace, radii)
  const next = []
  for (const strip of shape.strips)
    for (const p of strip) next.push({ time: cuts[next.length].time, end: p.end })
  return { ...body, shape, cuts: next, radii }
}

const sweeps = new Map()
export const sweepCacheSize = 24
function sweptForm(key, pitch, mode, value, frame) {
  const id = [key, pitch, mode, value, frame].join('/')
  if (!sweeps.has(id)) {
    const cap = form(key, pitch, 'solid')
    const shape = sweep(cap, frame ?? gelBounds(key, 'solid'), mode, value)
    if (sweeps.size >= sweepCacheSize) sweeps.delete(sweeps.keys().next().value)
    sweeps.set(id, shape)
  }
  return sweeps.get(id)
}

// A shape is independent of bed position, ink and playback. It can be
// prepared before Play without committing any part of the needle path.
export function gelShape(key, scale, shot, trace, frame) {
  const mode = shot.gelForm ?? defaultGelForm
  const amount = gelValue(shot)
  const pitch = gridPitch(scale)
  return swept(mode) ? sweptForm(key, pitch, mode, amount, frame) : form(key, pitch, mode, amount, trace)
}

// Express one common text frame in each glyph's local font units. Repeated
// letters share the original cap but can travel very different distances.
export function textFrames(glyphs, scale, mode) {
  if (!wholeText(mode) || !glyphs.length) return null
  let left = Infinity, back = Infinity, right = -Infinity, front = -Infinity
  for (const { key, x, z } of glyphs) {
    const [l, b, r, f] = gelBounds(key, 'solid')
    left = Math.min(left, x + l * scale)
    back = Math.min(back, z + b * scale)
    right = Math.max(right, x + r * scale)
    front = Math.max(front, z + f * scale)
  }
  return glyphs.map(({ x, z }) =>
    [left - x, back - z, right - x, front - z].map(n => Math.round(n / scale * 1e5) / 1e5))
}

// Keep each letter's own cut offsets for the renderer, but visit every
// letter in a layer before raising or turning the tool for the next one.
function* passes(bodies, together) {
  const layers = together && bodies.length ? bodies[0].shape.courses + 1 : 1
  for (let layer = 0; layer < layers; layer++) {
    for (const body of bodies) {
      const { strips } = body.shape
      const count = strips.length / layers
      for (let i = 0; i < count; i++) {
        const pass = layer * count + i
        yield { body, pass, strip: strips[pass], first: i === 0 }
      }
    }
  }
}

export function gelMovement(drawing, step, points, shot, trace) {
  const mode = shot.gelForm ?? defaultGelForm
  const amount = gelValue(shot)
  const bodies = []
  const scale = drawing.scale
  const pitch = gridPitch(scale)
  const bead = mode === 'round' ? beadRadius(amount) * scale : 0
  const glyphs = drawing.glyphs || []
  const frames = textFrames(glyphs, scale, mode)
  const shapes = glyphs.map(({ key }, i) => gelShape(key, scale, shot, trace, frames?.[i]))
  // Use one vertical scale across a whole line, even in a shallow bath.
  const extent = shapes.reduce((max, shape) => Math.max(max, shape.extent || 0), 0)
  for (const [g, glyph] of glyphs.entries()) {
    const shape = shapes[g]
    let height = scale,
      elevation = 0.46
    if (swept(mode)) {
      height = Math.min(scale, 0.41 / extent)
    } else if (mode === 'solid') {
      height = Math.min(scale * 2.45, 0.22 / 85)
      elevation = 0.34
    } else if (mode === 'strand') {
      // Only the sculpted profile rises across the bath. Limit the slope
      // on tall beds so the strand stays submerged.
      height = Math.min(scale * 1.6, 0.27 / 150)
      const box = font.bounds[glyph.key]
      const centerZ = glyph.z + ((box[1] + box[3]) * scale) / 2
      elevation -= 0.21 * Math.tanh((centerZ * 0.34 * height) / (scale * 0.21))
    }
    const body = { shape, glyph, scale, height, elevation, bead, cuts: [] }
    bodies.push(body)
    if (mode === 'extrude' || frames) body.layers = []
  }
  let highest = 0
  for (const { body, pass, strip, first } of passes(bodies, !!frames)) {
    const { glyph, shape, elevation, height } = body
    body.start ??= points.length - 1
    if (body.layers && pass % (shape.strips.length / (shape.courses + 1)) === 0)
      body.layers.push(points.length)
    for (const [i, p] of strip.entries()) {
      const pos = { x: glyph.x + p.x * scale, z: glyph.z + p.z * scale }
      const tip = points.at(-1),
        distance = Math.hypot(pos.x - tip.x, pos.z - tip.z)
      const h = elevation + p.y * height
      if (swept(mode)) {
        if (!i) {
          // Crossing other letters can require more lift than moving between
          // two contours of the same letter, especially on an inclined layer.
          const clear = frames && first
            ? Math.max(tip.h, Math.max(h, highest) + 0.02)
            : pass ? Math.max(h, tip.h) + 0.02 : Math.max(tip.h, elevation + extent * height + 0.045)
          step(tip, clear, (clear - tip.h) * 0.32, false, tip.roll)
          step(pos, clear, 0.015 + distance * 0.23, false, p.roll)
          step(pos, h, 0.018 + (clear - h) * 0.32, false, p.roll)
        } else {
          highest = Math.max(highest, h)
          const travel = Math.hypot(distance, h - tip.h)
          step(pos, h, 0.00015 + (travel * 1.35) / (shape.courses + 1), true, p.roll)
          body.inkStart ??= points.at(-2).time
          body.cuts.push({ time: points.at(-1).time, end: p.end })
        }
        continue
      }
      if (!i && bead) {
        const clearance = h + bead + 0.06
        if (tip.h < clearance) step(tip, clearance, (clearance - tip.h) * 0.45)
        step(pos, Math.max(clearance, tip.h), 0.025 + distance * 0.36)
        step(pos, h, 0.06 + (points.at(-1).h - h) * 0.52)
      } else if (!i) step(pos, h + 0.026, 0.003 + distance * 0.32)
      let duration
      if (bead) duration = i ? 0.001 + distance * 1.35 : 0.015
      else if (mode === 'solid') duration = ((0.002 + (i ? distance * 0.72 : 0)) * pitch) / 14
      else duration = 0.003 + Math.hypot(distance, h - points.at(-1).h) * 1.6
      step(pos, h, duration, true)
      body.inkStart ??= points.at(-2).time
      body.cuts.push({ time: points.at(-1).time, end: p.end })
    }
  }
  return bodies
}
