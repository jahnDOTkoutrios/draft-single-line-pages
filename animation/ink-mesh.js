// The live paper texture changes every frame. In Blender keep one clean
// sheet and reveal only the new strokes or needle contacts on each frame.
import { chiselFootprint, penAt, pens, position, rotaryRail } from './sequence.js?v=28'
import { doublePen, nibOffset, secondInk } from './machines.js?v=35'
import { prepareMarks } from './process.js'
import { inkHex } from './ink-color.js'
import { BufferGeometry, Float32BufferAttribute } from './vendor.js?v=6'

const paths = new WeakMap()
const up = 0.3261 // 10 µm above the paper
const linear = v => v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
const rgb = color => inkHex(color).slice(1).match(/../g).map(c => parseInt(c, 16) / 255)
const mix = (a, b, t) => a + (b - a) * t

// Keep the timing of the source samples as well as the curve. Long straight
// runs can then be reduced to just two cross sections.
function simplify(points, tolerance) {
  const out = [points[0]], stack = [points.length - 1]
  let start = 0
  while (stack.length) {
    const end = stack.at(-1), a = out.at(-1), b = points[end]
    let error = tolerance, split
    for (let i = end - 1; i > start; i--) {
      const p = points[i], t = (p.time - a.time) / (b.time - a.time)
      const d = Math.hypot(mix(a.x, b.x, t) - p.x, mix(a.z, b.z, t) - p.z)
      if (d > error) {
        error = d
        split = i
      }
    }
    if (split) stack.push(split)
    else {
      out.push(b)
      start = stack.pop()
    }
  }
  return out
}

// A sampled bevel can be shorter than the two inside mitres combined.
// Drop the reversed edge from the inset, intersect the next pair of offset
// lines and fan the original centre samples and outside arcs around that
// corner. This keeps both straight runs at full width up to their meeting.
function insideCorners(line, edges) {
  const stack = [], corners = []
  function intersection(before, after) {
    const a = edges[before], b = edges[after]
    const cross = a.x * b.z - a.z * b.x
    const sign = Math.sign(cross)
    if (Math.abs(cross) < 1e-6 || a.x * b.x + a.z * b.z < -0.92) return null
    const p = line[before + 1], q = line[after]
    const x = p.x + sign * a.x * a.r, z = p.z + sign * a.z * a.r
    const t = ((q.x - x) * b.x + (q.z - z) * b.z + sign * b.r) / cross
    // Reject distant mitres at hairpins. Use the bounded join below.
    if (Math.abs(t) > 3 * Math.max(a.r, b.r)) return null
    return { before, after, sign, x: x - t * a.z, z: z + t * a.x }
  }
  for (let i = 1; i < edges.length; i++) {
    let next = intersection(i - 1, i)
    while (next && stack.length) {
      const prev = stack.at(-1)
      if (!prev || prev.sign !== next.sign) break
      const edge = edges[next.before]
      if ((next.x - prev.x) * edge.z >= (next.z - prev.z) * edge.x) break
      const merged = intersection(prev.before, i)
      if (!merged || merged.sign !== next.sign) break
      stack.pop()
      next = merged
    }
    stack.push(next)
  }
  for (const join of stack) {
    if (!join || join.after === join.before + 1) continue
    for (let i = join.before + 1; i <= join.after; i++) {
      // Keep a sliver of travel so the shared edge has nonzero area.
      const k = 0.999 * join.sign
      corners[i] = { x: k * (join.x - line[i].x), z: k * (join.z - line[i].z), join }
    }
  }
  return corners
}

// On the inside of a tight bend the two edge rays may intersect before
// reaching the nominal nib width. Shorten both rays just shy of the crossing
// to keep the ribbon from doubling back and inking a triangle twice.
function trimJoin(a, b, dx, dz, sign) {
  if (a.join && a.join === b.join) return
  const cross = sign * (a.x * b.z - a.z * b.x)
  if (cross <= 0) return
  const u = Math.max(0, Math.min(1, 0.96 * (b.z * dx - b.x * dz) / cross))
  const v = Math.max(0, Math.min(1, 0.96 * (a.z * dx - a.x * dz) / cross))
  a.x *= u
  a.z *= u
  b.x *= v
  b.z *= v
}

