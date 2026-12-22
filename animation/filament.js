import { materialInk } from './ink-color.js'
import * as T from './vendor.js?v=6'
import { penAt } from './sequence.js?v=6'
import { polishedNozzle, polishedSilicone } from './silicone.js?v=2'

// The print jobs use the same optical sizing as the pens. A small specimen
// still has open counters, and the thick tips produce a visible side wall.
const profiles = {
  '0.2 mm': [0.012, 0.007, 0.00034],
  '0.4 mm': [0.024, 0.012, 0.00034],
  '0.8 mm': [0.049, 0.022, 0.0005],
  '1.2 mm': [0.078, 0.032, 0.00075],
  Ribbon: [0.056, 0.01, 0.00075],
}
export function filamentWidth(clip, tool) {
  const [width, , scale] = profiles[tool]
  return width * Math.min(1, (clip.scale || scale) / scale)
}

const plate = 0.326
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// Keep support samples in local buckets, including earlier strokes from
// other shots. A second pass over an existing line stacks on top of it.
// Adjacent samples from the same stroke must not climb up each other.
function supportMap() {
  const grid = new Map()
  const cell = 0.05
  return (p, stroke, s) => {
    const ix = Math.floor(p.x / cell),
      iz = Math.floor(p.z / cell)
    const center = ix * 4096 + iz
    let level = 0
    for (let x = -1; x <= 1; x++) {
      for (let z = -1; z <= 1; z++) {
        const bucket = grid.get(center + x * 4096 + z)
        if (!bucket) continue
        for (const q of bucket) {
          if (q.stroke === stroke && Math.min(s - q.s, stroke.loop - s + q.s) < (p.r + q.r) * 1.65) continue
          const d2 = (p.x - q.x) ** 2 + (p.z - q.z) ** 2
          const limit = q.r + p.r * 0.25
          if (d2 >= limit * limit) continue
          // A crossing in the same hot layer fuses into the first bead.
          // A fresh pass sits on the cooled surface of the previous one.
          const thickness = q.height * (q.stroke.layer === stroke.layer ? 0.34 : 0.94)
          level = Math.max(level, (q.y + thickness) * Math.min(1, (1 - d2 / (limit * limit)) * 1.55))
        }
      }
    }
    p.y = Math.min(0.23, level)
    p.stroke = stroke
    p.s = s
    if (!grid.has(center)) grid.set(center, [])
    const bucket = grid.get(center)
    const last = bucket.at(-1)
    if (last?.stroke !== stroke || s - last.s > p.r * 0.4) bucket.push(p)
  }
}

// Remove redundant samples on straight strokes without losing corners,
// changes of elevation, or the original time of a curve's endpoints.
function simplify(path, error) {
  const out = [path[0]]
  const stack = [[0, path.length - 1]]
  while (stack.length) {
    const [left, right] = stack.pop()
    const a = path[left],
      b = path[right]
    let worst = error * error,
      split
    for (let j = left + 1; j < right; j++) {
      const p = path[j]
      const k = (p.time - a.time) / (b.time - a.time)
      const d2 =
        (a.x + k * (b.x - a.x) - p.x) ** 2 +
        (a.z + k * (b.z - a.z) - p.z) ** 2 +
        (a.y + k * (b.y - a.y) - p.y) ** 2
      if (d2 > worst) {
        split = j
        worst = d2
      }
    }
    if (split) stack.push([split, right], [left, split])
    else out.push(b)
  }
  return out
}

