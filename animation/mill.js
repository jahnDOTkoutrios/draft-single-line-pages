import * as T from './vendor.js?v=6'

// Stock and tool dimensions in scene units (100 mm per unit). A pass
// specifies an absolute depth below the original face, never an offset
// from the previous pass. Consequently a spring pass removes no extra metal.
const top = 0.326
const radii = { 'End mill': 0.016, 'Fine mill': 0.008, 'Face mill': 0.04, 'Ball nose': 0.025, 'V-bit': 0.026 }
const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, b) => Math.max(0, Math.min(v, b))
function profile(tool, h) {
  const radius = radii[tool]
  // Ordered (distance inside mouth, depth) stations. The thin outer chamfer
  // catches light. Straight flutes leave a floor and a close-to-vertical wall.
  if (tool === 'V-bit')
    return {
      reach: h,
      steps: [
        [0, 0],
        [h, h],
      ],
    }
  if (tool === 'Ball nose') {
    const reach = Math.sqrt(h * (2 * radius - h)),
      steps = []
    const angle = Math.acos(1 - h / radius)
    for (let i = 0; i <= 6; i++) {
      const a = angle * (1 - i / 6)
      steps.push([i ? reach - radius * Math.sin(a) : 0, i ? h - radius * (1 - Math.cos(a)) : 0])
    }
    return { reach, steps }
  }
  const bevel = Math.min(h * 0.18, 0.00085)
  return {
    reach: radius + bevel,
    steps: [
      [0, 0],
      [bevel, bevel],
      [bevel + 0.00028, h - bevel],
      [bevel * 2 + 0.00028, h],
    ],
  }
}

// Split the programmed centreline exactly at each tool change, even when
// the key falls in the middle of a long straight feed. Retractions never cut.
export function sweeps(clip) {
  if (clip.cuts) return clip.cuts
  const { points, base, shot } = clip,
    changes = shot.changes || [],
    out = []
  let index = 0,
    tool = shot.tool
  for (let i = 1; i < points.length; i++) {
    let a = points[i - 1]
    const b = points[i]
    if (!b.ink) continue
    while (index < changes.length && changes[index].at * base <= a.time + 1e-10) tool = changes[index++].tool
    while (index < changes.length && changes[index].at * base < b.time - 1e-10) {
      const time = changes[index].at * base,
        f = (time - a.time) / (b.time - a.time)
      const mid = { time, x: mix(a.x, b.x, f), z: mix(a.z, b.z, f), h: mix(a.h, b.h, f) }
      out.push({ a, b: mid, tool })
      tool = changes[index++].tool
      a = mid
    }
    out.push({ a, b, tool })
  }
  let run = 0
  for (const seg of out) {
    if (seg.a.h >= 0) run = 0
    seg.feed = run
    run += Math.hypot(seg.b.x - seg.a.x, seg.b.z - seg.a.z)
  }
  return (clip.cuts = out)
}

// Each equal-profile pass is the union of the capsules swept by its cutter.
// Find nearest points on segments, not a row of circular impressions.
function sample(field, part, tile, n) {
  const { a, b } = part,
    dx = b.x - a.x,
    dz = b.z - a.z,
    inv = 1 / (dx * dx + dz * dz || 1),
    travel = Math.hypot(dx, dz)
  const { x, z, sx, sz } = tile
  const pad = field.reach + Math.max(sx, sz) * 1.6
  const l = clamp(Math.floor((Math.min(a.x, b.x) - pad - x) / sx), n)
  const r = clamp(Math.ceil((Math.max(a.x, b.x) + pad - x) / sx), n)
  const t = clamp(Math.floor((Math.min(a.z, b.z) - pad - z) / sz), n)
  const bot = clamp(Math.ceil((Math.max(a.z, b.z) + pad - z) / sz), n)
  for (let j = t; j <= bot; j++) {
    const v = z + j * sz - a.z
    for (let i = l, k = j * (n + 1) + i; i <= r; i++, k++) {
      const u = x + i * sx - a.x
      const f = clamp((u * dx + v * dz) * inv, 1)
      const px = u - dx * f,
        pz = v - dz * f
      const d2 = px * px + pz * pz
      if (d2 >= field.d[k]) continue
      field.d[k] = d2
      field.feed[k] = part.feed + f * travel
      field.nx[k] = -px
      field.nz[k] = -pz
    }
  }
}

