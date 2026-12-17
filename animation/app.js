import { installMenus, openMenu } from './menus.js'
import { specimen, overprintsReel } from './specimen.js?v=3'
import { pose, poseAt, cleanKeys, cameraScenes, importKeys, changeView } from './keyframes.js?v=2'
import { makeRig, cameras } from './rig.js'
import {
  detailRenderer,
  penAt,
  cleanChanges,
  pens,
  ratios,
  sheet,
  compile,
  currentClip,
  position,
  focusPoint,
  paperRenderer,
  clamp,
} from './sequence.js?v=2'
import { penIcons } from './pens.js'
import { videoFormat, renderVideo } from './export.js'

const el = (id) => document.getElementById(id)
const canvas = el('canvas'),
  frame = el('frame'),
  wordField = document.querySelector('.wordField')
const paper = document.createElement('canvas')
let paint, detail, renderQuality, previewMode
let previewPose = null
let snapping = true
let panel = 'writing'
const decimal = (value) => Math.round(value * 100) / 100
const fps = () => +el('fps').value
// Seeking to a shot's last key stops just short of the next shot. Sample
// the endpoint exactly, including for a hold followed by a cut.
const localFraction = (c, at) => at >= c.end - 1e-7 ? 1 : clamp((at - c.start) / (c.end - c.start), 0, 1)
const atTime = (c, f) => c.start + (c.end - c.start) * f
const clipEnd = (c) => c.end - (c === timeline.clips.at(-1) ? 0 : 0.0000001)
const viewNow = () => poseAt(selected(), localFraction(clip(), time))
const sceneAt = (scenes, at) => scenes.findLast(scene => scene.at <= at + 1e-9)
const currentScene = () => sceneAt(cameraScenes(selected()), localFraction(clip(), time))
function keyIndex() {
  if (Math.abs(time - clip().start) < 0.00001) return 0
  const i = selected().keys.findIndex(key => Math.abs(atTime(clip(), key.at) - time) < 0.00001)
  return i < 0 ? -1 : i + 1
}
const cameraFields = ['camera', 'yaw', 'tilt', 'zoom']
const fields = Array.from(document.querySelectorAll('[data-field]'))
const colors = {
  Black: '#171920',
  Blue: '#005fff',
  Red: '#f93732',
  Orange: '#ff8000',
  Green: '#00896a',
  Violet: '#9e55f6',
}
const storage = 'draft-animator-v1'
let openingPreview, reelPreview, emptySequence
const undo = [],
  redo = []
let rendered,
  project,
  rig,
  timeline,
  currentBed,
  active = 0,
  time = 0
let playing = false,
  looping = 0,
  poster = true,
  running,
  clean = false
let anchor, animation, timer, lastGroup, lastEdit, downloadUrl
const selected = () => project.shots[active]
const clip = () => timeline.clips[active]
const inGap = () => time < clip().start || time > clip().end
const two = (n) => String(n).padStart(2, '0')
function clock(seconds) {
  const n = Math.round(seconds * 100)
  return [two(Math.floor(n / 6000)), two(Math.floor(n / 100) % 60) + '.' + two(n % 100)].join(':')
}
function toast(message) {
  clearTimeout(timer)
  el('toast').textContent = message
  el('toast').hidden = false
  timer = setTimeout(() => (el('toast').hidden = true), 3200)
}
function preset(camera) {
  const [yaw, tilt, zoom] = cameras[camera]
  return { camera, yaw, tilt, zoom }
}
function shot(text, options = {}) {
  return {
    text,
    size: 80,
    x: 50,
    y: 50,
    tool: 'Marker',
    color: colors.Blue,
    speed: 1,
    delay: 0,
    hold: 0.35,
    park: false,
    fresh: false,
    paper: false,
    changes: [],
    alternate: '',
    keys: [],
    ...preset('Studio'),
    ...options,
  }
}
function demoLayout(bed) {
  if (bed.width <= bed.depth) {
    return [
      { size: 80, x: 50, y: 14 },
      { size: 82, x: 50, y: 50 },
      { size: 74, x: 50, y: 89 },
    ]
  }
  // Match cap height and baseline on the second line across landscape beds.
  const depth = bed.depth - 0.7
  const available = bed.width - 0.24
  const factor = Math.min(1, (2.64 * depth) / available)
  const scale = (available * 0.44 * factor) / 3551
  const draftSize = 82 * factor * Math.max(1, ((available / 2911) * 642) / depth)
  const singleSize = 44 * factor * Math.max(1, ((available / 3551) * 889) / depth)
  const lineSize = 28 * factor * Math.max(1, ((available / 2247) * 675) / depth)
  const y = Math.round((94 * (depth - 889 * scale)) / (depth - 675 * scale))
  return [
    { size: decimal(draftSize), x: 50, y: 8 },
    { size: decimal(singleSize), x: Math.round((100 * (0.5 - 0.416 * factor)) / (1 - 0.44 * factor)), y: 94 },
    { size: decimal(lineSize), x: Math.round((100 * (0.5 + 0.155 * factor)) / (1 - 0.28 * factor)), y },
  ]
}

// Optical boxes for the five lines of the poster. The head revisits ECAL and
// 2027 with a small registration offset, like a second pass through the press.
function posterLayout(bed) {
  const w = bed.width - 0.24,
    h = bed.depth - 0.7
  const portrait = w / h < 1.6
  function place(glyphW, glyphH, span, left, top) {
    const fit = Math.min(w / glyphW, h / glyphH, 0.0033)
    const scale = Math.min(fit, span / glyphW)
    const percent = (offset, remaining) =>
      remaining < 0.000001 ? 50 : decimal(clamp((offset / remaining) * 100, 0, 100))
    return {
      size: clamp(decimal((scale / fit) * 100), 1, 100),
      x: percent(left, w - glyphW * scale),
      y: percent(top, h - glyphH * scale),
    }
  }
  const main = Math.min(w * (portrait ? 0.895 : 0.402), h * (portrait ? 0.71 : 1.28))
  const copy = Math.min(w * (portrait ? 0.895 : 0.473), h * (portrait ? 0.7 : 1.55))
  const titleX = portrait ? (w - main) / 2 : 0.044 * w
  const titleY = portrait ? h * 0.041 : 0.095 * h
  const dateY = h - titleY - (main * 658) / 2258
  const copyX = portrait ? (w - copy) / 2 : w * 0.95 - copy
  const pitch = portrait ? h * 0.137 : Math.min(0.29 * h, copy * 0.227)
  const copyY = (h - (copy * 658) / 5433) / 2
  const register = Math.min(main * 0.015, 0.028)
  return [
    place(2294, 658, main, titleX + register, titleY + register),
    place(2294, 658, main, titleX, titleY),
    place(3595, 655, (copy * 3595) / 5433, copyX, copyY - pitch),
    place(5433, 658, copy, copyX, copyY),
    place(4165, 655, (copy * 4165) / 5433, copyX, copyY + pitch),
    place(2258, 658, main, titleX + register, dateY + register),
    place(2258, 658, main, titleX, dateY),
  ]
}
function portfolio(ratio = '16:9') {
  const positions = posterLayout(sheet({ ratio, bed: 'Auto' }))
  const key = (at, camera, yaw, tilt, zoom, ease = 'smooth') => ({ at, camera, yaw, tilt, zoom, ease })
  const pass = (index, text, tool, color, speed, options) =>
    shot(text, {
      ...positions[index],
      tool,
      color,
      speed,
      hold: 0.11,
      ...options,
    })
  return {
    ratio,
    bed: 'Auto',
    quality: 'high',
    story: 'ecal-2027',
    shots: [
      pass(0, 'ECAL', 'Fineliner', '#65ceff', 1.72, {
        ...preset('Overhead'),
        keys: [key(0.96, 'Studio', -14, 57, 112)],
      }),
      pass(1, 'ECAL', 'Marker', colors.Blue, 1.35, {
        ...preset('Follow pen'),
        yaw: -16,
        tilt: 39,
        zoom: 133,
        keys: [key(0.88, 'Follow pen', 10, 57, 108, 'linear')],
      }),
      pass(2, 'MASTER', 'Fineliner', colors.Black, 1.17, {
        ...preset('Low angle'),
        yaw: -13,
        tilt: 30,
        zoom: 111,
        keys: [key(0.94, 'Studio', -4, 56, 107)],
      }),
      pass(3, 'PORTFOLIO', 'Fineliner', colors.Black, 1.15, {
        ...preset('Follow pen'),
        yaw: 7,
        tilt: 70,
        zoom: 134,
        keys: [key(0.52, 'Follow pen', 0, 82, 145, 'linear'), key(0.97, 'Follow pen', -7, 70, 134, 'linear')],
      }),
      pass(4, 'REVIEWS', 'Fineliner', colors.Black, 1.25, {
        ...preset('Overhead'),
        zoom: 104,
        hold: 0.25,
      }),
      pass(5, '2027', 'Pencil', '#ff8d48', 1.85, {
        ...preset('Follow pen'),
        yaw: 12,
        tilt: 42,
        zoom: 112,
        keys: [key(0.92, 'Follow pen', -9, 37, 145)],
      }),
      pass(6, '2027', 'Broad nib', colors.Red, 1.05, {
        ...preset('Pen mount'),
        yaw: -12,
        tilt: 21,
        zoom: 94,
        hold: 0.2,
        keys: [key(0.48, 'Pen mount', 12, 26, 125), key(0.97, 'Pen mount', 25, 31, 104)],
      }),
      shot('', {
        ...preset('Studio'),
        color: colors.Red,
        tool: 'Broad nib',
        park: true,
        hold: 3.4,
        yaw: 18,
        tilt: 45,
        zoom: 106,
        keys: [key(0.23, 'Studio', 18, 45, 106), key(0.72, 'Overhead', 0, 90, 100)],
      }),
    ],
  }
}

