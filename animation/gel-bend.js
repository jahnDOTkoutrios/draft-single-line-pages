// Leave 2 mm of cover under the surface of the 96 mm bath.
const maxHeight = 0.94

// The needle approaches from above. Keep just the upper surface of earlier
// deposits, at half-millimetre spacing on A4. No work occurs during playback.
export function gelBath(bed) {
  const pitch = Math.max(0.005, bed.width / 800, bed.depth / 800)
  const cols = Math.ceil(bed.width / pitch) + 2,
    rows = Math.ceil(bed.depth / pitch) + 2
  const surface = new Float32Array(cols * rows)
  const X = (x) => cols / 2 + x / pitch,
    Z = (z) => rows / 2 + z / pitch
  let peak = 0

  // Stamp the top hemisphere of each printed sample, including the rounded
  // end of a stopped print. For an incoming bead, sweep the lower hemisphere
  // against the same surface to find the required centre height.
  function sphere(x, z, radius, deposit) {
    const u = X(x),
      v = Z(z),
      r = radius / pitch
    let support = 0
    for (let j = Math.max(0, Math.ceil(v - r)); j <= Math.min(rows - 1, v + r); j++) {
      const span = r * r - (j - v) ** 2,
        half = Math.sqrt(Math.max(0, span))
      for (let i = Math.max(0, Math.ceil(u - half)); i <= Math.min(cols - 1, u + half); i++) {
        const index = j * cols + i
        if (!deposit && !surface[index]) continue
        const rise = pitch * Math.sqrt(Math.max(0, span - (i - u) ** 2))
        if (deposit) surface[index] = Math.max(surface[index], deposit + rise)
        else support = Math.max(support, surface[index] + rise)
      }
    }
    // Preserve the crown even when a fine stroke falls between samples.
    const index = Math.round(v) * cols + Math.round(u)
    if (deposit) {
      surface[index] = Math.max(surface[index], deposit + radius)
      peak = Math.max(peak, deposit + radius)
    } else if (surface[index]) support = Math.max(support, surface[index] + radius)
    return support
  }

  // Other nozzles can leave wide faces, holes and vertical walls. Project
  // the visible triangles, never the glyph's bounding rectangle.
  function project({ shape, glyph, scale, height, elevation }, end) {
    const { indices, pos } = shape
    const sx = X(glyph.x),
      sz = Z(glyph.z),
      k = scale / pitch
    function mark(x, z, y) {
      if (x < 0 || z < 0 || x >= cols || z >= rows) return
      const cell = z * cols + x
      const h = elevation + height * y
      if (surface[cell] < h) surface[cell] = h
      peak = Math.max(peak, h)
    }
    for (let t = 0; t < end; t += 3) {
      const a = 3 * indices[t],
        b = 3 * indices[t + 1],
        c = 3 * indices[t + 2]
      const x = sx + k * pos[a],
        z = sz + k * pos[a + 2],
        y = pos[a + 1]
      const bx = sx + k * pos[b],
        bz = sz + k * pos[b + 2],
        by = pos[b + 1]
      const cx = sx + k * pos[c],
        cz = sz + k * pos[c + 2],
        cy = pos[c + 1]
      mark(Math.round(x), Math.round(z), y)
      mark(Math.round(bx), Math.round(bz), by)
      mark(Math.round(cx), Math.round(cz), cy)
      const dx = bx - x,
        dz = bz - z,
        ex = cx - x,
        ez = cz - z
      const det = dx * ez - ex * dz
      if (Math.abs(det) < 1e-10) continue
      const first = Math.ceil(Math.min(x, bx, cx)),
        last = Math.max(x, bx, cx)
      const back = Math.ceil(Math.min(z, bz, cz)),
        front = Math.max(z, bz, cz)
      for (let j = back; j <= front; j++)
        for (let i = first; i <= last; i++) {
          const u = ((i - x) * ez - (j - z) * ex) / det
          const v = ((j - z) * dx - (i - x) * dz) / det
          if (u >= 0 && v >= 0 && u + v <= 1) mark(i, j, y + u * (by - y) + v * (cy - y))
        }
    }
  }

  function add(clip) {
    const stop = clip.points.at(-1).time
    for (const body of clip.bodies) {
      const last = body.cuts.findLastIndex((cut) => cut.time <= stop + 1e-8)
      if (last < 0) continue
      if (!body.bead) {
        project(body, body.cuts[last].end)
        continue
      }
      const { shape, scale, glyph, elevation } = body
      let i = 0
      for (const strip of shape.strips) {
        for (const p of strip) {
          if (i++ > last) break
          sphere(glyph.x + p.x * scale, glyph.z + p.z * scale, p.radius * scale, elevation + p.y * scale)
        }
        if (i > last) break
      }
    }
  }
  return {
    add,
    support: sphere,
    get peak() {
      return peak
    },
  }
}

// Fit a soft shoulder on each side of an obstacle. Sample spacing is uniform
// along each Draft stroke. A second, shorter filter rounds off the valleys
// between adjacent crossings, with the original contact heights as a floor.
function ease(strip, lift, radius, max) {
  const n = strip.length - 1
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const length = strip.reduce((s, p, i) => (i ? s + gap(p, strip[i - 1]) : 0), 0)
  if (!length) return
  const loop = gap(strip[0], strip[n]) < 1
  const index = (i) => (loop ? (i + n) % n : Math.max(0, Math.min(n, i)))
  const span = Math.ceil((Math.max(3.6 * radius, 1.65 * max) * n) / length)
  const flank = new Float64Array(n + 1)
  for (let d = 0; d <= Math.min(span, n); d++) {
    const weight = 0.5 + 0.5 * Math.cos((Math.PI * d) / span)
    for (let i = 0; i <= n; i++)
      flank[i] = Math.max(flank[i], weight * Math.max(lift[index(i - d)], lift[index(i + d)]))
  }
  const width = Math.min(n, Math.ceil(span / 3))
  for (let i = 0; i <= n; i++) {
    let sum = 0
    for (let d = -width; d <= width; d++) sum += flank[index(i + d)] * (width + 1 - Math.abs(d))
    lift[i] = Math.max(lift[i], sum / (width + 1) ** 2)
  }
}

// Use font units here so the exact same heights drive the mesh and toolpath.
// Null leaves the cached flat glyph untouched. A failed fit rejects the pass
// before printing any letters, rather than clipping the top of the bead.
export function bend(body, bath) {
  const { scale, glyph, shape, elevation, bead } = body
  const lifts = []
  let raised = false
  for (const strip of shape.strips) {
    let max = 0
    const lift = strip.map((p) => {
      const h = bath.support(glyph.x + scale * p.x, glyph.z + scale * p.z, bead)
      const rise = Math.max(0, (h - elevation) / scale)
      max = Math.max(max, rise)
      return rise
    })
    if (max) {
      if (elevation + max * scale + bead > maxHeight) return { full: true }
      ease(strip, lift, bead / scale, max)
      raised = true
    }
    lifts.push(...lift)
  }
  return raised ? { lifts } : null
}