function fields(tile, n) {
  const byTool = new Map(),
    length = (n + 1) ** 2
  for (const seg of tile.parts) {
    const h = -seg.b.h
    if (h <= 0.000001) continue
    const key = seg.tool + h
    let field = byTool.get(key)
    if (!field) {
      field = {
        ...profile(seg.tool, h),
        h,
        tool: seg.tool,
        d: new Float64Array(length).fill(10),
        feed: new Float32Array(length),
        nx: new Float32Array(length),
        nz: new Float32Array(length),
      }
      byTool.set(key, field)
    }
    sample(field, seg, tile, n)
  }
  const result = [...byTool.values()].sort((a, b) => b.h - a.h)
  for (const g of result)
    for (let k = 0; k < length; k++) {
      const d = Math.sqrt(g.d[k])
      // Coordinate of the trailing flute as it leaves the new floor.
      g.feed[k] -= Math.sqrt(Math.max(0, g.reach * g.reach - d * d))
      g.d[k] = g.reach - d
      g.nx[k] /= d || 1
      g.nz[k] /= d || 1
    }
  return result
}

// Clip a convex patch along a linear contour, keeping both sides. Adjacent
// triangles share identical intersections, including at the tile boundaries.
function divide(poly, value) {
  let a = poly.at(-1),
    v = value(a)
  const lo = [],
    hi = []
  let positive = false
  for (const b of poly) {
    const w = value(b)
    if (w > 0) positive = true
    if ((v < 0 && w > 0) || (v > 0 && w < 0)) {
      const f = v / (v - w)
      const p = { x: mix(a.x, b.x, f), z: mix(a.z, b.z, f), h: mix(a.h, b.h, f) }
      lo.push(p)
      hi.push(p)
    }
    if (w <= 0) lo.push(b)
    if (w >= 0) hi.push(b)
    a = b
    v = w
  }
  return [lo.length >= 3 ? lo : null, hi.length >= 3 && positive ? hi : null]
}

function facet(g, a, b, c) {
  // Local coordinates within one right triangle. a is its right angle.
  const s = g.d[a],
    du = g.d[b] - s,
    dv = g.d[c] - s
  return { g, a, b, c, dist: (p) => s + p.x * du + p.z * dv }
}

// Preserve only the lower envelope of the old surface and the new cutting
// profile. No walls survive inside a crossing, even at different depths.
function carve(patches, face) {
  const { g, dist } = face
  const next = []
  for (const patch of patches) {
    let rest = patch.poly
    if (rest.every((p) => p.h >= g.h - 1e-10)) {
      next.push(patch)
      continue
    }
    for (let j = 0; rest && j <= g.steps.length; j++) {
      const step = g.steps[j]
      let band = rest
      if (step) {
        const split = divide(rest, (p) => dist(p) - step[0])
        band = split[0]
        rest = split[1]
      }
      if (!band) continue
      if (j === 0) {
        next.push({ ...patch, poly: band })
        continue
      }
      const [s, h] = g.steps[j - 1]
      const slope = step ? (step[1] - h) / (step[0] - s) : 0
      const surface = (p) => h + slope * (dist(p) - s)
      const [old, lower] = divide(band, (p) => surface(p) - p.h - 1e-12)
      if (old) next.push({ ...patch, poly: old })
      if (lower) next.push({ poly: lower.map((p) => ({ x: p.x, z: p.z, h: surface(p) })), face, slope })
    }
  }
  return next
}

// Interpolating *unsigned* distance across the middle of a groove
// flattens the apex. Find edges that straddle the centreline and split
// there so the two flanks meet at the requested depth, even off-grid.
function splitFlanks(patches, g, a, b, c, sx, sz) {
  const u = g.reach - g.d[a],
    v = g.reach - g.d[b],
    w = g.reach - g.d[c]
  const opposed = (i, j) => g.nx[i] * g.nx[j] + g.nz[i] * g.nz[j] < -0.6
  const ab = u + v <= sx * 1.001 && opposed(a, b)
  const ac = u + w <= sz * 1.001 && opposed(a, c)
  const bc = v + w <= Math.sqrt(sx * sx + sz * sz) * 1.001 && opposed(b, c)
  if (!ab && !ac && !bc) return null
  const A = ab || ac ? 1 : 0,
    B = ab ? -1 : bc ? (ac ? 1 : -1) : 0,
    C = ac ? -1 : bc ? 1 : 0
  const sum = (p, a, b, c) => (1 - p.x - p.z) * a + p.x * b + p.z * c
  const side = (p) => sum(p, u * A, v * B, w * C)
  const end = (p) => sum(p, A ? 0 : u, B ? 0 : v, C ? 0 : w)
  const split = [[], []]
  for (const patch of patches) {
    const both = divide(patch.poly, side)
    for (let i = 0; i < 2; i++) if (both[i]) split[i].push({ ...patch, poly: both[i] })
  }
  const out = []
  for (let i = 0; i < 2; i++) {
    const sign = i === 0 ? -1 : 1
    const face = {
      g,
      a,
      b,
      c,
      dist: (p) => g.reach - sign * side(p) - end(p),
      signs: [A * sign, B * sign, C * sign],
    }
    out.push(...carve(split[i], face))
  }
  return out
}