function stroke(clip, points, pen) {
  const { tool } = pen
  const radius = pens[tool].width * 0.5 * Math.min(1, (clip.scale || 1) / (tool === 'Jumbo' ? 0.0008 : 0.00037))
  // Scale simplification with the tip. Sub-pixel kinks from sampling a
  // corner can otherwise leave a segment much shorter than the nib.
  const line = simplify(points, radius * 0.008)
  if (tool === 'Broad nib') {
    const blade = chiselFootprint(2 * radius)
    return boundedRun(line, pen, blade.r, blade)
  }
  const sections = []
  function add(p, left, right = { ...left }) {
    const last = sections.at(-1)
    if (last && last.time < p.time) {
      trimJoin(last.left, left, p.x - last.x, p.z - last.z, 1)
      trimJoin(last.right, right, p.x - last.x, p.z - last.z, -1)
    }
    sections.push({ x: p.x, z: p.z, time: p.time, left, right })
  }
  const edges = []
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i]
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz)
    const x = len ? -dz / len : 0, z = len ? dx / len : 0
    const r = tool === 'Pencil' ? radius * 0.9 : radius
    edges.push({ x, z, r, len })
  }
  const corners = insideCorners(line, edges)
  let prev
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], { x, z, r, len } = edges[i - 1]
    if (!len) continue
    if (!prev) add(a, { x: x * r, z: z * r })
    else {
      // Bisect the corner. Limit the inner join on very short segments
      // and use a circular fan on the outside of a sharp turn.
      const cross = prev.x * z - prev.z * x, dot = prev.x * x + prev.z * z
      const k = (prev.r + r) / (2 * Math.max(0.25, 1 + dot))
      const inner = corners[i - 1] ?? { x: (prev.x + x) * k, z: (prev.z + z) * k }
      if (dot > 0.94 && !corners[i - 1]) add(a, inner)
      else {
        const angle = Math.atan2(cross, dot), count = Math.ceil(Math.abs(angle) / 0.3)
        const start = Math.atan2(prev.z, prev.x)
        for (let j = 0; j <= count; j++) {
          const t = j / count, d = start + angle * t, w = mix(prev.r, r, t)
          const outer = { x: Math.cos(d) * w, z: Math.sin(d) * w }
          if (angle > 0) add(a, inner, outer)
          else add(a, outer, inner)
        }
      }
    }
    // Keep a full-width section beyond the reach of either join. Only
    // the inner edge near the bend may narrow, never the whole stroke.
    if (len > 6 * radius) {
      const margin = 3 * radius / len
      const fullWidth = t => {
        add({ x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), time: mix(a.time, b.time, t) }, { x: x * r, z: z * r })
      }
      if (prev) fullWidth(margin)
      if (i < line.length - 1) fullWidth(1 - margin)
    }
    prev = edges[i - 1]
  }
  if (!prev) return null
  add(line.at(-1), { x: prev.x * prev.r, z: prev.z * prev.r })
  const padding = radius + (tool === doublePen ? Math.hypot(nibOffset.x, nibOffset.z) : 0)
  return boundedRun(sections, pen, padding)
}

function boundedRun(sections, pen, padding, blade) {
  const start = sections[0].time, time = sections.at(-1).time
  if (time <= start) return null
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  for (const p of sections) {
    x0 = Math.min(x0, p.x - padding)
    x1 = Math.max(x1, p.x + padding)
    z0 = Math.min(z0, p.z - padding)
    z1 = Math.max(z1, p.z + padding)
  }
  return { sections, pen, start, time, x0, x1, z0, z1, blade }
}

function strokeRuns(clip) {
  const out = []
  for (let i = 1; i < clip.points.length; i++) {
    if (!clip.points[i].ink) continue
    const start = i - 1, pen = penAt(clip, clip.points[start].time)
    while (clip.points[i + 1]?.ink && penAt(clip, clip.points[i].time) === pen) i++
    const run = stroke(clip, clip.points.slice(start, i + 1), pen)
    if (run) out.push(run)
  }
  return out
}

// A tool change can split one ribbon while the other keeps drawing.
// Keep each pen's runs in time order for seeking, but share the same
// overlap calculation so the two tips cannot leave coplanar ink.
function strokes(clip) {
  const rails = clip.rotary ? [-1, 1].map(side => strokeRuns(rotaryRail(clip, side))) : [strokeRuns(clip)]
  const runs = clip.rotary ? rails.flat().sort((a, b) => a.start - b.start) : rails[0]
  let levels = 1
  for (const [i, run] of runs.entries()) {
    // Nearby transparent strokes need enough separation for Cycles to
    // resolve both hits. Distant glyphs can reuse the same height.
    run.level = 0
    for (let j = 0; j < i; j++) {
      const prev = runs[j]
      if (run.x0 > prev.x1 || prev.x0 > run.x1 || run.z0 > prev.z1 || prev.z0 > run.z1) continue
      run.level = Math.max(run.level, prev.level + 1)
    }
    levels = Math.max(levels, run.level + 1)
  }
  // Limit the relief of an entire pass to 32 microns, even on dense lines.
  for (const run of runs) run.spacing = Math.min(0.00008, 0.00032 / levels)
  return rails
}

function after(entries, time) {
  let lo = 0, hi = entries.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (entries[mid].time <= time) lo = mid + 1
    else hi = mid
  }
  return lo
}

