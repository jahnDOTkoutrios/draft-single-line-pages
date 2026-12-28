import { presetMotion } from './rig-presets.js'
import { machines, machineOf, gelParkHeight, readTool, millDepth, doublePen, nibOffset, secondInk } from './machines.js?v=36'
import { markSurface, prepareMarks, drawMark } from './process.js'
import { gelBounds, gelMovement, gelSpacing } from './gel-print.js?v=9'
import { defaultGelForm, gelValue } from './gel-profiles.js?v=3'
import { gelBath } from './gel-bend.js'
import { swept, textFootprint } from './gel-sweep.js?v=2'
import { inkChannels } from './ink-color.js'
import { font } from './draft.js'

export const pens = {
  Fineliner: { width: 0.016, flow: 0.98, bleed: 0.9 },
  [doublePen]: { width: 0.016, flow: 0.98, bleed: 0.9 },
  Pencil: { width: 0.012, flow: 0.73, bleed: 0 },
  'Broad nib': { width: 0.031, thickness: 0.27, flow: 1, bleed: 0 },
  Marker: { width: 0.036, flow: 0.82, bleed: 0.58 },
  Jumbo: { width: 0.127, flow: 0.96, bleed: 0.48 },
}

export const ratios = {
  '16:9': [16, 9],
  '9:16': [9, 16],
  '1:1': [1, 1],
  '4:5': [4, 5],
  '3:2': [3, 2],
  A4: [297, 210],
}
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

export function sheet(project) {
  if (project.bed === 'Custom') {
    return { width: (project.width - 123) / 100, depth: (project.depth - 90) / 100 }
  }
  const [a, b] = ratios[project.bed === 'Auto' ? project.ratio : project.bed]
  return { width: 2.1 * Math.max(1, a / b), depth: 2.1 * Math.max(1, b / a) }
}

const cache = new Map()
export function trace(path) {
  if (cache.has(path)) return cache.get(path)
  const curve = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  curve.setAttribute('d', path)
  const length = curve.getTotalLength()
  const count = Math.max(2, Math.ceil(length / 5))
  const points = Array.from({ length: count + 1 }, (_, i) => curve.getPointAtLength((length * i) / count))
  cache.set(path, points)
  return points
}

function lettering(shot, bed) {
  const aliases = { '‘': "'", '⌀': 'Ø', '−': '-' }
  const missing = new Set()
  const lines = shot.text.normalize('NFC').replace(/\r/g, '').split('\n')
  const rows = []
  let top = Infinity,
    bottom = -Infinity,
    width = 0
  const gel = shot.machine === 'gel'
  const amount = gel ? gelValue(shot) : 0
  let lastBottom = -Infinity
  for (const [index, line] of lines.entries()) {
    let left = Infinity,
      right = -Infinity,
      cursor = 0
    const glyphs = []
    let baseline = index * 950
    let lineTop = Infinity, lineBottom = -Infinity
    for (const letter of line) {
      const char = aliases[letter] ?? letter
      if (char === ' ' || !Object.hasOwn(font.strokes, char)) {
        if (char !== ' ') missing.add(letter)
        cursor += 630
        continue
      }
      const key =
        shot.alternate && font.strokes[char + '.' + shot.alternate] ? char + '.' + shot.alternate : char
      const [x0, y0, x1, y1] = gel ? gelBounds(key, shot.gelForm, amount) : font.bounds[key]
      if (gel) cursor = gelSpacing(shot.gelForm, x0, cursor, right)
      left = Math.min(left, cursor + x0)
      right = Math.max(right, cursor + x1)
      lineTop = Math.min(lineTop, y0)
      lineBottom = Math.max(lineBottom, y1)
      glyphs.push({ key, cursor })
      cursor += font.advance[char] ?? 630
    }
    if (!glyphs.length) continue
    if (gel && swept(shot.gelForm) && shot.gelForm !== 'extrude')
      baseline = Math.max(baseline, lastBottom + 40 - lineTop)
    lastBottom = baseline + lineBottom
    top = Math.min(top, baseline + lineTop)
    bottom = Math.max(bottom, lastBottom)
    width = Math.max(width, right - left)
    rows.push({ glyphs, center: (left + right) / 2, baseline })
  }
  const paths = [], solidGlyphs = []
  if (!rows.length) return { paths, missing }
  const availW = bed.width - 0.24,
    availH = bed.depth - 0.7
  const box = textFootprint(width, bottom - top, gel ? shot.gelForm : null, amount)
  const scale =
    (Math.min(availW / Math.max(1, box.width), availH / Math.max(1, box.height), 0.0033) * shot.size) / 100
  const midX = (availW - box.width * scale) * (shot.x / 100 - 0.5)
  const pad = (box.height - (bottom - top)) / 2
  const startZ = -bed.depth / 2 + 0.51 + ((availH - box.height * scale) * shot.y) / 100 + pad * scale
  for (const { glyphs, center, baseline } of rows) {
    for (const { key, cursor } of glyphs) {
      if (shot.machine === 'gel') {
        solidGlyphs.push({ key, x: midX+(cursor-center)*scale, z: startZ+(baseline-top)*scale })
        continue
      }
      for (const path of font.strokes[key]) {
        paths.push(
          trace(path).map((p) => ({
            x: midX + (p.x + cursor - center) * scale,
            z: startZ + (p.y + baseline - top) * scale,
          })),
        )
      }
    }
  }
  return { paths, missing, scale, glyphs: solidGlyphs }
}