function previewSpecimen() {
  showPanel('writing')
  const cover = timeline.clips[7] || timeline.clips[0]
  seek(clipEnd(cover), true)
  poster = 'full'
}
function loadStory() {
  const next = portfolio(project.ratio)
  next.quality = project.quality
  replace(next)
  previewStory()
}

function previewStory() {
  showPanel('camera')
  const last = timeline.clips.at(-1)
  seek(last.start + (last.end - last.start) * 0.2, true)
  poster = 'full'
}

function applyFormat(ratio, bed, width, depth) {
  if (project.story === 'specimen' && ratio !== project.ratio) {
    const from = specimen(project.ratio).shots
    const to = specimen(ratio).shots
    project.shots.forEach((current, i) => {
      if (!from[i] || current.text !== from[i].text) return
      for (const field of [...cameraFields, 'keys']) {
        if (JSON.stringify(current[field]) === JSON.stringify(from[i][field])) current[field] = to[i][field]
      }
    })
  }
  const isReview = project.story === 'ecal-2027'
  const layout = isReview ? posterLayout : demoLayout
  const before = layout(sheet(project))
  const after = layout(sheet({ ratio, bed, width, depth }))
  const words = isReview
    ? ['ECAL', 'ECAL', 'MASTER', 'PORTFOLIO', 'REVIEWS', '2027', '2027']
    : ['Draft', 'Single', 'Line']
  const matches = before.every((layout, i) => {
    const entry = project.shots[i]
    return entry?.text === words[i] && Object.keys(layout).every((key) => layout[key] === entry[key])
  })
  if (matches) after.forEach((layout, i) => Object.assign(project.shots[i], layout))
  project.ratio = ratio
  project.bed = bed
  project.width = width
  project.depth = depth
}
function demo() {
  const layout = demoLayout(sheet({ ratio: '16:9', bed: 'Auto' }))
  return {
    ratio: '16:9',
    bed: 'Auto',
    quality: 'high',
    shots: [
      shot('Draft', {
        ...layout[0],
        hold: 0.55,
        yaw: -10,
        tilt: 54,
        zoom: 101,
        keys: [{ at: 0.88, camera: 'Studio', yaw: 18, tilt: 42, zoom: 110, ease: 'smooth' }],
      }),
      shot('Single', {
        ...layout[1],
        color: colors.Black,
        tool: 'Fineliner',
        speed: 0.75,
        hold: 0.25,
        ...preset('Follow pen'),
        keys: [{ at: 0.82, camera: 'Follow pen', yaw: -8, tilt: 43, zoom: 125, ease: 'linear' }],
      }),
      shot('Line', {
        ...layout[2],
        color: colors.Red,
        tool: 'Broad nib',
        speed: 0.55,
        hold: 0.35,
        ...preset('Pen mount'),
        keys: [{ at: 0.75, camera: 'Pen mount', yaw: 30, tilt: 27, zoom: 120, ease: 'smooth' }],
      }),
      shot('', { color: colors.Red, tool: 'Broad nib', park: true, hold: 2.1, ...preset('Overhead') }),
    ],
  }
}

function normalizeProject(value) {
  if (
    !Object.hasOwn(ratios, value.ratio) ||
    !(value.bed === 'Auto' || value.bed === 'Custom' || Object.hasOwn(ratios, value.bed)) ||
    !Array.isArray(value.shots) ||
    !value.shots.length ||
    value.shots.length > 100
  )
    throw Error('Invalid sequence')
  const shots = value.shots.map((item) => {
    if (
      typeof item.text !== 'string' ||
      item.text.length > 400 ||
      !Object.hasOwn(pens, item.tool) ||
      !Object.hasOwn(cameras, item.camera) ||
      !/^#[a-f0-9]{6}$/i.test(item.color) ||
      typeof item.park !== 'boolean'
    )
      throw Error('Invalid shot')
    const result = shot(item.text)
    for (const input of fields) {
      const k = input.id,
        v =
          k === 'zoom' && item.paper === true && Number.isFinite(item[k]) ? clamp(item[k], 25, 600) : item[k]
      if (input.type === 'number') {
        const min = k === 'yaw' ? -180 : +input.min
        const max = k === 'tilt' ? 90 : k === 'yaw' ? 180 : +input.max
        if (!Number.isFinite(v) || v < min || v > max) throw Error('Invalid ' + k)
      }
      if (input.tagName === 'SELECT' && !Array.from(input.options).some((option) => option.value === v))
        throw Error('Invalid ' + k)
      result[k] = v
    }
    result.changes = cleanChanges(item.changes)
    result.fresh = item.fresh === true
    result.paper = item.paper === true
    result.keys = importKeys(result, item.keys)
    result.color = item.color
    result.delay = clamp(Number(item.delay) || 0, 0, 600)
    if (Number.isFinite(item.startAt) && item.startAt > 0) result.startAt = item.startAt
    return result
  })
  const width = clamp(Math.round(Number(value.width) || 420), 233, 873)
  const depth = clamp(Math.round(Number(value.depth) || 300), 200, 840)
  const quality = ['high', 'ultra', 'draft'].includes(value.quality) ? value.quality : 'high'
  return {
    ratio: value.ratio,
    bed: value.bed,
    quality,
    width,
    depth,
    shots,
    duration: Number.isFinite(value.duration) && value.duration >= 0.01 ? value.duration : undefined,
    story: ['specimen', 'ecal-2027'].includes(value.story) ? value.story : undefined,
  }
}
function store() {
  // Viewing the cover or opening a blank sheet must not overwrite the last edit.
  const current = JSON.stringify(project)
  if (current === openingPreview || current === reelPreview || current === emptySequence) return
  try {
    localStorage.setItem(storage, JSON.stringify({ ...project, formatVersion: 3 }))
  } catch {
    toast('Browser storage is unavailable. Save a sequence file to keep your edits.')
  }
}
function lastSequence() {
  try {
    const saved = localStorage.getItem(storage)
    if (!saved) return
    const previous = normalizeProject(JSON.parse(saved))
    const normalized = JSON.stringify(previous)
    if (normalized === JSON.stringify(normalizeProject(project))) return
    // Older versions saved the untouched cover on launch.
    if (previous.story === 'specimen' &&
        normalized === JSON.stringify(normalizeProject(specimen(previous.ratio)))) return
    return previous
  } catch {
    return
  }
}
function historyButtons() {
  el('undo').disabled = !undo.length
  el('redo').disabled = !redo.length
}
const snapshot = () => ({ project: structuredClone(project), active, time })
function record(group) {
  const now = performance.now()
  if (!group || group !== lastGroup || now - lastEdit > 700) undo.push(snapshot())
  if (undo.length > 60) undo.shift()
  lastEdit = now
  lastGroup = group
  redo.length = 0
  historyButtons()
}
function restore(from, to) {
  if (!from.length) return
  const previousRatio = project.ratio
  pause()
  to.push(snapshot())
  const state = from.pop()
  project = state.project
  active = state.active
  lastGroup = null
  poster = false
  rebuild()
  seek(state.time)
  if (previousRatio !== project.ratio) resize()
  historyButtons()
}
function draw(seconds) {
  const index = currentClip(timeline, seconds),
    section = timeline.clips[index]
  seconds = clamp(seconds, section.start, section.end)
  const point = position(section, seconds)
  const updated = paint(timeline, index, point)
  const fraction = localFraction(section, seconds)
  const camera = { ...section.shot, ...poseAt(section.shot, fraction) }
  if (previewPose && !playing && !running) Object.assign(camera, previewPose)
  for (const key of section.shot.keys) {
    if (key.at > fraction + 1e-9) break
    if (key.scene) camera.paper = key.paper
  }
  const focus = camera.camera === 'Follow pen' ? focusPoint(section, seconds) : point
  const pen = section.swap && point.time < 0.16 ? section.previous : penAt(section, point.time)
  if (
    !updated &&
    (running || playing) &&
    rendered === section &&
    point.time === section.base &&
    section.lastTime === point.time &&
    !section.shot.keys.length
  )
    return
  paper.detail = playing
    ? null
    : detail(timeline, index, point, camera, renderQuality, Math.max(canvas.width, canvas.height))
  rig.render({ ...camera, tool: pen.tool, color: pen.color }, point, focus, updated, paper.detail)
  rendered = section
  section.lastTime = point.time
}
function resize() {
  if (!rig || running) return
  const [a, b] = ratios[project.ratio]
  const margin = clean ? 0 : innerWidth <= 700 ? 14 : 34
  const vertical = clean ? 0 : innerWidth <= 700 ? 8 : 28
  const scale = Math.min(
    (el('view').clientWidth - margin) / a,
    (el('view').clientHeight - margin - vertical) / b,
  )
  const w = Math.max(1, Math.round(a * scale)),
    h = Math.max(1, Math.round(b * scale))
  frame.style.width = w + 'px'
  frame.style.height = h + 'px'
  configureRender(project.quality)
  const density =
    playing && rig.hardware
      ? Math.min(devicePixelRatio, 1.35, Math.sqrt((renderQuality === 'draft' ? 550000 : 1200000) / (w * h)))
      : rig.hardware
        ? Math.min(
            Math.max(1.6, devicePixelRatio) * { draft: 0.65, high: 1, ultra: 1.55 }[renderQuality],
            3,
            Math.sqrt(9e6 / (w * h)),
          )
        : Math.min(renderQuality === 'ultra' ? 1.65 : 1.15, Math.sqrt(2.5e6 / (w * h)))
  rendered = null
  rig.resize(Math.round(w * density), Math.round(h * density), playing)
  draw(time)
}
let lastInk
function currentInk() {
  return penAt(clip(), Math.max(0, (time - clip().write) * selected().speed))
}
function inkList() {
  const c = clip()
  el('inkStops').replaceChildren(
    ...[selected(), ...selected().changes].map((pen, index) => {
      const stop = document.createElement('button')
      const at = c.write + (pen.at || 0) * (c.finish - c.write)
      stop.title = pen.tool + ' · ' + clock(at)
      stop.setAttribute('aria-label', 'Pen ' + (index + 1) + ' · ' + stop.title)
      stop.style.setProperty('--paint', pen.color)
      stop.innerHTML = '<svg viewBox="0 0 24 32" aria-hidden="true">' + penIcons[pen.tool] + '</svg>'
      stop.onclick = () => {
        pause()
        seek(Math.min(clipEnd(c), at), true)
      }
      return stop
    }),
  )
}
function editInk(field, value) {
  const c = clip(),
    item = selected(),
    pen = currentInk()
  const insert = !field || (playing && c.base > 0 && time > c.write && time < c.finish)
  if (playing && field && pen[field] === value) return
  if (playing && field && c.base && time >= c.finish) {
    toast('This pass is complete. Change ink as the pen draws.')
    syncColor()
    return
  }
  let at = (time - c.write) / (c.finish - c.write || 1)
  if (insert && (at <= 0 || at >= 1)) {
    if (!field) {
      at = 0.5
      if (item.changes.length) {
        const cuts = [0, ...item.changes.map((p) => p.at), 1]
        let longest = 0
        for (let i = 1; i < cuts.length; i++)
          if (cuts[i] - cuts[i - 1] > longest) {
            longest = cuts[i] - cuts[i - 1]
            at = (cuts[i] + cuts[i - 1]) / 2
          }
      }
    }
  }
  if (insert && item.changes.length >= 100) {
    toast('Maximum 100 pen changes per shot')
    syncColor()
    return
  }
  if (!field) pause()
  record(field ? active + '-ink-' + field : undefined)
  if (insert) {
    const base = penAt(c, at * c.base)
    const stop = { at, tool: base.tool, color: base.color }
    if (field) stop[field] = value
    item.changes = cleanChanges([...item.changes, stop])
    time = c.write + at * (c.finish - c.write)
  } else if (field) pen[field] = value
  const fraction = clamp((time - c.write) / (c.finish - c.write || 1), 0, 1)
  if (playing && insert) {
    // Retain already painted ink. A new stop changes the remainder of this
    // drawing and may add a tool swap before the following shot.
    const updated = compile(project)
    Object.assign(timeline, updated)
    buildTrack()
    inspect()
    store()
  } else rebuild()
  const next = clip()
  seek(Math.min(clipEnd(next), next.write + fraction * (next.finish - next.write)), true)
  if (playing) anchor = performance.now() - time * 1000
  if (!field) toast('Choose a pen or colour for this change.')
}
function syncColor() {
  const item = currentInk()
  lastInk = item
  el('tool').value = item.tool
  const strip = el('inkStops')
  for (const [i, stop] of Array.from(strip.children).entries()) {
    const current = (i ? selected().changes[i - 1] : selected()) === item
    stop.setAttribute('aria-pressed', String(current))
    if (current && strip.clientWidth && strip.scrollWidth > strip.clientWidth)
      strip.scrollLeft = stop.offsetLeft - strip.clientWidth / 2 + stop.clientWidth / 2
  }
  el('deleteInk').disabled = item === selected()
  for (const swatch of el('palette').children) {
    const checked = swatch.dataset.color
      ? item.color === swatch.dataset.color
      : !Object.values(colors).includes(item.color)
    swatch.setAttribute('aria-pressed', String(checked))
    if (!swatch.dataset.color) {
      swatch.style.setProperty('--swatch', item.color)
      swatch.style.setProperty('--custom', checked ? item.color : 'white')
    }
  }
  el('customColor').value = item.color
  el('penArt').style.setProperty('--paint', item.color)
  el('penArt').innerHTML = '<svg viewBox="0 0 24 32" aria-hidden="true">' + penIcons[item.tool] + '</svg>'
}
function configureRender(quality) {
  const bed = timeline.bed
  const sameBed =
    currentBed?.width === bed.width && currentBed?.depth === bed.depth && renderQuality === quality
  if (sameBed && previewMode === playing) return
  if (!sameBed) rig.setBed(bed, quality)
  previewMode = playing
  currentBed = bed
  renderQuality = quality
  const size = rig.hardware
    ? { draft: 1600, high: 3200, ultra: 4096 }
    : { draft: 1100, high: 1850, ultra: 2750 }
  paint = paperRenderer(
    paper,
    playing ? (quality === 'draft' ? 1060 : rig.hardware ? 1640 : 1320) : size[quality],
  )
  rendered = null
}