function paths(clip, support, full, emit) {
  let stroke,
    layer,
    s,
    path = [],
    active,
    r,
    height
  const flush = () => {
    if (path.length > 1) {
      // The extruder ramps up to a crossing instead of jumping vertically.
      for (let i = 1; i < path.length; i++) {
        const p = path[i],
          q = path[i - 1]
        p.y = Math.max(p.y, q.y - (p.s - q.s) * 0.56)
      }
      for (let i = path.length - 2; i >= 0; i--) {
        const p = path[i],
          q = path[i + 1]
        p.y = Math.max(p.y, q.y - (q.s - p.s) * 0.56)
      }
      // Round off the shoulders of each ramp. Filtering in both directions
      // keeps the crest of the crossing centered under the nozzle.
      for (const step of [1, -1]) {
        for (let i = step === 1 ? 1 : path.length - 2; i >= 0 && i < path.length; i += step) {
          const p = path[i],
            q = path[i - step]
          p.y += (q.y - p.y) * Math.exp(-Math.abs(q.s - p.s) / (r * 0.6))
        }
      }
      const error = Math.min(full ? 0.00048 : 0.00115, r * 0.16)
      emit(simplify(path, error), active)
    }
    path = []
  }
  const add = (x, z, time) => {
    const p = { x, z, time, r, height, flat: active.tool === 'Ribbon' }
    support(p, stroke, s)
    path.push(p)
  }
  const segment = (a, b) => {
    const pen = penAt(clip, a.time)
    if (!path.length || active !== pen) {
      if (path.length) flush()
      active = pen
      r = filamentWidth(clip, pen.tool) * 0.5
      const profile = profiles[pen.tool]
      height = (2 * r * profile[1]) / profile[0]
      add(a.x, a.z, a.time)
    }
    const d = distance(a, b)
    const count = Math.max(1, Math.ceil(d / Math.min(0.01, r)))
    for (let n = 1; n <= count; n++) {
      const k = n / count
      s += d / count
      add(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, a.time + (b.time - a.time) * k)
    }
  }
  const changes = (clip.shot.changes || []).map((change) => change.at * clip.base)
  let next = 0
  for (let i = 1; i < clip.points.length; i++) {
    let a = clip.points[i - 1]
    const b = clip.points[i]
    if (!b.ink) {
      if (path.length) flush()
      continue
    }
    if (!path.length) {
      if (!layer || layer.index !== b.layer) layer = { index: b.layer }
      // The last and first samples of a closed loop already touch.
      // Keep their seam flush even when the path spans two colors.
      let last = a,
        length = 0
      for (let j = i; clip.points[j]?.ink; j++) {
        length += distance(last, clip.points[j])
        last = clip.points[j]
      }
      stroke = { layer, loop: distance(a, last) < 0.00001 ? length : Infinity }
      s = 0
    }
    // A nozzle or filament change may fall between two path samples.
    while (changes[next] <= a.time + 1e-8) next++
    while (changes[next] < b.time - 1e-8) {
      const time = changes[next++],
        k = (time - a.time) / (b.time - a.time)
      const stop = { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, time }
      segment(a, stop)
      a = stop
    }
    segment(a, b)
  }
  flush()
}

// Elliptical sections for normal nozzles, flattened superellipses for the
// ribbon die. Distinct side normals make the individual layers legible.
function section(sides, flat) {
  const power = flat ? 0.44 : 0.82
  const signed = (a, p) => Math.sign(a) * Math.abs(a) ** p
  return Array.from({ length: sides }, (_, i) => {
    const a = (2 * Math.PI * i) / sides
    const x = Math.cos(a),
      y = Math.sin(a)
    return [signed(x, power), signed(y, power), signed(x, 2 - power), signed(y, 2 - power)]
  })
}
function tangent(a, b) {
  const d = distance(a, b) || 1
  return { x: (b.x - a.x) / d, z: (b.z - a.z) / d, slope: (b.y - a.y) / d, d }
}
function direction(a, b, k) {
  const x = a.x + (b.x - a.x) * k,
    z = a.z + (b.z - a.z) * k
  const length = Math.hypot(x, z) || 1
  return { x: x / length, z: z / length, slope: a.slope + (b.slope - a.slope) * k }
}
function sharp(a, b, r) {
  // Split a turn into overlapping round ends if the inside of a bend
  // would fold through itself. A tight bend needs this even at small angles.
  return a.x * b.x + a.z * b.z < 0.73 || Math.abs(a.x * b.z - a.z * b.x) * r > 0.7 * Math.min(a.d, b.d)
}

function strand(sides) {
  const round = section(sides, false),
    flat = section(sides, true)
  const capSteps = sides / 4
  const vertices = [],
    normals = [],
    triangles = []
  function ring(p, dir, angle = 0, join = true) {
    const r = p.r,
      h = p.height / 2,
      scale = Math.cos(angle),
      end = Math.sin(angle)
    const advance = end * r * (p.flat ? 0.42 : 1)
    const from = vertices.length / 3
    let j = 0
    for (const [x, y, nx, ny] of p.flat ? flat : round) {
      const offset = x * r * scale
      vertices.push(
        p.x + advance * dir.x - offset * dir.z,
        plate + p.y + h * (1 + y * scale),
        p.z + advance * dir.z + offset * dir.x,
      )
      const side = nx * scale,
        up = (ny * scale * r) / h,
        along = end - up * dir.slope
      const magnitude = Math.hypot(side, up, along) || 1
      normals.push(
        (along * dir.x - side * dir.z) / magnitude,
        up / magnitude,
        (along * dir.z + side * dir.x) / magnitude,
      )
      if (join) {
        const a = from + j,
          b = from + ((j + 1) % sides)
        triangles.push(a - sides, a, b, a - sides, b, b - sides)
      }
      j++
    }
  }
  function cap(p, dir, sign) {
    for (let i = 1; i <= capSteps; i++) {
      const angle = ((Math.PI / 2) * (sign < 0 ? i - capSteps - 1 : i)) / capSteps
      ring(p, dir, angle, sign > 0 || i > 1)
    }
  }
  function geometry() {
    const g = new T.BufferGeometry()
    g.userData.refined = true
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    g.setIndex(triangles)
    return g
  }
  function patch(g) {
    const { position, normal } = g.attributes
    position.array.set(vertices)
    normal.array.set(normals)
    position.needsUpdate = normal.needsUpdate = true
    g.computeBoundingSphere()
  }
  return {
    ring,
    cap,
    geometry,
    patch,
    count: () => triangles.length,
    clear() {
      vertices.length = normals.length = triangles.length = 0
    },
  }
}