const lift = 0.048
// Evenly space needle contacts, including the closing stitch.
function stations(path, pitch) {
  const sums = [0]
  for (let i = 1; i < path.length; i++)
    sums.push(sums.at(-1) + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z))
  const length = sums.at(-1)
  if (length < 0.00001) return [path[0]]
  const closed = Math.hypot(path.at(-1).x - path[0].x, path.at(-1).z - path[0].z) < pitch * 0.4
  const n = Math.max(closed ? 4 : 1, Math.min(4096, Math.round(length / pitch)))
  const out = []
  for (let j = 0, i = 1; j <= n; j++) {
    const at = (j * length) / n
    while (i < sums.length - 1 && sums[i] < at) i++
    const a = path[i - 1],
      b = path[i],
      k = (at - sums[i - 1]) / (sums[i] - sums[i - 1] || 1)
    out.push({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k })
  }
  return out
}

export const restingNib = { x: .033, z: 0, solo: 0 }
function swivel(a, b) {
  return Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z)
}

export function interpolateNib(a, b, k, down) {
  const gauge = (1 - k) * (a.gauge ?? 1) + k * (b.gauge ?? 1)
  const solo = a.solo + (b.solo - a.solo) * k
  // On paper interpolate the actual endpoints. In the air turn by the
  // shorter arc so the two pens never pass through one another.
  if (down) return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, solo, gauge }
  const angle = Math.atan2(a.z, a.x) + k * swivel(a, b)
  const r = (1 - k) * Math.hypot(a.x, a.z) + k * Math.hypot(b.x, b.z)
  return { x: r * Math.cos(angle), z: r * Math.sin(angle), solo, gauge }
}