// Converting a frame to local pen time can put it a few ulps past a
// corner. Both adjacent frames must use the exact same side of its fan.
function snap(sections, time) {
  const i = after(sections, time + 1e-9)
  return i && Math.abs(sections[i - 1].time - time) <= 1e-9 ? sections[i - 1].time : time
}

function cut(a, b, time) {
  const t = (time - a.time) / (b.time - a.time)
  const lerp = (u, v) => ({ x: mix(u.x, v.x, t), z: mix(u.z, v.z, t) })
  const section = { time, ...lerp(a, b) }
  if (a.left) {
    section.left = lerp(a.left, b.left)
    section.right = lerp(a.right, b.right)
  }
  return section
}

// Lay down the rectangular contact once, then sweep only its advancing
// edges. Adjacent animation frames meet at the same 45° cut, even on curves.
function chiselRibbon(mesh, run, from, to, color) {
  const { sections, blade: { r, s } } = run
  let i = after(sections, from)
  let a = i ? cut(sections[i - 1], sections[i], from) : sections[i++]
  function imprint({ x, z, time }) {
    const y = mesh.y + (time - run.start) * mesh.rise
    const v = mesh.vertex(x + r, y, z - s, color)
    mesh.vertex(x - s, y, z + r, color)
    mesh.vertex(x - r, y, z + s, color)
    mesh.vertex(x + s, y, z - r, color)
    return v
  }
  let v = imprint(a)
  if (from <= run.start) mesh.indices.push(v, v + 2, v + 1, v, v + 3, v + 2)
  for (; i < sections.length && a.time < to; i++) {
    const b = sections[i].time > to ? cut(a, sections[i], to) : sections[i]
    const dx = b.x - a.x, dz = b.z - a.z
    const next = imprint(b)
    function sweep(edge) {
      const j = (edge + 1) % 4
      mesh.indices.push(v + edge, v + j, next + edge, next + edge, v + j, next + j)
    }
    if (Math.abs(dx + dz) > 1e-8) sweep(dx + dz > 0 ? 0 : 2)
    if (Math.abs(dx - dz) > 1e-8) sweep(dx - dz > 0 ? 3 : 1)
    v = next
    a = b
  }
}

function ribbon(mesh, run, from, to, side) {
  const { sections, pen } = run
  from = snap(sections, from)
  to = snap(sections, to)
  if (from >= run.time || to <= run.start || to <= from) return
  const x = side * nibOffset.x, z = side * nibOffset.z
  const color = rgb(side === 1 ? pen.color2 ?? secondInk : pen.color)
  // Approximate the profile of the overlapping transparent dabs in sequence.js.
  const [centre, mid, edge] = [1, 0.7, 0.18].map(coverage =>
    color.map(c => linear((0.08 + 0.84 * c) ** (pens[pen.tool].flow * coverage))))
  if (run.blade) return chiselRibbon(mesh, run, from, to, centre)
  function cap(p, sign) {
    const cx = p.x + x, cz = p.z + z, y = mesh.y + (p.time - run.start) * mesh.rise
    const center = mesh.vertex(cx, y, cz, centre)
    for (let j = 0; j <= 10; j++) {
      const angle = Math.PI * j / 10, c = Math.cos(angle) * sign, s = Math.sin(angle) * sign
      const dx = p.left.x * c + p.left.z * s, dz = p.left.z * c - p.left.x * s
      const i = mesh.vertex(cx + 0.75 * dx, y, cz + 0.75 * dz, mid)
      mesh.vertex(cx + dx, y, cz + dz, edge)
      if (j) mesh.indices.push(center, i - 2, i, i - 2, i - 1, i, i, i - 1, i + 1)
    }
  }
  let last
  function section(p) {
    const cx = p.x + x, cz = p.z + z, y = mesh.y + (p.time - run.start) * mesh.rise
    const i = mesh.vertex(cx - p.right.x, y, cz - p.right.z, edge)
    mesh.vertex(cx - 0.75 * p.right.x, y, cz - 0.75 * p.right.z, mid)
    mesh.vertex(cx, y, cz, centre)
    mesh.vertex(cx + 0.75 * p.left.x, y, cz + 0.75 * p.left.z, mid)
    mesh.vertex(cx + p.left.x, y, cz + p.left.z, edge)
    if (last?.time === p.time) {
      // Only the outside arc advances through a corner.
      if (last.left === p.left) mesh.indices.push(i - 5, i - 4, i, i, i - 4, i + 1, i - 4, i - 3, i + 1)
      else mesh.indices.push(i + 2, i - 2, i + 3, i - 2, i - 1, i + 3, i + 3, i - 1, i + 4)
    } else if (last) {
      for (let v = i; v < i + 4; v++) mesh.indices.push(v - 5, v - 4, v, v, v - 4, v + 1)
    }
    last = p
  }
  // Split the same cross section at consecutive frame times. Capping every
  // frame would make a row of dark dots in a multiplicative ink material.
  let i = after(sections, from)
  if (!i) cap(sections[0], -1)
  else section(cut(sections[i - 1], sections[i], from))
  while (i < sections.length && sections[i].time <= to) section(sections[i++])
  if (i === sections.length) cap(sections.at(-1), 1)
  else if (last.time < to) section(cut(sections[i - 1], sections[i], to))
}