function showPanel(name) {
  panel = name
  for (const button of document.querySelectorAll('nav button')) {
    const chosen = button.dataset.panel === name
    button.setAttribute('aria-pressed', chosen)
    el(button.dataset.panel + 'Panel').hidden = !chosen
  }
  syncGap()
  el('inspector').scrollTop = 0
  if (panel === 'camera') updateCameraPanel()
  if (panel === 'plotter') syncPlotter()
}
function syncGap() {
  const gap = inGap()
  el('inspector').classList.toggle('gap', gap && panel !== 'plotter')
  el('gapPanel').hidden = !gap || panel === 'plotter'
  el('shotHeader').hidden = gap || panel === 'plotter'
  el('addKey').disabled = gap
  wordField.inert = gap
  wordField.classList.toggle('inactive', gap)
}
function slider(id, value) {
  const input = el(id)
  input.value = value
  input.style.setProperty('--p', (100 * (+input.value - input.min)) / (input.max - input.min) + '%')
}
function inspect(preserve) {
  el('empty').disabled = !selected().text
  el('text').placeholder = project.shots.length === 1 ? 'Type…' : 'Camera only'
  el('textSample').textContent = selected().text.replace(/\s*\n\s*/g, ' ')
  el('text').dataset.lines = selected().text.includes('\n') ? 'multiple' : 'single'
  el('shotTitle').textContent = 'Shot ' + two(active + 1)
  el('earlier').disabled = active === 0
  el('later').disabled = active === project.shots.length - 1
  el('remove').disabled = project.shots.length === 1
  for (const input of fields) {
    if (input === preserve || cameraFields.includes(input.id)) continue
    if (input.type === 'checkbox') input.checked = selected()[input.id]
    else input.value = input.id === 'speed' ? decimal(selected().speed) : selected()[input.id]
  }
  const c = clip()
  if (preserve !== el('start')) el('start').value = c.write.toFixed(2)
  el('start').min = Math.floor((timeline.clips[active - 1]?.end ?? 0) * 100) / 100
  el('start').max = Math.ceil(Math.max(c.write + 600, timeline.span))
  const duration = el('drawTime')
  duration.min = Math.max(0.001, Math.floor(c.base * 10) / 100)
  duration.max = Math.ceil(c.base * 1000) / 100
  duration.disabled = !c.base
  if (preserve !== duration) duration.value = (c.finish - c.write).toFixed(2)
  el('length').textContent = (c.end - c.start).toFixed(2) + ' s'
  el('missing').hidden = !c.missing.length
  el('missing').textContent = 'Missing in Draft: ' + c.missing.join(' ')
  slider('speedRange', selected().speed)
  el('fresh').checked = selected().fresh
  el('insertInk').disabled = !c.base || !selected().text.trim()
  inkList()
  syncColor()
  keyList()
  updateCameraPanel(preserve)
}
function syncPlotter(preserve) {
  const width = Math.round(timeline.bed.width * 100) + 123
  const depth = Math.round(timeline.bed.depth * 100) + 90
  el('machineLabel').textContent = width + ' × ' + depth + ' mm'
  el('formatLabel').textContent = project.ratio
  el('quality').value = el('mobileQuality').value = project.quality
  for (const button of el('formats').children)
    button.setAttribute('aria-pressed', button.dataset.ratio === project.ratio)
  el('bed').value = project.bed
  if (preserve !== el('outerWidth')) el('outerWidth').value = width
  if (preserve !== el('outerDepth')) el('outerDepth').value = depth
  slider('outerWidthRange', width)
  slider('outerDepthRange', depth)
  el('paperSize').textContent = 'Paper ' + (width - 123) + ' × ' + (depth - 90) + ' mm'
  const schema = el('schema'),
    area = el('diagram')
  const k = Math.min(
    ((area.clientWidth || 260) - 46) / Math.max(620, width),
    ((area.clientHeight || 164) - 40) / Math.max(380, depth),
  )
  schema.style.width = width * k + 'px'
  schema.style.height = depth * k + 'px'
  schema.style.padding = 45 * k + 'px ' + 61.5 * k + 'px'
  el('paperLabel').textContent =
    (width - 123) * k > 84 && (depth - 90) * k > 31 ? width - 123 + '×' + (depth - 90) : ''
  schema.dataset.factor = k
}
function changeBed(ratio, bed, width, depth, preserve, group) {
  const wasPoster = poster
  pause()
  record(group)
  const progress = localFraction(clip(), time)
  const resized = ratio !== project.ratio
  applyFormat(ratio, bed, width, depth)
  rebuild(preserve)
  time = Math.min(clipEnd(clip()), atTime(clip(), progress))
  if (resized) resize()
  seek(time, true)
  poster = wasPoster === 'full' ? 'full' : true
}
function bindPlotter() {
  el('formatOpen').onclick = () => showPanel('plotter')
  for (const button of document.querySelectorAll('nav button'))
    button.onclick = () => showPanel(button.dataset.panel)
  el('formats').onclick = (e) => {
    const button = e.target.closest('button')
    if (button) changeBed(button.dataset.ratio, project.bed, project.width, project.depth)
  }
  el('bed').onchange = () =>
    changeBed(project.ratio, el('bed').value, +el('outerWidth').value, +el('outerDepth').value)
  const resizeMachine = (w, d, preserve) => {
    const width = clamp(Math.round(w), 233, 873),
      depth = clamp(Math.round(d), 200, 840)
    changeBed(project.ratio, 'Custom', width, depth, preserve, 'resize')
  }
  for (const id of ['outerWidth', 'outerDepth']) {
    const input = el(id)
    function adapt(source) {
      if (!input.value || +input.value < +input.min || +input.value > +input.max) return
      resizeMachine(+el('outerWidth').value, +el('outerDepth').value, source)
    }
    input.oninput = () => adapt(input)
    input.onblur = () => syncPlotter()
    input.onkeydown = (e) => {
      if (e.key === 'Enter') input.blur()
    }
    el(id + 'Range').oninput = (e) => {
      input.value = e.target.value
      adapt()
    }
  }
  el('swapDimensions').onclick = () => resizeMachine(+el('outerDepth').value, +el('outerWidth').value)
  const handle = el('handle')
  let start
  handle.onpointerdown = (e) => {
    handle.setPointerCapture(e.pointerId)
    start = {
      x: e.clientX,
      y: e.clientY,
      w: +el('outerWidth').value,
      d: +el('outerDepth').value,
      k: +el('schema').dataset.factor,
    }
  }
  handle.onpointermove = (e) => {
    if (!handle.hasPointerCapture(e.pointerId)) return
    resizeMachine(
      start.w + (2 * (e.clientX - start.x)) / start.k,
      start.d + (2 * (e.clientY - start.y)) / start.k,
    )
  }
  el('fitMachine').onclick = () => {
    pause()
    record()
    const scene = currentScene()
    scene.start.paper = false
    changeView(scene, preset('Studio'))
    updateKeys()
    poster = true
  }
  el('quality').onchange = el('mobileQuality').onchange = (e) => {
    if (playing) pause()
    record()
    project.quality = e.target.value
    syncPlotter()
    configureRender(project.quality)
    resize()
    store()
  }
}