function search(segments, t) {
  let left = 0,
    right = segments.length
  while (left < right) {
    const i = (left + right) >> 1
    if (segments[i].b.time <= t) left = i + 1
    else right = i
  }
  return left
}

export function filament({ model, detail }) {
  const sides = detail.full ? (detail.sides >= 140 ? 20 : 16) : 8
  const layers = new T.Group()
  model.add(layers)
  const materials = new Map()
  const batches = []
  const tip = strand(sides)
  let timeline,
    origin,
    support,
    live,
    peak,
    compiled = []
  function materialFor({ tool, color }) {
    const polished = polishedNozzle(tool)
    const key = (polished ? 'silicone/' : 'plastic/') + color
    if (!materials.has(key)) {
      materials.set(key, polished
        ? polishedSilicone(materialInk(color))
        : new T.MeshStandardMaterial({ color: materialInk(color), roughness: 0.38, metalness: 0.04 }))
    }
    return materials.get(key)
  }
  function mesh(g, material) {
    const part = new T.Mesh(g, material)
    part.name = 'Filament'
    part.castShadow = part.receiveShadow = true
    layers.add(part)
    return part
  }
  function reset() {
    for (const part of layers.children) part.geometry.dispose()
    for (const mat of materials.values()) mat.dispose()
    layers.clear()
    materials.clear()
    batches.length = 0
    live = null
    support = supportMap()
    peak = 0
    compiled = []
  }
  function build(clip, index) {
    let tube = strand(sides),
      spans = [],
      material
    function flush() {
      if (!spans.length) return
      const part = mesh(tube.geometry(), material)
      batches.push({ index, part, spans })
      tube.clear()
      spans = []
    }
    paths(clip, support, detail.full, (path, pen) => {
      // Changing nozzle can change the finish even with the same pigment.
      const next = materialFor(pen)
      if (material !== next || spans.length > 160) flush()
      material = next
      let start = tangent(path[0], path[1])
      tube.cap(path[0], start, -1)
      tube.ring(path[0], start)
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i],
          c = path[i + 1]
        const incoming = tangent(a, b),
          outgoing = c ? tangent(b, c) : null
        const corner = outgoing && sharp(incoming, outgoing, b.r)
        const dir = !c || corner ? incoming : direction(incoming, outgoing, 0.5)
        const before = tube.count()
        tube.ring(b, dir)
        if (!c || corner) tube.cap(b, dir, 1)
        peak = Math.max(peak, a.y + a.height, b.y + b.height)
        spans.push({ a, b, start, dir, peak, before, after: tube.count() })
        if (corner) {
          tube.cap(b, outgoing, -1)
          tube.ring(b, outgoing)
        }
        start = corner ? outgoing : dir
      }
    })
    flush()
  }

  // Completed rings live in static buffers. Only a short terminal segment
  // is rewritten when the print head falls between the original samples.
  function terminal(span, material, point) {
    const { a, b, start } = span,
      k = (point.time - a.time) / (b.time - a.time)
    const y = a.y + k * (b.y - a.y)
    const end = { ...a, x: point.x, z: point.z, y }
    const dir = direction(start, span.dir, k)
    tip.clear()
    tip.ring(a, start, 0, false)
    tip.ring(end, dir)
    tip.cap(end, dir, 1)
    if (!live) live = mesh(tip.geometry(), material)
    else tip.patch(live.geometry)
    live.material = material
    live.visible = true
    return y + a.height
  }

  return function update(shot, point) {
    const { timeline: next, index, layerStart = 0 } = shot
    if (next !== timeline || layerStart !== origin || compiled[0] !== next.clips[layerStart]) {
      reset()
      timeline = next
      origin = layerStart
    }
    for (let i = layerStart + compiled.length; i <= index; i++) {
      build(next.clips[i], i)
      compiled.push(next.clips[i])
    }
    if (live) live.visible = false
    let previous, following, offset
    for (const { part, spans, index: i } of batches) {
      const t = i < index ? Infinity : i === index ? point.time : -Infinity
      const k = search(spans, t)
      const span = spans[k]
      const active = span && span.a.time <= t
      const count = active ? span.before : k ? spans[k - 1].after : 0
      part.visible = count > 0
      part.geometry.setDrawRange(0, count)
      if (k) previous = spans[k - 1]
      if (i !== index) continue
      if (active) offset = terminal(span, part.material, point)
      else if (span && !following) following = span.a
    }
    if (offset !== undefined) return offset
    // At travel height the nozzle clears the tallest deposit so far,
    // including earlier shots. Follow the lift's easing on the Z axis.
    const clearance = previous?.peak ?? 0
    const points = next.clips[index].points
    const a = points[point.index],
      b = points[point.index + 1]
    const contact = b?.h === 0 ? following : a?.h === 0 ? previous?.b : null
    if (!contact || !b || a.h === b.h) return clearance
    const y = contact.y + contact.height
    return y + ((clearance - y) * point.h) / Math.max(a.h, b.h)
  }
}