// A stitch lands as the needle reaches the cloth. Arch the strands above
// it, returning both ends below the fabric so there are no open tubes.
function stitch(mesh, { a, b, len, tool, color, w }) {
  if (!len) return
  const dye = rgb(color).map(linear)
  const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len
  const chain = tool === 'Chain', satin = tool === 'Satin'
  const start = tool === 'Running' || tool === 'Fine' ? len * 0.18 : 0
  const steps = chain ? 16 : 4, r = (satin ? 0.31 : 0.5) * w
  const radius = chain ? Math.min(0.48 * len, r) : r
  for (let k = satin ? -2 : 0; k <= (satin ? 2 : 0); k++) {
    let first
    for (let j = 0; j < (chain ? steps : steps + 1); j++) {
      const t = j / steps, angle = 2 * Math.PI * t
      const height = chain ? 1.25 - 0.35 * Math.cos(angle) : 1.45 * Math.sin(t * Math.PI)
      for (let n = 0; n <= 4; n++) {
        const u = -radius * Math.cos(n * Math.PI / 4)
        const x = chain ? 0.56 * len + (0.65 * len - u) * Math.cos(angle) : mix(start, len, t)
        const z = chain ? (1.29 * w - u) * Math.sin(angle) : k * w * 0.49 + u
        const y = mesh.y - 0.00015 + r * height * Math.sin(n * Math.PI / 4)
        const v = mesh.vertex(a.x + x * dx - z * dz, y, a.z + x * dz + z * dx, dye)
        first ??= v
        if (j && n) mesh.indices.push(v - 6, v - 5, v - 1, v - 1, v - 5, v)
        if (chain && j === steps - 1 && n) {
          const end = first + n
          mesh.indices.push(v - 1, v, end - 1, end - 1, v, end)
        }
      }
    }
  }
}

export function inkSheet(timeline, clipIndex) {
  return timeline.clips[clipIndex].layerStart
}

export function inkMeshes(timeline, clipIndex, previousTime, currentTime) {
  const positions = [], colors = [], indices = []
  const mesh = {
    indices,
    vertex(x, y, z, rgb) {
      colors.push(...rgb)
      return positions.push(x, y, z) / 3 - 1
    },
  }
  const first = inkSheet(timeline, clipIndex)
  for (let i = first; i <= clipIndex; i++) {
    const clip = timeline.clips[i]
    if (currentTime < clip.write || (previousTime != null && previousTime >= clip.finish)) continue
    const from = previousTime == null ? -Infinity : position(clip, previousTime).time
    const to = position(clip, currentTime).time
    if (to <= from) continue
    const sewing = clip.machine === 'sewing'
    if (clip.machine !== 'plotter' && !sewing) continue
    // Give each ink pass a few microns of relief. At a self-crossing
    // coplanar transparent faces otherwise produce mottled triangles
    // in Cycles. Use source time so adjacent frames meet exactly.
    mesh.y = up + (i - first) * 0.00001
    if (!paths.has(clip)) paths.set(clip, sewing ? [clip.dabs ?? prepareMarks(clip, penAt)] : strokes(clip))
    for (const marks of paths.get(clip)) for (let j = after(marks, from); j < marks.length; j++) {
      const mark = marks[j]
      if ((mark.start ?? mark.time) > to) break
      if (sewing) {
        stitch(mesh, mark)
        continue
      }
      // Separate successive end caps even when a tool changes at the
      // very same sample, and give the second tip its own surface.
      mesh.y = up + (i - first) * 0.00032 + mark.level * mark.spacing
      mesh.rise = mark.spacing * 0.5 / (mark.time - mark.start)
      if (mark.pen.tool === doublePen) {
        ribbon(mesh, mark, from, to, -1)
        mesh.y += mark.spacing * 0.25
        ribbon(mesh, mark, from, to, 1)
      } else ribbon(mesh, mark, from, to, 0)
    }
  }
  if (!indices.length) return []
  const data = {
    positions: new Float32Array(positions),
    colors: new Float32Array(colors),
    indices: new Uint32Array(indices),
  }
  if (timeline.clips[clipIndex].machine === 'sewing') {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(data.positions, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    data.normals = geometry.attributes.normal.array
  }
  return [data]
}