function keyList() {
  const scene = currentScene()
  const list = el('keyList')
  list.dataset.first = scene.first
  const nodes = [scene.start, ...scene.keys].map((key, i) => {
    const button = document.createElement('button')
    const seconds = (atTime(clip(), key.at ?? 0) - atTime(clip(), scene.at)).toFixed(2)
    button.textContent = i ? seconds + 's' : 'Start'
    button.title = (i ? 'Keyframe ' + i : 'Start keyframe') + ' · ' + clock(atTime(clip(), key.at ?? 0))
    if (i) button.title += ' · ' + el('ease').querySelector('[value="' + key.ease + '"]').textContent
    button.dataset.key = scene.first + i
    button.onclick = () => gotoKey(active, scene.first + i)
    return button
  })
  list.replaceChildren(...nodes)
}
function updateCameraPanel(preserve) {
  const index = keyIndex()
  const scenes = cameraScenes(selected())
  const scene = sceneAt(scenes, localFraction(clip(), time))
  const start = index === scene.first
  el('addKey').setAttribute('aria-pressed', index >= 0)
  el('addKey').title = index >= 0 ? 'Edit keyframe' : 'Add camera keyframe'
  el('addKey').setAttribute('aria-label', el('addKey').title)
  const caption = index >= 0 ? 'Edit keyframe' : 'Add keyframe'
  const labelNode = el('addKey').querySelector('span')
  if (labelNode.textContent !== caption) labelNode.textContent = caption
  for (const element of el('cameraTrack').querySelectorAll('.key,.camClip')) {
    const marker = element.classList.contains('key')
    const chosen = !inGap() && +element.dataset.index === active &&
      (marker ? +element.dataset.key === index : +element.dataset.first === scene.first)
    element.setAttribute('aria-pressed', chosen)
    if (!marker) element.classList.toggle('active', chosen)
  }
  if (panel !== 'camera') return
  const view = viewNow()
  const mode = scene.start.camera
  const mounted = mode === 'Pen mount'
  el('sceneLabel').textContent = 'Scene ' + two(scenes.indexOf(scene) + 1)
  el('camera').value = mode
  el('paper').checked = scene.start.paper
  el('paper').parentElement.hidden = mounted || mode === 'Follow pen'
  const split = el('splitScene')
  split.disabled = index === 0 || time >= clip().end - 0.00001
  split.textContent = start && index > 0 ? 'Join previous' : '+ Scene'
  split.title = start && index > 0 ? 'Use the previous scene’s view' : 'Start a new scene at the playhead'
  el('yaw').min = mounted ? -70 : -180
  el('yaw').max = mounted ? 70 : 180
  el('tilt').max = mounted ? 40 : 90
  for (const name of ['yaw', 'tilt', 'zoom']) {
    const input = el(name)
    if (input !== preserve) input.value = decimal(view[name])
    const range = el(name + 'Range')
    range.min = input.min
    range.max = input.max
    slider(range.id, view[name])
  }
  el('prevKey').disabled = index === 0
  el('nextKey').disabled = nextFrame(1) < 0
  el('toggleKey').disabled = start
  el('toggleKey').setAttribute('aria-pressed', index >= 0)
  const label = start ? 'Fixed start keyframe' : index >= 0 ? 'Remove keyframe' : 'Add keyframe'
  el('toggleKey').title = label
  el('toggleKey').setAttribute('aria-label', label)
  el('keyName').textContent = start ? 'Start keyframe' : index < 0 ? 'Playhead' : 'Keyframe ' + (index - scene.first)
  el('keyTime').value = Math.max(0, time - atTime(clip(), scene.at)).toFixed(2) + 's'
  el('ease').closest('.line').hidden = index < 0 || start
  el('ease').value = selected().keys[index - 1]?.ease || 'smooth'
  el('easeCurve').setAttribute('d', {
    in: 'M2 18 Q12 18 20 2',
    out: 'M2 18 Q10 2 20 2',
    smooth: 'M2 18 C14 18 8 2 20 2',
    linear: 'M2 18 L20 2',
    cut: 'M2 18 H19 V2',
  }[el('ease').value])
  el('staticView').hidden = !scene.keys.length
  const list = el('keyList')
  if (+list.dataset.first !== scene.first) keyList()
  for (const node of list.children) {
    const chosen = +node.dataset.key === index
    node.setAttribute('aria-pressed', chosen)
    if (chosen && !playing) {
      const offset = node.offsetLeft - list.scrollLeft
      if (offset < 0 || offset + node.offsetWidth > list.clientWidth) list.scrollLeft += offset - 6
    }
  }
  el('keyHelp').textContent = start
    ? 'Move the playhead forward and adjust the camera to animate from here.'
    : index < 0 ? 'Adjust the camera to add a keyframe. Select a keyframe to set easing.'
    : 'Easing controls the move into this keyframe.'
}
function nextFrame(direction) {
  const frames = [0, ...selected().keys.map(key => key.at)]
  return direction < 0
    ? frames.findLastIndex(at => atTime(clip(), at) < time - 0.00001)
    : frames.findIndex(at => atTime(clip(), at) > time + 0.00001)
}
function gotoKey(index, k) {
  if (k < 0) return
  pause()
  const c = timeline.clips[index]
  const at = k === 0 ? 0 : c.shot.keys[k - 1].at
  seek(Math.min(clipEnd(c), atTime(c, at)), true)
  if (panel !== 'camera') showPanel('camera')
}
function setPose(values) {
  const shot = selected()
  const index = keyIndex()
  const view = pose({ ...viewNow(), camera: currentScene().start.camera, ...values })
  if (index >= 0) {
    Object.assign(index === 0 ? shot : shot.keys[index - 1], view)
    return
  }
  if (shot.keys.length >= 100) {
    toast('Maximum 100 keyframes per shot')
    return
  }
  shot.keys = cleanKeys([...shot.keys, { ...view, at: localFraction(clip(), time), ease: 'smooth' }])
}
function updateKeys(preserve) {
  resetPreview()
  keyList()
  buildTrack()
  updateCameraPanel(preserve)
  store()
  draw(time)
}
function editCamera(values, preserve) {
  pause()
  record('pose-' + active + '-' + time)
  setPose(values)
  updateKeys(preserve)
  poster = true
}
function editMode(camera) {
  pause()
  record()
  changeView(currentScene(), preset(camera))
  updateKeys()
  poster = true
}
function toggleKey(addOnly = false) {
  if (inGap()) return
  pause()
  const i = keyIndex()
  showPanel('camera')
  if (i === currentScene().first || (i >= 0 && addOnly)) return
  record()
  if (i < 0) setPose({})
  else selected().keys.splice(i - 1, 1)
  updateKeys()
}
function splitScene() {
  pause()
  const scene = currentScene()
  record()
  if (keyIndex() < 0) setPose({})
  const index = keyIndex()
  if (index <= 0) return
  const key = selected().keys[index - 1]
  if (key.scene) {
    const previous = cameraScenes(selected()).findLast(s => s.first < index)
    if (previous.start.camera !== key.camera) changeView(scene, preset(previous.start.camera))
    delete key.scene
    delete key.paper
  } else {
    key.scene = true
    key.paper = scene.start.paper
    key.camera = scene.start.camera
  }
  updateKeys()
}
function bindCamera() {
  el('splitScene').onclick = splitScene
  el('resetView').onclick = () => editCamera(preset(currentScene().start.camera))
  el('staticView').onclick = () => {
    pause()
    record()
    const scene = currentScene()
    Object.assign(scene.start, viewNow(), { camera: scene.start.camera })
    selected().keys.splice(scene.first, scene.keys.length)
    updateKeys()
  }
  for (const id of ['yaw', 'tilt', 'zoom'])
    el(id + 'Range').oninput = (e) => editCamera({ [id]: +e.target.value })
  el('toggleKey').onclick = () => toggleKey()
  el('addKey').onclick = () => toggleKey(true)
  el('prevKey').onclick = () => gotoKey(active, nextFrame(-1))
  el('nextKey').onclick = () => gotoKey(active, nextFrame(1))
  el('ease').onchange = () => {
    const i = keyIndex()
    if (i < 1 || i === currentScene().first) return
    pause()
    record()
    selected().keys[i - 1].ease = el('ease').value
    updateKeys()
  }
}