export function movement(shot, from, park, swap, drawing = lettering(shot, park.bed), bath) {
  const machine = machineOf(shot)
  const drill = machine === 'drill',
    sewing = machine === 'sewing',
    print = machine === 'printer'
  const up = drill ? 0.065 : sewing ? 0.075 : print ? 0.078 : lift
  const points = [{ ...from, time: 0, ink: false, layer: 0 }]
  const rotary = machine === 'plotter' && !!drawing.rotary
  if (rotary) points[0].nib ??= restingNib
  else delete points[0].nib
  let seconds = 0,
    layer = 0
  const head = () => points.at(-1)
  function step(pos, h, dt, ink = false, roll = 0) {
    if (dt < 0.0000001) return
    seconds += dt
    points.push({ x: pos.x, z: pos.z, h, time: seconds, ink, layer })
    if (rotary) head().nib = pos.nib ?? restingNib
    if (roll) head().roll = roll
  }
  function travel(pos) {
    const dist = Math.hypot(pos.x - head().x, pos.z - head().z)
    const turn = rotary ? Math.abs(swivel(head().nib, pos.nib ?? restingNib)) : 0
    step(pos, up, 0.054 + Math.max(0.145 * dist, 0.065 * turn))
  }
  if (swap) {
    const retract = machine === 'gel' ? gelParkHeight : machine === 'plotter' ? 0.3 : 0.15
    step(head(), retract, 0.16)
    step(head(), machine === 'gel' ? retract : up, 0.16)
  }
  const scale = Math.min(1, (drawing.scale || 1) / 0.00042)
  const pitch = (shot.stitchPitch ?? 3.2) / 100
  const passes = print ? shot.layers || 1 : 1
  const rows = []
  for (layer = 0; layer < passes; layer++) {
    for (const path of drawing.paths) {
      travel(path[0])
      if (drill) {
        // Feed continuously at the programmed Z, retract only between paths.
        const h = -millDepth(shot)
        step(head(), 0, 0.072)
        step(head(), h, 0.062 - h * 2, true)
        for (const pos of path.slice(1)) {
          const length = Math.hypot(pos.x - head().x, pos.z - head().z)
          step(pos, h, 0.96 * length, true)
        }
        step(head(), up, 0.095)
      } else if (sewing) {
        const row = []
        const samples = stations(path, pitch * scale)
        for (const [j, pos] of samples.entries()) {
          const t = points.length
          if (j) step(pos, up, 0.019)
          // Dwell in the material while the needle reverses.
          step(pos, 0, 0.012, true)
          const hit = head()
          step(pos, -0.014, 0.008, true)
          step(pos, up, 0.013)
          row.push({ pos, hit, first: t - (j ? 0 : 1), last: points.length - 1 })
        }
        rows.push(row)
      } else {
        step(head(), 0, 0.047)
        for (const pos of path.slice(1)) {
          const dx = pos.x - head().x, dz = pos.z - head().z
          let dist = Math.hypot(dx, dz)
          if (rotary) {
            const u = pos.nib.x - head().nib.x, v = pos.nib.z - head().nib.z
            dist = Math.max(Math.hypot(dx - u, dz - v), Math.hypot(dx + u, dz + v))
          }
          step(pos, 0, (print ? 0.66 : machine === 'mirror' ? 0.62 : 0.435) * dist, true)
        }
        step(head(), up, 0.047)
      }
    }
  }
  const gel = machine === 'gel'
  const bodies = gel ? gelMovement(drawing, step, points, shot, trace, bath) : null
  const bathFull = gel && !bodies
  layer = passes - 1
  if (shot.park && machine === 'gel') {
    // Retract vertically before crossing the completed print.
    const tip = head()
    const distance = Math.hypot(park.x - tip.x, park.z - tip.z)
    step(tip, gelParkHeight, Math.abs(tip.h - gelParkHeight) * 0.46)
    step(park, gelParkHeight, distance * 0.28)
  } else if (shot.park) travel(park)
  if (sewing) {
    for (const row of rows)
      for (const [i, entry] of row.entries()) {
        const { tool } = penAt({ shot, base: seconds }, entry.hit.time)
        if (tool !== 'Zigzag' && tool !== 'Satin') continue
        const a = (row[i - 1] || entry).pos,
          b = (row[i + 1] || entry).pos
        const dx = b.x - a.x,
          dz = b.z - a.z
        const r = ((i % 2 ? 1 : -1) * scale * (tool === 'Satin' ? 0.042 : 0.032)) / (Math.hypot(dx, dz) || 1)
        for (let j = entry.first; j <= entry.last; j++) {
          points[j].x -= dz * r
          points[j].z += dx * r
        }
      }
  }
  return {
    points, rotary, base: seconds,
    ...(rotary && { reach: points.reduce((r, p) => Math.max(r, Math.hypot(p.nib.x, p.nib.z)), 0) }),
    scale: drawing.scale, missing: [...drawing.missing], swap, machine, rows,
    bodies: bathFull ? [] : bodies, bathFull,
  }
}