function build(tile, n, bed, material, parent) {
  const list = fields(tile, n)
  const pos = [],
    norm = [],
    uv = [],
    ao = [],
    feed = [],
    indices = []
  function vertex(x, z, h, nx, nz, brightness, path = 0) {
    feed.push(path)
    pos.push(x, top - h, z)
    const k = 1 / Math.sqrt(1 + nx * nx + nz * nz)
    norm.push(nx * k, k, nz * k)
    uv.push(x / bed.width + 0.5, z / bed.depth + 0.5)
    ao.push(brightness, brightness, brightness)
  }
  const { x, z, sx, sz } = tile,
    stride = n + 1
  const corner = (x, z) => ({ x, z, h: 0 })
  function quad(i, j, r, bot) {
    const l = x + i * sx,
      t = z + j * sz,
      right = x + r * sx,
      b = z + bot * sz
    const base = pos.length / 3
    vertex(l, t, 0, 0, 0, 1)
    vertex(l, b, 0, 0, 0, 1)
    vertex(right, b, 0, 0, 0, 1)
    vertex(right, t, 0, 0, 0, 1)
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  function triangle(i, j, sign, idx) {
    const a = idx,
      b = idx + sign,
      c = idx + sign * stride
    let patches = [{ poly: [corner(0, 0), corner(0, 1), corner(1, 0)] }]
    for (const g of list) {
      if ((g.tool === 'V-bit' || g.tool === 'Ball nose') && Math.max(g.d[a], g.d[b], g.d[c]) > -sx - sz) {
        const cut = splitFlanks(patches, g, a, b, c, sx, sz)
        if (cut) {
          patches = cut
          continue
        }
      }
      if (g.d[a] <= 0 && g.d[b] <= 0 && g.d[c] <= 0) continue
      patches = carve(patches, facet(g, a, b, c))
    }
    for (const { poly, face, slope } of patches) {
      const base = pos.length / 3
      for (const p of poly) {
        const xx = x + (i + sign * p.x) * sx,
          zz = z + (j + sign * p.z) * sz
        if (!face) {
          vertex(xx, zz, 0, 0, 0, 1)
          continue
        }
        const { g } = face,
          weight = 1 - p.x - p.z
        let gradient = slope
        const reach = face.dist(p)
        if (g.tool === 'Ball nose') {
          const d = Math.max(0, g.reach - reach)
          gradient = d / Math.sqrt(Math.max(0.0000001, 0.025 * 0.025 - d * d))
        }
        const signs = face.signs
        const aa = signs ? weight * (signs[0] || 1) : weight,
          bb = signs ? p.x * (signs[1] || 1) : p.x,
          cc = signs ? p.z * (signs[2] || 1) : p.z
        const nx = (aa * g.nx[a] + bb * g.nx[b] + cc * g.nx[c]) * gradient
        const nz = (aa * g.nz[a] + bb * g.nz[b] + cc * g.nz[c]) * gradient
        const cavity = 1 - 0.6 * Math.min(1, p.h / (0.008 + 0.47 * g.reach))
        const light =
          gradient > 0 ? cavity + 0.14 : Math.max(0.22, cavity - 0.16 * Math.exp(-Math.max(0, reach) / 0.006))
        const path = weight * g.feed[a] + p.x * g.feed[b] + p.z * g.feed[c]
        vertex(xx, zz, p.h, nx, nz, light, path)
      }
      for (let k = 2; k < poly.length; k++) indices.push(base, base + k - 1, base + k)
    }
  }
  // Align both sides of each tile boundary. A single tall quad against
  // many short rows makes subpixel cracks at oblique camera angles.
  if (!list.length) {
    for (let j = 0; j < n; j++) quad(0, j, n, j + 1)
  }
  else
    for (let j = 0; j < n; j++) {
      let start = 0
      for (let i = 0; i < n; i++) {
        const k = i + j * stride
        let touched = false
        for (const g of list)
          if (g.d[k] > 0 || g.d[k + 1] > 0 || g.d[k + stride] > 0 || g.d[k + stride + 1] > 0) {
            touched = true
            break
          }
        if (!touched) continue
        if (i > start) quad(start, j, i, j + 1)
        triangle(i, j, 1, k)
        triangle(i + 1, j + 1, -1, k + stride + 1)
        start = i + 1
      }
      if (start < n) quad(start, j, n, j + 1)
    }
  // Reuse the GPU buffers as the tool advances, growing only a touched tile.
  const count = pos.length / 3
  let mesh = tile.mesh,
    geo = mesh?.geometry
  if (!geo || geo.attributes.position.count < count || geo.index.count < indices.length) {
    geo?.dispose()
    geo = new T.BufferGeometry()
    const capacity = Math.max(4, Math.ceil(count * 1.28))
    for (const key of ['position', 'normal', 'uv', 'color', 'feed']) {
      const dim = key === 'uv' ? 2 : key === 'feed' ? 1 : 3
      geo.setAttribute(
        key,
        new T.Float32BufferAttribute(new Float32Array(capacity * dim), dim).setUsage(T.DynamicDrawUsage),
      )
    }
    geo.setIndex(Array(Math.ceil(indices.length * 1.3)).fill(capacity))
    geo.index.setUsage(T.DynamicDrawUsage)
    if (mesh) mesh.geometry = geo
    else {
      mesh = tile.mesh = new T.Mesh(geo, material)
      mesh.name = 'MachinedPlate'
      mesh.receiveShadow = true
      parent.add(mesh)
    }
  }
  for (const [key, data] of Object.entries({ position: pos, normal: norm, uv, color: ao, feed })) {
    const attr = geo.attributes[key]
    attr.array.set(data)
    attr.needsUpdate = true
  }
  geo.index.array.set(indices)
  geo.index.needsUpdate = true
  geo.userData.vertexCount = count
  geo.setDrawRange(0, indices.length)
  if (!geo.boundingSphere) geo.computeBoundingSphere()
  geo.boundingSphere.center.set(x + (n * sx) / 2, top - 0.0125, z + (n * sz) / 2)
  geo.boundingSphere.radius = Math.hypot((n * sx) / 2, (n * sz) / 2, 0.013)
}

// Brushed rolled stock. Grain is tied to plate coordinates, independent of
// the frame clock, tool path and camera. Each setup uses the same finish.
let stock
function grain(bed, detail) {
  const c = document.createElement('canvas')
  const k = Math.min(950, (detail.bevel > 1 ? 3584 : 2560) / Math.max(bed.width, bed.depth))
  c.width = Math.floor(k * bed.width)
  c.height = Math.floor(k * bed.depth)
  if (stock?.width === c.width && stock.height === c.height) return stock
  const ctx = c.getContext('2d')
  const pixels = ctx.createImageData(c.width, c.height)
  let seed = 8731
  const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5
  for (let y = 0, i = 0; y < c.height; y++) {
    let fine = 0,
      coarse = 0
    const row = noise() * 6
    for (let x = 0; x < c.width; x++) {
      fine = fine * 0.89 + noise() * 6
      coarse = coarse * 0.991 + noise() * 1.04
      const b = 194 + row + fine + coarse + noise() * 4
      pixels.data[i++] = b - 5
      pixels.data[i++] = b
      pixels.data[i++] = b + 5
      pixels.data[i++] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return (stock = c)
}
function aluminium(bed, detail) {
  const map = new T.CanvasTexture(grain(bed, detail))
  map.flipY = false
  map.anisotropy = detail.anisotropy
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshStandardMaterial({ map, vertexColors: true, metalness: 0.58, roughness: 0.355 })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float feed; varying vec2 milled;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n milled=vec2(feed,0.326-position.y);',
      )
    shader.fragmentShader =
      'varying vec2 milled;\n' +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
        #include <roughnessmap_fragment>
        float cut = smoothstep(0., .003, milled.y);
        float phase = milled.x * 880.;
        float resolved = 1. - smoothstep(.7, 3.14, fwidth(phase));
        float ridges = cos(phase) * resolved;
        roughnessFactor = mix(roughnessFactor, .30 + .02 * ridges, cut);
        `,
      ).replace(
        '#include <normal_fragment_maps>',
        `
        #include <normal_fragment_maps>
        // The feed coordinate follows the trailing circular edge of the cutter.
        // Its surface gradient points across each scallop in view space.
        vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
        vec3 acrossX = cross(dy, normal), acrossY = cross(normal, dx);
        vec3 across = acrossX * dFdx(milled.x) + acrossY * dFdy(milled.x);
        across *= sign(dot(dx, acrossX)) / max(length(across), 1.e-12);
        normal = normalize(normal + across * (.07 * ridges * cut));
        `,
      ).replace(
        '#include <opaque_fragment>',
        `
        outgoingLight *= mix(1., .90 + .025 * sin(phase) * resolved, cut);
        #include <opaque_fragment>
        `,
      )
  }
  return mat
}

export function machinePlate({ model, bed, detail }) {
  const material = aluminium(bed, detail)
  const cols = Math.ceil(bed.width / 0.24),
    rows = Math.ceil(bed.depth / 0.24)
  const w = bed.width / cols,
    d = bed.depth / rows
  const qualitySteps = detail.bevel === 0 ? 24 : detail.bevel > 1 ? 48 : 36
  let n = qualitySteps
  const tiles = Array.from({ length: cols * rows }, (_, i) => ({
    x: ((i % cols) - cols / 2) * w,
    z: (Math.floor(i / cols) - rows / 2) * d,
    sx: w / n,
    sz: d / n,
    parts: [],
  }))
  const dirty = new Set(tiles)
  let previous,
    sheet,
    clipIndex,
    offset,
    time = 0
  const live = []
  function append(seg, partial) {
    const { a, b, tool } = seg
    const r = radii[tool] + 0.012
    const l = clamp(Math.floor((Math.min(a.x, b.x) - r + bed.width * 0.5) / w), cols - 1)
    const right = clamp(Math.floor((Math.max(a.x, b.x) + r + bed.width * 0.5) / w), cols - 1)
    const t = clamp(Math.floor((Math.min(a.z, b.z) - r + bed.depth * 0.5) / d), rows - 1)
    const bottom = clamp(Math.floor((Math.max(a.z, b.z) + r + bed.depth * 0.5) / d), rows - 1)
    for (let i = t; i <= bottom; i++)
      for (let j = l; j <= right; j++) {
        const tile = tiles[i * cols + j]
        tile.parts.push(seg)
        dirty.add(tile)
        if (partial) live.push(tile)
      }
  }
  let coarse = false
  function update({ timeline, index, layerStart }, point, quick = false) {
    // Very shallow V engravings need a fine grid to capture the apex.
    if (timeline !== previous || sheet !== layerStart || coarse !== quick) {
      coarse = quick
      let resolution = quick ? (detail.full ? 26 : 20) : qualitySteps
      for (
        let i = layerStart;
        i < timeline.clips.length && (timeline.clips[i].layerStart ?? layerStart) === layerStart;
        i++
      ) {
        const clip = timeline.clips[i]
        const rack = [clip.shot, ...(clip.shot.changes || [])]
        if (rack.some(v => v.tool === 'V-bit')) {
          // A live pass can contain several depths. Preserve shallow grooves
          // even after the operator switches to a deeper cut.
          for (const { b, tool } of sweeps(clip))
            if (tool === 'V-bit')
              resolution = Math.max(resolution, Math.ceil(24 / Math.max(0.3, -b.h * 100)))
        }
        if (rack.some(v => v.tool === 'Fine mill')) resolution = Math.max(resolution, 28)
      }
      if (resolution !== n) {
        n = resolution
        for (const tile of tiles) {
          tile.sx = w / n
          tile.sz = d / n
        }
        previous = null
      }
    }
    if (previous === timeline && clipIndex === index && point.time === time && sheet === layerStart) return
    for (const tile of live) {
      tile.parts.pop()
      dirty.add(tile)
    }
    live.length = 0
    if (
      previous !== timeline ||
      sheet !== layerStart ||
      index < clipIndex ||
      (index === clipIndex && point.time < time)
    ) {
      for (const tile of tiles)
        if (tile.parts.length) {
          tile.parts.length = 0
          dirty.add(tile)
        }
      previous = timeline
      sheet = clipIndex = layerStart
      offset = 0
    }
    for (; clipIndex <= index; clipIndex++) {
      const cuts = sweeps(timeline.clips[clipIndex])
      const t = clipIndex === index ? point.time : Infinity
      while (offset < cuts.length && cuts[offset].b.time <= t + 1e-10) append(cuts[offset++], false)
      if (clipIndex === index) {
        const cut = cuts[offset]
        if (cut && t > cut.a.time) {
          const { a, b, tool } = cut
          const f = clamp((t - a.time) / (b.time - a.time), 1)
          append(
            { a, b: { x: mix(a.x, b.x, f), z: mix(a.z, b.z, f), h: mix(a.h, b.h, f) }, tool, feed: cut.feed },
            true,
          )
        }
        break
      }
      offset = 0
    }
    for (const tile of dirty) build(tile, n, bed, material, model)
    dirty.clear()
    time = point.time
  }
  // All tiles share one material, including tiles built later during a cut.
  update.material = material
  return update
}