function layoutRuler() {
  if (!timeline || clean) return
  const area = Math.max(1, el('timeline').clientWidth - 20)
  const zoom = el('trackZoom')
  const width = Math.min(64000, area * 2 ** Number(zoom.value))
  const rulerWidth = Math.max(area, width)
  const track = el('track')
  track.style.width = width + 'px'
  track.style.setProperty('--extent', rulerWidth + 'px')
  track.style.setProperty('--end', 100 * timeline.duration / timeline.span + '%')
  el('less').disabled = +zoom.value <= +zoom.min
  el('more').disabled = +zoom.value >= +zoom.max || width >= 64000
  const scale = width / timeline.span
  const gap =
    [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30, 60, 120, 300, 600, 1200, 2400, 4800].find(
      (x) => x * scale >= 55,
    ) || Math.ceil(60 / scale)
  const ticks = document.createDocumentFragment()
  for (let i = 0; i < (rulerWidth * 5) / (scale * gap); i++) {
    const tick = document.createElement('div')
    const seconds = (i * gap) / 5
    tick.className = 'tick'
    tick.style.left = seconds * scale + 'px'
    if (i % 5 === 0 && seconds * scale < rulerWidth - 40) {
      tick.classList.add('major')
      const label = document.createElement('span')
      label.textContent = +seconds.toFixed(2) + 's'
      tick.append(label)
    }
    ticks.append(tick)
  }
  el('ruler').replaceChildren(ticks)
  for (const node of el('clips').children) {
    const c = timeline.clips[+node.dataset.index]
    node.classList.toggle('compact', (c.end - c.start) * scale < 36)
  }
  for (const node of el('cameraTrack').querySelectorAll('.key')) {
    const c = timeline.clips[+node.dataset.index]
    node.hidden = (c.end - c.start) * scale < 16
  }
  for (const cam of el('cameraTrack').querySelectorAll('.camClip')) {
    const c = timeline.clips[+cam.dataset.index]
    const space = ((width * (c.end - c.start)) / timeline.span) * Number(cam.dataset.span || 1)
    const full = cam.dataset.mode
    const compact = {
      'Follow pen': 'Follow',
      'Pen mount': 'Mount',
      'Low angle': 'Low',
      Overhead: 'Top',
      Studio: 'Studio',
    }
    const short = space < full.length * 8.2 + 26
    const name = short ? compact[full] : full
    cam.querySelector('b').textContent = space < name.length * 8 + 22 ? (space > 31 ? name[0] : '') : name
    cam.setAttribute('aria-label', full + ' · Shot ' + two(+cam.dataset.index + 1))
  }
}
function highlight() {
  for (const node of el('clips').querySelectorAll('.clip')) {
    const chosen = !inGap() && Number(node.dataset.index) === active
    node.classList.toggle('active', chosen)
    node.setAttribute('aria-pressed', chosen)
  }
}
function buildTrack() {
  el('total').textContent = clock(timeline.duration)
  el('total').classList.toggle('fixed', project.duration != null)
  el('ruler').setAttribute('aria-valuemax', timeline.span)
  const shots = [],
    views = []
  const pct = (t) => (100 * t) / timeline.span + '%'
  for (const [index, c] of timeline.clips.entries()) {
    const item = c.shot,
      duration = c.end - c.start
    function block(kind) {
      const button = document.createElement('button')
      button.className = kind
      button.dataset.index = index
      button.style.left = pct(c.start)
      button.style.width = 'max(1px, ' + pct(duration) + ' - 3px)'
      button.style.setProperty('--color', item.color)
      return button
    }
    const node = block('clip')
    if (item.fresh) node.classList.add('newSheet')
    if (item.changes.length) {
      const cuts = [item, ...item.changes].map((pen) => {
        const progress = (item.delay + (pen.at || 0) * (c.finish - c.write)) / duration
        return [pen.color, 100 * progress + '%']
      })
      const stops = cuts.map(([color, start], i) => color + ' ' + start + ' ' + (cuts[i + 1]?.[1] || '100%'))
      node.style.setProperty('--ink-track', 'linear-gradient(to right,' + stops.join(',') + ')')
      node.classList.add('multi')
    }
    const swatch = item.text.trim() ? item.color : '#575b64'
    const tint = 'color-mix(in srgb,' + swatch + ' 14%,white)'
    node.style.setProperty('--color', tint)
    node.style.setProperty('--outline', 'color-mix(in srgb,' + swatch + ' 32%,white)')
    node.style.setProperty('--paint', item.color)
    node.title =
      'Shot ' + two(index + 1) + ' · ' + clock(c.start) + ' to ' + clock(c.end) + ' · Drag to reorder'
    const tool = item.text.trim()
      ? '<svg class="tool" viewBox="0 0 24 32" aria-hidden="true">' + penIcons[item.tool] + '</svg>'
      : ''
    node.innerHTML =
      '<span class="lead"></span><span class="tail"></span>' +
      tool +
      '<b></b><small></small><span class="seconds"></span><span class="trim left" title="Drag to delay writing" data-trim="lead"></span><span class="trim right" title="Drag to retime. Shift-drag to adjust hold" data-trim="retime"></span>'
    node.querySelector('.lead').style.width = (item.delay / duration) * 100 + '%'
    node.querySelector('.tail').style.width = item.text.trim() ? (item.hold / duration) * 100 + '%' : '0%'
    node.querySelector('b').dataset.short = item.text.trim().slice(0, 1)
    node.querySelector('b').textContent = item.text.trim() || (item.park ? 'Park' : 'Camera only')
    node.querySelector('small').textContent = item.text.trim()
      ? item.changes.length
        ? item.changes.length + 1 + ' pens'
        : item.tool
      : ''
    if (item.fresh) node.title += ' · Fresh sheet'
    node.setAttribute('aria-label', 'Shot ' + two(index+1) + ' · ' + (item.text.trim() || 'Camera only'))
    node.querySelector('.seconds').textContent = duration.toFixed(2) + 's'
    shots.push(node)
    for (const scene of cameraScenes(item)) {
      const cam = block('camClip')
      const length = scene.end - scene.at
      cam.style.left = pct(atTime(c, scene.at))
      cam.style.width = 'max(1px, ' + pct(duration * length) + ' - 3px)'
      cam.dataset.first = scene.first
      cam.dataset.end = scene.end
      cam.dataset.mode = scene.start.camera
      cam.title = scene.start.camera + ' · Double-click to add a keyframe'
      const caption = document.createElement('b')
      cam.append(caption)
      views.push(cam)
      cam.dataset.span = length
      for (const [k, key] of [scene.start, ...scene.keys].entries()) {
        const marker = document.createElement('button')
        marker.className = k ? 'key' : 'key startKey'
        marker.dataset.index = index
        marker.dataset.key = scene.first + k
        marker.style.left = pct(atTime(c, key.at ?? 0))
        const name = k ? 'Keyframe ' + k : 'Start keyframe'
        marker.title = name + ' · ' + clock(atTime(c, key.at ?? 0)) + (k ? ' · Drag to move' : '')
        marker.setAttribute('aria-label', 'Shot ' + two(index + 1) + ' · ' + scene.start.camera + ' · ' + name)
        views.push(marker)
      }
    }
  }
  el('clips').replaceChildren(...shots)
  el('cameraTrack').replaceChildren(...views)
  layoutRuler()
  highlight()
}

function changeZoom(value) {
  const scroll = el('timeline')
  const fraction = time / timeline.span
  const previous = el('track').offsetWidth * fraction - scroll.scrollLeft
  const zoom = el('trackZoom')
  slider('trackZoom', clamp(value, +zoom.min, +zoom.max))
  layoutRuler()
  scroll.scrollLeft = el('track').offsetWidth * fraction - previous
}

function bindDuration() {
  const dialog = el('durationDialog')
  const input = el('durationSeconds')
  const track = el('track')
  const handle = el('endHandle')
  function apply(seconds, keepScale = false) {
    dialog.close()
    pause()
    const oldSpan = timeline.span
    const scroll = el('timeline').scrollLeft
    if (seconds !== project.duration) {
      record()
      if (seconds == null) delete project.duration
      else project.duration = seconds
      rebuild()
      seek(Math.min(time, timeline.duration))
    }
    if (keepScale) {
      const zoom = el('trackZoom')
      slider('trackZoom', clamp(+zoom.value + Math.log2(timeline.span / oldSpan), +zoom.min, +zoom.max))
      layoutRuler()
      el('timeline').scrollLeft = scroll
    } else changeZoom(0)
  }
  function hint() {
    const delta = decimal(+input.value - timeline.contentEnd)
    el('durationHint').textContent = 'Shots end at ' + clock(timeline.contentEnd) + '. ' +
      (delta > 0 ? 'The last frame holds for ' + delta + 's.'
        : delta < 0 ? 'Playback and export stop early. Later shots stay editable.'
        : 'Fit to shots keeps the length in sync as you edit.')
  }
  function open() {
    pause()
    input.value = timeline.duration.toFixed(2)
    hint()
    dialog.showModal()
    input.focus()
    input.select()
  }
  el('total').onclick = open
  input.oninput = hint
  el('durationClose').onclick = () => dialog.close()
  el('autoDuration').onclick = () => apply(undefined)
  el('durationForm').onsubmit = (e) => {
    e.preventDefault()
    apply(+input.value)
  }
  let drag
  handle.onpointerdown = (e) => {
    if (e.button !== 0) return
    pause()
    drag = { x: e.clientX, scale: timeline.span / track.getBoundingClientRect().width }
    handle.setPointerCapture(e.pointerId)
  }
  handle.onpointermove = (e) => {
    if (!drag || !handle.hasPointerCapture(e.pointerId)) return
    const dx = e.clientX - drag.x
    if (Math.abs(dx) < 3 && !drag.seconds) return
    const target = timeline.duration + dx * drag.scale
    drag.seconds = Math.max(0.01, decimal(target))
    if (snapping && !e.altKey && Math.abs(target - timeline.contentEnd) < 5 * drag.scale)
      drag.seconds = timeline.contentEnd
    track.style.setProperty('--end', 100 * drag.seconds / timeline.span + '%')
    el('total').textContent = clock(drag.seconds)
  }
  handle.onpointerup = () => {
    if (!drag) return
    const seconds = drag.seconds
    drag = null
    if (seconds) apply(seconds, true)
    else open()
  }
  handle.onlostpointercapture = () => {
    if (!drag) return
    drag = null
    layoutRuler()
    el('total').textContent = clock(timeline.duration)
  }
  handle.onclick = e => { if (!e.detail) open() }
}