// Absolute time samples keep pen lift, ink and camera cuts identical on seek and export.
export function compile(project) {
  const bed = sheet(project)
  const park = { x: bed.width / 2 - 0.06, z: -bed.depth / 2 + 0.465, bed }
  let from = { x: park.x, z: park.z, h: lift }
  let cursor = 0,
    layerStart = 0
  const clips = []
  let bath, recorded
  for (const [i, shot] of project.shots.entries()) {
    if (i === 0 || shot.rig || project.shots[i-1]?.rig || shot.fresh || machineOf(shot) !== machineOf(project.shots[i - 1])) {
      from = { x: park.x, z: park.z, h: shot.machine === 'gel' ? gelParkHeight : lift }
      layerStart = i
      bath = null
      recorded = i
    }
    // Only round overprints need a surface. Accumulate earlier clips once,
    // including material deposited by a different nozzle in this bath.
    if (shot.machine === 'gel' && i > layerStart && (shot.gelForm ?? defaultGelForm) === 'round') {
      bath ??= gelBath(bed)
      while (recorded < i) bath.add(clips[recorded++])
    }
    const prior = layerStart === i ? null : project.shots[i - 1]
    const previous = prior?.changes?.at(-1) ?? prior
    const swap =
      !!previous &&
      (previous.tool !== shot.tool || (machineOf(shot) !== 'drill' && previous.color !== shot.color))
    const motion = shot.rig ? presetMotion(shot) : movement(shot, from, park, swap, undefined, bath)
    const start = Math.max(cursor, shot.startAt ?? 0),
      write = start + shot.delay
    const finish = write + motion.base / shot.speed
    const rawEnd = Math.max(start + 0.1, finish + shot.hold)
    const aligned = Math.round(rawEnd*24)/24
    const end = Math.abs(rawEnd-aligned)<1e-9 ? aligned : rawEnd
    from = motion.points.at(-1)
    cursor = end
    clips.push({ ...motion, start, write, finish, end, shot, previous, layerStart })
  }
  // An explicit out point limits playback and full exports, never the editable shots.
  const duration = project.duration ?? cursor
  return { bed, clips, contentEnd: cursor, duration, span: Math.max(cursor, duration) }
}

function localTime(clip, time) {
  return clamp((time - clip.write) * clip.shot.speed, 0, clip.base)
}

export function position(clip, time) {
  const t = localTime(clip, time)
  const points = clip.points
  if (t <= 0) return { ...points[0], index: 0 }
  if (t >= clip.base - 1e-8) return { ...points.at(-1), index: points.length - 1 }
  let lo = 0,
    hi = points.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (points[mid].time > t) hi = mid
    else lo = mid
  }
  const a = points[lo],
    b = points[hi]
  const f = (t - a.time) / (b.time - a.time)
  const k = b.ink ? f : f * f * (3 - 2 * f)
  return {
    x: a.x + (b.x - a.x) * k,
    z: a.z + (b.z - a.z) * k,
    h: a.h + (b.h - a.h) * k,
    ...(clip.rotary && { nib: interpolateNib(a.nib, b.nib, k, b.ink) }),
    roll: (a.roll || 0) * (1 - k) + (b.roll || 0) * k,
    index: lo,
    layer: b.layer,
    ink: b.ink,
    time: t,
  }
}

export function focusPoint(clip, time) {
  // A short, symmetric tracking window dampens abrupt changes in pen direction.
  let x = 0,
    z = 0
  for (let i = -6; i <= 6; i++) {
    const p = position(clip, time + i * 0.024)
    x += p.x * (7 - Math.abs(i))
    z += p.z * (7 - Math.abs(i))
  }
  return { x: x / 49, z: z / 49 }
}

export function currentClip(timeline, time) {
  // Hold the previous sheet and camera across gaps, even before a fresh sheet.
  return Math.max(0, timeline.clips.findLastIndex(clip => time + 1e-10 >= clip.start))
}