function bindTimeline() {
  bindDuration()
  const track = el('track'),
    guide = el('guide'),
    container = el('timeline')
  const zoom = el('trackZoom')
  slider('trackZoom', innerWidth <= 700 ? 1.8 : 0)
  layoutRuler()
  zoom.oninput = () => changeZoom(+zoom.value)
  el('less').onclick = () => changeZoom(+zoom.value - 0.5)
  el('more').onclick = () => changeZoom(+zoom.value + 0.5)
  el('fit').onclick = () => changeZoom(0)
  el('snap').setAttribute('aria-pressed', snapping)
  el('snap').onclick = () => {
    snapping = !snapping
    el('snap').setAttribute('aria-pressed', snapping)
  }
  container.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        changeZoom(+zoom.value - e.deltaY * 0.008)
      } else if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        container.scrollLeft += e.deltaY
      }
    },
    { passive: false },
  )
  function timeFor(e, snap = true) {
    const rect = track.getBoundingClientRect()
    const scale = timeline.span / rect.width
    const raw = (e.clientX - rect.left) * scale
    if (snapping && snap && !e.altKey) {
      let distance = 6 * scale,
        closest
      for (const c of timeline.clips) {
        for (const target of [
          c.start,
          c.write,
          c.finish,
          c.end,
          ...c.shot.changes.map((p) => c.write + p.at * (c.finish - c.write)),
          ...c.shot.keys.map((key) => atTime(c, key.at)),
        ]) {
          if (Math.abs(target - raw) < distance) {
            closest = target
            distance = Math.abs(target - raw)
          }
        }
      }
      if (closest !== undefined) return closest
    }
    return clamp(snapping && !e.altKey ? Math.round(raw * fps()) / fps() : raw, 0, timeline.span)
  }
  const ruler = el('ruler')
  ruler.onpointerdown = (e) => {
    pause()
    ruler.setPointerCapture(e.pointerId)
    seek(timeFor(e))
  }
  ruler.onpointermove = (e) => {
    if (ruler.hasPointerCapture(e.pointerId)) seek(timeFor(e))
  }
  for (const lane of [el('clips'), el('cameraTrack')]) {
    lane.onclick = (e) => {
      if (e.target !== lane) return
      pause()
      seek(timeFor(e))
    }
  }
  function select(index) {
    pause()
    const c = timeline.clips[index]
    seek(Math.min(clipEnd(c), c.finish))
    poster = true
    showPanel('writing')
  }
  function guideAt(t, label) {
    guide.hidden = false
    guide.style.left = clamp(t / timeline.span, 0, 1) * 100 + '%'
    const text = guide.firstElementChild
    text.textContent = label
    text.style.transform =
      t / timeline.span > 0.9
        ? 'translateX(-100%)'
        : t / timeline.span < 0.1
          ? 'none'
          : 'translateX(-50%)'
  }
  let drag
  function finish() {
    if (!drag) return
    drag.node.classList.remove('dragging')
    if (drag.mode === 'key') drag.node.style.left = drag.left
    guide.classList.remove('keyGuide')
    guide.hidden = true
    drag = null
  }
  track.addEventListener('pointerdown', (e) => {
    const node = e.target.closest('.key,.clip')
    if (!node || node.classList.contains('startKey') || e.button !== 0 || drag) return
    pause()
    const index = Number(node.dataset.index)
    const k = Number(node.dataset.key)
    const mode = node.classList.contains('key') ? 'key' : e.target.dataset.trim || 'move'
    drag = { node, mode, index, k, x: e.clientX, left: node.style.left, scroll: container.scrollLeft, id: e.pointerId }
    track.setPointerCapture(e.pointerId)
  })
  track.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    const { index, mode, node } = drag
    if (!drag.moved && Math.abs(e.clientX - drag.x) < 4) return
    drag.moved = true
    node.classList.add('dragging')
    const viewport = container.getBoundingClientRect()
    if (e.clientX < viewport.left + 24) container.scrollLeft -= 12
    if (e.clientX > viewport.right - 24) container.scrollLeft += 12
    const c = timeline.clips[index]
    const raw =
      ((e.clientX - drag.x + container.scrollLeft - drag.scroll) / track.offsetWidth) * timeline.span
    const diff = snapping && !e.altKey ? Math.round(raw * fps()) / fps() : raw
    if (mode === 'move') {
      const at = timeFor(e, false)
      const gap = !timeline.clips.some(other => at >= other.start && at < other.end)
      if (gap || (c.shot.startAt && at >= c.start && at < c.end)) {
        const before = timeline.clips.findLast(other => other !== c && other.end <= at)
        const start = Math.max(before?.end ?? 0, c.start + diff)
        const insert = timeline.clips.indexOf(before) + 1
        drag.to = insert - (insert > index ? 1 : 0)
        drag.startAt = start
        guideAt(start, clock(start))
        return
      }
      drag.startAt = undefined
      let insert = timeline.clips.findIndex((other) => at < (other.start + other.end) / 2)
      if (insert === -1) insert = timeline.clips.length
      drag.to = insert - (insert > index ? 1 : 0)
      guideAt(timeline.clips[insert]?.start ?? timeline.contentEnd, 'Shot ' + two(drag.to + 1))
    } else if (mode === 'key') {
      // A move cannot cross a scene boundary or replace a neighbouring key.
      const keys = c.shot.keys
      const min = atTime(c, keys[drag.k - 2]?.at ?? 0)
      const max = atTime(c, keys[drag.k]?.at ?? 1)
      const gap = Math.min(1 / fps(), (max - min) / 3)
      const target = clamp(atTime(c, keys[drag.k - 1].at) + diff, min + gap, keys[drag.k] ? max - gap : clipEnd(c))
      drag.at = localFraction(c, target)
      node.style.left = 100 * target / timeline.span + '%'
      guide.classList.add('keyGuide')
      guideAt(target, clock(target))
    } else if (mode === 'lead') {
      drag.patch = { delay: clamp(c.shot.delay + diff, 0, 600) }
      guideAt(c.start + drag.patch.delay, 'Delay ' + decimal(drag.patch.delay) + 's')
    } else {
      if (e.shiftKey || !c.base) {
        const hold = clamp(c.shot.hold + diff, 0, 600)
        drag.patch = { hold }
        guideAt(c.finish + hold, 'Hold ' + decimal(hold) + 's')
      } else {
        const speed = clamp(c.base / Math.max(0.0001, c.finish - c.write + diff), 0.1, 10)
        drag.patch = { speed }
        guideAt(
          c.write + c.base / speed + c.shot.hold,
          decimal(c.base / speed) + 's · ' + decimal(speed) + '×',
        )
      }
    }
  })
  track.addEventListener('pointercancel', finish)
  track.addEventListener('lostpointercapture', (e) => {
    if (drag?.id === e.pointerId) finish()
  })
  track.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    const { index, k, mode, moved, to, patch, at, startAt } = drag
    finish()
    if (!moved) {
      if (mode === 'key') gotoKey(index, k)
      else select(index)
      return
    }
    if (mode === 'move') {
      if (to === index && startAt == null) return
      record()
      const [item] = project.shots.splice(index, 1)
      if (startAt > 0) item.startAt = startAt
      else delete item.startAt
      project.shots.splice(to, 0, item)
      newSelection(to)
      showPanel('writing')
    } else if (mode === 'key') {
      const shot = project.shots[index]
      if (shot.keys[k - 1].at === at) return
      record()
      shot.keys[k - 1].at = at
      updateKeys()
    } else if (patch) {
      record()
      Object.assign(project.shots[index], patch)
      newSelection(index)
      showPanel('writing')
    }
  })
  track.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button) return
    const index = +button.dataset.index
    if (button.classList.contains('camClip')) {
      pause()
      const c = timeline.clips[index]
      const first = +button.dataset.first
      const begin = first ? atTime(c, c.shot.keys[first - 1].at) : c.start
      const end = +button.dataset.end === 1 ? clipEnd(c) : atTime(c, +button.dataset.end) - 0.0001
      seek(e.detail === 0 ? begin : clamp(timeFor(e), begin, end))
      showPanel('camera')
      if (e.detail === 2) toggleKey(true)
    } else if (e.detail === 0 || button.classList.contains('startKey')) {
      if (button.classList.contains('key')) gotoKey(index, +button.dataset.key)
      else select(index)
    }
  })
}
function rebuild(preserve) {
  timeline = compile(project)
  configureRender(project.quality)
  syncPlotter(preserve)
  buildTrack()
  inspect(preserve)
  store()
}
function revealPlayhead() {
  if (clean) return
  const container = el('timeline')
  const x = (el('track').offsetWidth * time) / timeline.span
  if (x < container.scrollLeft || x > container.scrollLeft + container.clientWidth - 20)
    container.scrollLeft = Math.max(0, x - Math.min(120, container.clientWidth / 3))
}
let lastRefresh = 0,
  frameCount = 0,
  measureStart = 0
function seek(seconds, scroll = false) {
  resetPreview()
  time = clamp(seconds, 0, timeline.span)
  const index = currentClip(timeline, time)
  const changed = index !== active
  if (changed) {
    active = index
    inspect()
    lastGroup = null
  }
  if (!playing || changed || wordField.inert !== inGap()) {
    syncGap()
    highlight()
  }
  if (lastInk !== currentInk()) syncColor()
  const refresh = !playing || performance.now() - lastRefresh > 85
  if (refresh) {
    if (!playing || panel === 'camera') updateCameraPanel()
    el('time').textContent = clock(time)
    el('ruler').setAttribute('aria-valuenow', time.toFixed(3))
    lastRefresh = performance.now()
  }
  el('cursor').style.left = (time / timeline.span) * 100 + '%'
  if (scroll && refresh) revealPlayhead()
  draw(time)
}
function pause() {
  const wasPlaying = playing
  playing = false
  if (wasPlaying) {
    resize()
    updateCameraPanel()
    el('time').textContent = clock(time)
    el('fpsLabel').textContent = fps() + ' fps'
  }
  poster = false
  cancelAnimationFrame(animation)
  clearTimeout(frameTimer)
  el('play').classList.remove('playing')
  el('play').setAttribute('aria-label', 'Play')
}
// Prefer display sync. A visible embedded preview may run its display
// callbacks at 1 Hz. Keep its transport moving while the callbacks stall.
let frameTimer,
  missed = 0,
  synced = 0
function queueFrame(previous) {
  animation = requestAnimationFrame(() => {
    clearTimeout(frameTimer)
    if (++synced > 4) missed = 0
    tick(performance.now())
  })
  if (document.hidden) return
  const gap = missed >= 2 ? 1000 / 60 : 56
  frameTimer = setTimeout(
    () => {
      cancelAnimationFrame(animation)
      missed++
      synced = 0
      tick(performance.now())
    },
    Math.max(0, Math.ceil(previous + gap - performance.now())),
  )
}
function tick(now) {
  if (!playing) return
  frameCount++
  if (now - measureStart >= 800) {
    el('fpsLabel').textContent = Math.round((frameCount * 1000) / (now - measureStart)) + ' fps'
    measureStart = now
    frameCount = 0
  }
  let next = (now - anchor) / 1000
  if (looping === 2 && next >= clip().end) {
    next = clip().start + ((next - clip().start) % (clip().end - clip().start))
    anchor = now - next * 1000
  }
  if (looping !== 2 && next >= timeline.duration) {
    if (looping) {
      next %= timeline.duration
      anchor = now - next * 1000
    } else {
      pause()
      next = timeline.duration
    }
  }
  seek(next, true)
  if (playing) queueFrame(now)
}
function togglePlay() {
  if (playing) {
    pause()
    return
  }
  resetPreview()
  if (looping === 2 && (poster || inGap() || time >= clip().end - 0.001)) seek(clip().start, true)
  else if (poster === 'full') seek(0, true)
  else if (poster && clip().start < timeline.duration) seek(clip().start, true)
  else if (time >= timeline.duration - 0.001) seek(0, true)
  poster = false
  playing = true
  resize()
  el('play').classList.add('playing')
  el('play').setAttribute('aria-label', 'Pause')
  missed = synced = 0
  measureStart = performance.now()
  frameCount = 0
  anchor = measureStart - time * 1000
  queueFrame(measureStart)
}
function changeShot(key, value, preserve) {
  pause()
  record(active + '-' + key)
  const before = clip()
  const fraction = (time - before.write) / (before.finish - before.write || 1)
  const item = selected()
  if (key === 'start') {
    const earliest = timeline.clips[active - 1]?.end ?? 0
    item.delay = Math.min(item.delay, Math.max(0, value - earliest))
    if (value - item.delay > earliest) item.startAt = value - item.delay
    else delete item.startAt
  }
  else if (key === 'drawTime') item.speed = clamp(before.base / value, 0.1, 10)
  else item[key] = value

  rebuild(preserve)
  let t = clip().write + clamp(fraction, 0, 1) * (clip().finish - clip().write)
  if (['text', 'size', 'x', 'y', 'alternate', 'tool', 'color', 'park'].includes(key)) t = clip().finish
  if (key === 'start') t = clip().write
  seek(Math.min(clip().end - 0.00001, t))
  poster = true
}
function newSelection(next) {
  active = next
  rebuild()
  lastGroup = null
  seek(Math.min(clip().finish, clip().end - 0.0001), true)
  poster = true
  el('inspector').scrollTop = 0
}
function add(duplicate) {
  if (project.shots.length >= 100) {
    toast('This sequence has reached 100 shots.')
    return
  }
  pause()
  record()
  const item = duplicate
    ? structuredClone(selected())
    : shot('Text', { size: 40, tool: selected().tool, color: selected().color })
  let at = duplicate ? active + 1 : project.shots.length
  if (duplicate) delete item.startAt
  else if (inGap()) {
    item.startAt = time
    at = time < clip().start ? 0 : active + 1
  }
  project.shots.splice(at, 0, item)
  newSelection(at)
  showPanel('writing')
  el('text').focus()
  el('text').select()
}
function move(direction) {
  pause()
  record()
  const [item] = project.shots.splice(active, 1)
  project.shots.splice(active + direction, 0, item)
  newSelection(active + direction)
}
function replace(next) {
  pause()
  record()
  project = next
  newSelection(0)
  resize()
  el('projectDialog').close()
}
function newSequence() {
  const { ratio, quality } = project
  const blank = { ratio, quality, bed: 'Auto', duration: 10, shots: [shot('')] }
  emptySequence = JSON.stringify(blank)
  replace(blank)
  showPanel('writing')
  el('text').focus()
}
function hideUI(value) {
  clean = value
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  document.body.classList.toggle('clean', clean)
  resize()
}

function setup() {
  for (const name of Object.keys(pens)) el('tool').add(new Option(name, name))
  for (const name of Object.keys(cameras)) el('camera').add(new Option(name, name))
  const names = {
    '16:9': '16:9 · Landscape',
    '9:16': '9:16 · Reel',
    '1:1': '1:1 · Square',
    '4:5': '4:5 · Portrait',
    '3:2': '3:2 · Landscape',
    A4: 'A4 · Landscape',
  }
  el('bed').add(new Option('Match frame', 'Auto'))
  el('bed').add(new Option('Custom', 'Custom'))
  for (const [name, title] of Object.entries(names)) {
    const button = document.createElement('button')
    button.dataset.ratio = name
    button.title = title
    const [w, h] = ratios[name]
    const rect = document.createElement('span')
    rect.style.width = (w / Math.max(w, h)) * 16 + 'px'
    rect.style.height = (h / Math.max(w, h)) * 16 + 'px'
    button.append(rect, document.createTextNode(name))
    el('formats').append(button)
    el('bed').add(new Option(title, name))
  }
  for (const [name, color] of Object.entries(colors)) {
    const swatch = document.createElement('button')
    swatch.style.setProperty('--swatch', color)
    swatch.dataset.color = color
    swatch.title = name
    swatch.setAttribute('aria-label', name)
    swatch.onclick = () => editInk('color', color)
    el('palette').append(swatch)
  }
  const label = document.createElement('label')
  label.className = 'custom'
  label.title = 'Custom colour'
  const custom = document.createElement('input')
  custom.type = 'color'
  custom.id = 'customColor'
  custom.setAttribute('aria-label', 'Custom colour')
  custom.oninput = () => editInk('color', custom.value)
  label.append(custom)
  el('palette').append(label)
}
function bind() {
  el('undo').onclick = () => restore(undo, redo)
  el('redo').onclick = () => restore(redo, undo)
  el('play').onclick = togglePlay
  el('loop').onclick = () => {
    looping = (looping + 1) % 3
    el('loop').classList.toggle('shotLoop', looping === 2)
    el('loop').setAttribute('aria-pressed', looping !== 0)
    el('loop').title = ['Loop sequence', 'Loop selected shot', 'Turn looping off'][looping]
    toast(['Loop off', 'Loop sequence', 'Loop selected shot'][looping])
  }
  el('restart').onclick = () => {
    pause()
    seek(0, true)
  }
  el('forward').onclick = () => {
    pause()
    const next = timeline.clips.find(c => c.start > time + 1e-7)
    seek(Math.min(next?.start ?? timeline.duration, timeline.duration), true)
  }
  el('add').onclick = el('insertShot').onclick = () => add(false)
  el('copy').onclick = () => add(true)
  el('remove').onclick = () => {
    if (project.shots.length === 1) return
    pause()
    record()
    project.shots.splice(active, 1)
    newSelection(Math.min(active, project.shots.length - 1))
  }
  el('earlier').onclick = () => move(-1)
  el('later').onclick = () => move(1)
  bindPlotter()
  el('type').onclick = () => {
    showPanel('writing')
    openMenu(el('alternate'), el('type'))
  }
  el('empty').onclick = () => {
    changeShot('text', '')
    el('text').focus()
  }
  el('text').onfocus = () => {
    if (playing) pause()
  }
  el('text').onkeydown = (e) => {
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) {
      e.preventDefault()
      el('text').blur()
    }
  }
  bindCamera()
  bindTimeline()
  el('speedRange').oninput = (e) => changeShot('speed', +e.target.value)
  for (const input of [...fields, el('start'), el('drawTime')]) {
    input.oninput = () => {
      if (input.type === 'number' && (!input.value || +input.value < +input.min || +input.value > +input.max))
        return
      const value =
        input.type === 'checkbox' ? input.checked : input.type === 'number' ? +input.value : input.value
      if (input.id === 'tool') editInk('tool', value)
      else if (input.id === 'camera') editMode(value)
      else if (cameraFields.includes(input.id)) editCamera({ [input.id]: value }, input)
      else changeShot(input.id, value, input)
    }
    if (input.type === 'number') {
      input.onblur = () => inspect()
      input.onkeydown = (e) => {
        if (e.key === 'Enter') input.blur()
      }
    }
  }
  el('hide').onclick = () => hideUI(true)
  el('newQuick').onclick = el('newSequence').onclick = newSequence
  el('projectOpen').onclick = () => {
    if (playing) pause()
    const previous = lastSequence()
    el('resume').hidden = !previous
    el('resume').onclick = () => {
      replace(previous)
      showPanel('writing')
    }
    el('projectDialog').showModal()
  }
  el('save').onclick = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'Draft-sequence.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 20000)
    el('projectDialog').close()
  }
  el('open').onclick = () => el('projectFile').click()
  el('projectFile').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      replace(normalizeProject(JSON.parse(await file.text())))
    } catch {
      el('projectDialog').close()
      toast('Open a valid Draft sequence JSON file.')
    }
    e.target.value = ''
  }
  el('demo').onclick = () => {
    replace(demo())
    showPanel('writing')
  }
  el('portfolio').onclick = loadStory
  el('reel').onclick = () => {
    const next = overprintsReel(project.quality)
    reelPreview = JSON.stringify(next)
    replace(next)
    previewSpecimen()
  }
  el('insertInk').onclick = () => editInk()
  el('deleteInk').onclick = () => {
    const pen = currentInk()
    if (pen === selected()) return
    pause()
    record()
    selected().changes = selected().changes.filter((item) => item !== pen)
    rebuild()
    seek(Math.min(clipEnd(clip()), time))
  }
  el('fresh').onchange = () => changeShot('fresh', el('fresh').checked)
  el('paper').onchange = () => {
    pause()
    record()
    currentScene().start.paper = el('paper').checked
    store()
    draw(time)
  }
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.onclick = (e) => {
      if (e.target === dialog && !running) dialog.close()
    }
  }
  document.addEventListener('keydown', (e) => {
    if (running || document.querySelector('dialog[open]')) return
    if (e.key === 'Escape' && clean) {
      hideUI(false)
      return
    }
    if (e.target.matches('input,textarea,select') || e.defaultPrevented) return
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      e.shiftKey ? restore(redo, undo) : restore(undo, redo)
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === ' ') {
      e.preventDefault()
      togglePlay()
    }
    if (e.key.toLowerCase() === 'h') hideUI(!clean)
    if (e.key.toLowerCase() === 'k') toggleKey()
    if (e.key === 'Delete' && panel === 'camera' && keyIndex() >= 0) toggleKey()
    if (e.key === 'Home') {
      e.preventDefault()
      pause()
      seek(0, true)
    }
    if (e.key === 'End') {
      e.preventDefault()
      pause()
      seek(timeline.duration, true)
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      pause()
      seek(time + (e.shiftKey ? 1 : 1 / fps()) * (e.key === 'ArrowLeft' ? -1 : 1), true)
    }
  })
  gestures()
  exportsUI()
}