export function cleanChanges(changes, machine = 'plotter') {
  const valid = new Map()
  if (Array.isArray(changes))
    for (const change of changes) {
      if (
        !Number.isFinite(change?.at) ||
        change.at <= 0 ||
        change.at >= 1 ||
        typeof change.tool !== 'string' ||
        typeof change.color !== 'string' ||
        !machines[machine].tools.includes(readTool(change.tool, machine)) ||
        !/^#[a-f0-9]{6}$/i.test(change.color)
      )
        continue
      const pen = { at: change.at, tool: readTool(change.tool, machine), color: change.color }
      if (/^#[a-f0-9]{6}$/i.test(change.color2)) pen.color2 = change.color2
      valid.set(change.at, pen)
      if (valid.size >= 100) break
    }
  return [...valid.values()].sort((a, b) => a.at - b.at)
}

export function penAt(clip, t) {
  let pen = clip.shot
  for (const next of clip.shot.changes || []) {
    if (next.at * clip.base > t + 1e-8) break
    pen = next
  }
  return pen
}

// Each nib deposits eight transparent dabs per width. The same dab sequence
// is used for preview, random access, the moving close-up and video export.
function dye(color, flow) {
  const p3 = inkChannels(color)
  if (p3) {
    const channels = p3.map(c => (0.08 + 0.84 * c) ** (flow / 8))
    return 'color(display-p3 ' + channels.join(' ') + ')'
  }
  return (
    'rgb(' +
    color
      .slice(1)
      .match(/../g)
      .map((channel) => Math.round(255 * Math.pow(0.08 + (0.84 * parseInt(channel, 16)) / 255, flow / 8)))
      .join(',') +
    ')'
  )
}
// Project a single cartridge for both the paper texture and editable GLB
// ribbons. The parent clip may already have both pens' dabs cached.
export function rotaryRail(clip, side) {
  const select = p => ({
    at: p.at,
    tool: side > 0 ? p.tool2 ?? 'Fineliner' : p.tool === doublePen ? 'Fineliner' : p.tool,
    color: side > 0 ? p.color2 ?? secondInk : p.color,
  })
  const shot = { ...select(clip.shot), changes: [] }
  for (const change of clip.shot.changes ?? []) {
    const next = select(change), last = shot.changes.at(-1) ?? shot
    // A change in the other socket must not restart this pen's dab spacing.
    if (next.tool !== last.tool || next.color !== last.color) shot.changes.push(next)
  }
  const points = clip.points.map(({x, z, time, ink, nib}) => ({
    x: x + side * nib.x, z: z + side * nib.z, time, ink: ink && !(side > 0 && nib.solo),
  }))
  return { ...clip, shot, points, rotary: false, dabs: undefined }
}

// The flat edge stays at 45° to the sheet in both holders. Its four corners
// are (r, -s), (-s, r) and their opposites. r also bounds the dirty pixels.
export function chiselFootprint(width) {
  const depth = width * pens['Broad nib'].thickness
  return { r: (width + depth) * Math.SQRT1_2 / 2, s: (width - depth) * Math.SQRT1_2 / 2, depth }
}

function deposits(clip) {
  if (clip.dabs) return clip.dabs
  if (clip.rotary) {
    clip.dabs = [-1, 1].flatMap(side => deposits(rotaryRail(clip, side))).sort((a, b) => a.time - b.time)
    return clip.dabs
  }
  if (clip.machine !== 'plotter') return (clip.dabs = prepareMarks(clip, penAt))
  const { points, scale } = clip
  const dots = []
  let seed = 147
  function grain() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  let carry = 0,
    pen,
    width,
    chisel,
    ink,
    soak,
    ink2,
    soak2
  function deposit(dot, secondary) {
    if (pen.tool === doublePen) {
      dots.push({ ...dot, x: dot.x + nibOffset.x, z: dot.z + nibOffset.z, color: secondary })
      dot.x -= nibOffset.x
      dot.z -= nibOffset.z
    }
    dots.push(dot)
  }
  function pool(p) {
    const radius = pens[pen.tool].bleed * width
    if (!radius) return
    for (let i = 0; i < 7; i++) {
      const m = i / 6
      deposit({
        x: p.x,
        z: p.z,
        r: radius * (0.59 + 0.55 * m),
        time: Math.min(clip.base, p.time + i * 0.016),
        color: soak,
        alpha: (1 - m * 0.94) ** 2,
      }, soak2)
    }
  }
  for (let i = 1; i < points.length; i++) {
    const p = points[i],
      a = points[i - 1]
    if (!p.ink) continue
    const next = penAt(clip, a.time)
    const changed = pen !== next
    if (changed) {
      const nib = pens[next.tool]
      width = nib.width * Math.min(1, scale / (next.tool === 'Jumbo' ? 0.0008 : 0.00037))
      chisel = next.tool === 'Broad nib' ? chiselFootprint(width) : null
      ink = dye(next.color, nib.flow)
      soak = dye(next.color, nib.flow * 2.5)
      if (next.tool === doublePen) {
        ink2 = dye(next.color2 ?? secondInk, nib.flow)
        soak2 = dye(next.color2 ?? secondInk, nib.flow * 2.5)
      }
      pen = next
    }
    if (!a.ink || changed) {
      carry = 0
      if (!a.ink) pool(a)
    }
    const dx = p.x - a.x,
      dz = p.z - a.z,
      dist = Math.hypot(dx, dz)
    // Keep eight overlapping impressions through the centre. A chisel
    // travels much farther along the blade than across it for the same flow.
    const count = chisel
      ? 8 * Math.SQRT1_2 * Math.max(Math.abs(dx - dz) / width, Math.abs(dx + dz) / chisel.depth)
      : dist * 8 / width
    for (; carry < count; carry++) {
      const k = carry / count
      deposit({
        x: a.x + dx * k,
        z: a.z + dz * k,
        r: chisel ? chisel.r : width * (pen.tool === 'Pencil' ? 0.36 + 0.18 * grain() : 0.5),
        chisel: chisel?.s,
        time: a.time + (p.time - a.time) * k,
        color: ink,
        alpha: 1,
      }, ink2)
    }
    carry -= count
    if (!points[i + 1]?.ink) pool(p)
  }
  return (clip.dabs = dots.sort((a, b) => a.time - b.time))
}

function writeInk(ctx, clip, start, t, region) {
  const dots = deposits(clip)
  let i = start,
    color,
    alpha
  ctx.save()
  ctx.globalCompositeOperation = clip.machine === 'plotter' ? 'multiply' : 'source-over'
  for (; i < dots.length && dots[i].time <= t; i++) {
    const d = dots[i]
    if (
      region &&
      (Math.abs(d.x - region.x) > region.half + d.r || Math.abs(d.z - region.z) > region.half + d.r)
    )
      continue
    if (clip.machine !== 'plotter') {
      drawMark(ctx, d)
      continue
    }
    if (color !== d.color) ctx.fillStyle = color = d.color
    if (alpha !== d.alpha) ctx.globalAlpha = alpha = d.alpha
    ctx.beginPath()
    if (d.chisel) {
      const { x, z, r, chisel: s } = d
      ctx.moveTo(x + r, z - s)
      ctx.lineTo(x - s, z + r)
      ctx.lineTo(x - r, z + s)
      ctx.lineTo(x + s, z - r)
    } else ctx.arc(d.x, d.z, d.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
  return i
}

function sheetStart(timeline, index) {
  return timeline.clips[index].layerStart
}

function registration(bg, width, depth) {
  bg.strokeStyle = '#93938f'
  bg.lineWidth = 0.003
  bg.beginPath()
  for (const x of [-width / 2 + 0.097, width / 2 - 0.097]) {
    for (const z of [-depth / 2 + 0.105, depth / 2 - 0.105]) {
      bg.moveTo(x - 0.021, z)
      bg.lineTo(x + 0.021, z)
      bg.moveTo(x, z - 0.021)
      bg.lineTo(x, z + 0.021)
    }
  }
  bg.stroke()
}

// Advance from the last rendered dab. Only a backwards seek or a new sheet
// requires clearing the texture. A pen lift never uploads fresh paper.
export function paperRenderer(paper, longSide, colorSpace = 'srgb', crop = null) {
  const ink = paper.getContext('2d', { colorSpace, alpha: false, willReadFrequently: true })
  let last,
    previous = -1,
    offset = 0,
    lastT = 0
  return function paint(timeline, index, tip) {
    // The mill owns a cut mesh. Never draw those tool paths as ink.
    if (['drill', 'mirror', 'gel'].includes(timeline.clips[index].machine)) {
      last = null
      return false
    }
    let updated = false,
      reset = false
    const first = sheetStart(timeline, index)
    if (
      last !== timeline ||
      previous < first ||
      previous > index ||
      (previous === index && tip.time < lastT)
    ) {
      const { width, depth } = timeline.bed
      const px = longSide / Math.max(2.8, width, depth)
      const w = Math.round(width * px),
        h = Math.round(depth * px)
      if (paper.width !== w || paper.height !== h) {
        paper.width = w
        paper.height = h
      }
      // Render a Surface crop directly from the ink at output resolution.
      // Match the overhead lens, whose positive Y points up the page.
      const scale = crop ? crop.zoom / 100 : 1
      ink.setTransform(w / width * scale, 0, 0, h / depth * scale,
        w * (.5 - (crop?.panX ?? 0)), h * (.5 + (crop?.panY ?? 0)))
      ink.fillStyle = '#fffef9'
      ink.fillRect(-width, -depth, width * 2, depth * 2)
      if (timeline.clips[index].machine === 'plotter') registration(ink, width, depth)
      else markSurface(ink, width, depth, timeline.clips[index].machine)
      last = timeline
      reset = true
      previous = first
      offset = 0
      updated = true
    }
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity
    for (let i = previous; i <= index; i++) {
      const stop = writeInk(ink, timeline.clips[i], offset, i === index ? tip.time : Infinity)
      if (stop !== offset) updated = true
      if (!reset)
        for (let k = offset; k < stop; k++) {
          const d = timeline.clips[i].dabs[k]
          left = Math.min(left, d.x - d.r)
          right = Math.max(right, d.x + d.r)
          top = Math.min(top, d.z - d.r)
          bottom = Math.max(bottom, d.z + d.r)
        }
      offset = i === index ? stop : 0
    }
    if (updated) {
      paper.version = (paper.version || 0) + 1
      paper.dirty = null
      if (!reset) {
        const { width, depth } = timeline.bed
        const l = Math.max(0, Math.floor((left / width + 0.5) * paper.width) - 2)
        const t = Math.max(0, Math.floor((top / depth + 0.5) * paper.height) - 2)
        const w = Math.min(paper.width, Math.ceil((right / width + 0.5) * paper.width) + 2) - l
        const h = Math.min(paper.height, Math.ceil((bottom / depth + 0.5) * paper.height) + 2) - t
        if (w > 0 && h > 0) paper.dirty = { l, t, w, h }
      }
    }
    lastT = tip.time
    previous = index
    return updated
  }
}

// Re-rasterize original strokes within the camera's field of view. The extra
// texture follows the nib without allocating a giant canvas for the whole bed.
export function detailRenderer(software) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: software })
  let last
  return function detail(timeline, index, tip, pose, quality, viewport) {
    const mounted = pose.camera === 'Pen mount'
    const follow = pose.camera === 'Follow pen'
    if (['drill', 'mirror', 'gel'].includes(timeline.clips[index].machine)) return null
    if (quality === 'draft' || (!mounted && (!follow || pose.zoom < 145))) return null
    const cap = software ? (quality === 'ultra' ? 2560 : 1600) : quality === 'ultra' ? 4096 : 2560
    const resolution = Math.min(cap, Math.max(768, Math.round(viewport * (quality === 'ultra' ? 2.1 : 1.55))))
    const { width, depth } = timeline.bed
    const size = Math.min(width, depth, ((mounted ? 1.06 : 2.7) * 100) / pose.zoom)
    const x = clamp(tip.x, (size - width) / 2, (width - size) / 2)
    const z = clamp(tip.z, (size - depth) / 2, (depth - size) / 2)
    const clip = timeline.clips[index]
    if (
      last &&
      last.clip === clip &&
      last.t === tip.time &&
      size === last.size &&
      resolution === canvas.width
    )
      return last
    if (canvas.width !== resolution) canvas.width = canvas.height = resolution
    const scale = resolution / size
    ctx.setTransform(scale, 0, 0, scale, resolution / 2 - x * scale, resolution / 2 - z * scale)
    ctx.fillStyle = '#fffef9'
    ctx.fillRect(-width, -depth, width * 2, depth * 2)
    if (clip.machine === 'plotter') registration(ctx, width, depth)
    else markSurface(ctx, width, depth, clip.machine, { x, z, size })
    const region = { x, z, half: size / 2 }
    for (let i = sheetStart(timeline, index); i <= index; i++)
      writeInk(ctx, timeline.clips[i], 0, i === index ? tip.time : Infinity, region)
    canvas.version = (canvas.version || 0) + 1
    last = { canvas, x, z, size, clip, t: tip.time }
    return last
  }
}