function resetPreview() {
  if (!previewPose) return
  previewPose = null
  el('resetPreview').hidden = true
}
function gestures() {
  const pointers = new Map()
  const distance = () => {
    const [a, b] = pointers.values()
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
  }
  const preview = () => previewPose ?? viewNow()
  function updateCamera(values) {
    if (running) return
    if (playing) pause()
    previewPose = pose({ ...preview(), ...values })
    el('resetPreview').hidden = false
    draw(time)
  }
  const zoom = (factor) => updateCamera({ zoom: preview().zoom * factor })
  el('view').onclick = () => {
    if (clean) hideUI(false)
  }
  canvas.onpointerdown = (e) => {
    if (clean || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)
  canvas.onpointermove = (e) => {
    const point = pointers.get(e.pointerId)
    if (!point || clean) return
    const dist = pointers.size === 2 ? distance() : 0
    const dx = e.clientX - point.x,
      dy = e.clientY - point.y
    point.x = e.clientX
    point.y = e.clientY
    if (!dx && !dy) return
    if (dist) zoom(distance() / dist)
    else {
      const k = 220 / Math.min(canvas.clientWidth, canvas.clientHeight)
      const yaw = preview().yaw - dx * k
      updateCamera({
        yaw: ((((yaw + 540) % 360) + 360) % 360) - 180,
        tilt: preview().tilt + dy * k,
      })
    }
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (clean) return
      e.preventDefault()
      zoom(Math.exp(-clamp(e.deltaY, -90, 90) * (e.ctrlKey ? 0.009 : 0.002)))
    },
    { passive: false },
  )
  el('resetPreview').onclick = canvas.ondblclick = () => {
    if (clean || !previewPose) return
    resetPreview()
    draw(time)
  }
}

function dimensions(short) {
  const [a, b] = ratios[project.ratio]
  const pixels = (n) => 2 * Math.round((short * n) / Math.min(a, b) / 2)
  return [pixels(a), pixels(b)]
}
function exportsUI() {
  const dialog = el('exportDialog')
  const fps = el('fps'),
    res = el('resolution')
  const message = el('exportMessage'),
    start = el('exportStart')
  const download = el('download')
  const range = el('range')
  const bounds = () =>
    range.value === 'shot'
      ? { offset: clip().start, duration: clip().end - clip().start }
      : { offset: 0, duration: timeline.duration }
  let check = 0
  async function details() {
    const id = ++check
    start.disabled = true
    const [width, height] = dimensions(+res.value)
    const format = await videoFormat(width, height, +fps.value)
    if (id !== check) return
    el('exportInfo').textContent = format
      ? format + '  ·  ' + clock(bounds().duration) + '  ·  ' + project.ratio + '  ·  No UI'
      : 'Video encoding is unavailable in this browser. Try desktop Chrome.'
    start.disabled = !format
    start.textContent = 'Export ' + (format || 'video')
  }
  range.onchange = res.onchange = details
  fps.onchange = () => {
    el('fpsLabel').textContent = fps.value + ' fps'
    details()
  }
  el('exportOpen').onclick = () => {
    if (playing) pause()
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl)
      downloadUrl = null
    }
    range.value = 'full'
    range.options[1].textContent = 'Shot ' + two(active + 1) + ' only'
    el('exportQuality').value = project.quality
    for (const entry of res.options) {
      entry.textContent = dimensions(+entry.value).join(' × ') + (entry.value === '540' ? ' · Test' : '')
    }
    message.textContent = ''
    download.hidden = true
    el('settings').hidden = false
    start.hidden = false
    details()
    dialog.showModal()
  }
  dialog.oncancel = (e) => {
    if (running) e.preventDefault()
  }
  el('cancel').onclick = () => running?.abort()
  start.onclick = async () => {
    if (running) return
    running = new AbortController()
    const [width, height] = dimensions(+res.value)
    start.hidden = el('settings').hidden = el('exportClose').hidden = true
    el('progress').hidden = el('cancel').hidden = false
    el('progress').value = 0
    message.textContent = 'Rendering…'
    try {
      rendered = null
      configureRender(el('exportQuality').value)
      const { offset, duration } = bounds()
      const upper = range.value === 'shot' ? clipEnd(clip()) : timeline.duration
      const factor =
        el('exportQuality').value === 'ultra' && rig.hardware
          ? Math.min(2, Math.sqrt(9e6 / (width * height)))
          : 1
      rig.resize(Math.round(width * factor), Math.round(height * factor))
      const video = factor > 1 ? document.createElement('canvas') : canvas
      let ctx
      if (video !== canvas) {
        video.width = width
        video.height = height
        ctx = video.getContext('2d', { alpha: false })
        ctx.imageSmoothingQuality = 'high'
      }
      const result = await renderVideo({
        canvas: video,
        draw(seconds) {
          draw(Math.min(upper, offset + seconds))
          if (ctx) ctx.drawImage(canvas, 0, 0, width, height)
        },
        width,
        height,
        duration,
        fps: +fps.value,
        signal: running.signal,
        progress: (p) => {
          el('progress').value = p
          message.textContent = 'Rendering ' + Math.floor(p * 100) + '%'
        },
      })
      downloadUrl = URL.createObjectURL(result.blob)
      const file = 'Draft-' + project.ratio.replace(':', 'x') + '.' + result.extension
      download.href = downloadUrl
      download.download = file
      download.textContent = 'Download ' + result.extension.toUpperCase()
      download.hidden = false
      el('exportInfo').textContent =
        width +
        ' × ' +
        height +
        '  ·  ' +
        fps.value +
        ' fps  ·  ' +
        (result.blob.size / 1e6).toFixed(1) +
        ' MB'
      message.textContent = 'Video ready'
    } catch (error) {
      start.hidden = el('settings').hidden = false
      message.textContent =
        error.name === 'AbortError'
          ? 'Export cancelled.'
          : 'Export failed. Try a smaller resolution. ' + error.message
    } finally {
      running = null
      configureRender(project.quality)
      el('exportClose').hidden = false
      el('progress').hidden = el('cancel').hidden = true
      resize()
    }
  }
}

async function init() {
  setup()
  project = specimen(innerWidth <= 700 ? '9:16' : '16:9')
  openingPreview = JSON.stringify(project)
  rig = await makeRig(canvas, paper)
  detail = detailRenderer(!rig.hardware)
  el('fpsLabel').title =
    'Measured during playback · Export rate while paused · ' + (rig.hardware ? 'WebGL' : 'Software rendering')
  time = 0
  rebuild()
  historyButtons()
  resize()
  bind()
  installMenus()
  previewSpecimen()
  el('loading').hidden = true
  new ResizeObserver(() => {
    resize()
    layoutRuler()
    revealPlayhead()
    if (panel === 'plotter') syncPlotter()
  }).observe(el('view'))
}
init().catch((error) => {
  console.error(error)
  el('loading').textContent = 'Could not load the 3D plotter. ' + error.message
})
