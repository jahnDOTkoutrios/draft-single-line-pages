import { preload, warm, ready, catalogue, presetShot, neutral } from './rig-presets.js'
import { toolLabel } from './silicone.js?v=2'
import { drafts, videoCache } from './storage.js'
import { attachFile, prepareFile, projectFiles, resetFile } from './files.js?v=2'
import { installMenus, openMenu, showPicker } from './menus.js?v=11'
import { specimen, overprintsReel } from './specimen.js?v=4'
import { pose, poseAt, cleanKeys, cameraScenes, importKeys, changeView, shotTransition, dragView } from './keyframes.js?v=3'
import { makeRig, cameras } from './rig.js?v=74'
import { tracePreview } from './trace-preview.js'
import {
  detailRenderer,
  penAt,
  cleanChanges,
  ratios,
  sheet,
  compile,
  currentClip,
  position,
  focusPoint,
  paperRenderer,
  clamp,
} from './sequence.js?v=25'
import { toolArt as penIcons, machineArt } from './tool-art.js?v=8'
import { machines, machineOf, doublePen, secondInk, toolsFor, convert, cameraName, readTool } from './machines.js?v=36'
import { gelProfiles, defaultGelForm } from './gel-profiles.js?v=3'
import { study, crossCuts } from './study.js'
import { videoFormat, renderVideo } from './export.js?v=9'

const el = (id) => document.getElementById(id)
let canvas
const frame = el('frame'),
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
const parseProject = raw => normalizeProject(JSON.parse(raw))
const vault = drafts(parseProject, showSaveState)
let initialized = false,
  rememberQueued = false,
  lastViewSave = 0
let openingPreview, reelPreview, emptySequence
let editingDraft = false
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
let anchor, animation, timer, lastGroup, lastEdit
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
  // Keep the editable specimen upright in a reel. Swap only untouched
  // layout values and keep the user's text, palette and custom keyframes.
  if (project.story === 'machines' && ratio !== project.ratio && bed === 'Auto' && project.bed === 'Auto') {
    const from = study(project.ratio).shots,
      to = study(ratio).shots
    project.shots.forEach((current, i) => {
      const ref = from[i],
        next = to[i]
      if (!ref || current.text !== ref.text) return
      current.text = next.text
      if (current.size === ref.size) current.size = next.size
      if (JSON.stringify(current.keys) === JSON.stringify(ref.keys)) current.keys = next.keys
      if (machineOf(current) !== ref.machine) return
      if (current.speed === ref.speed) current.speed = next.speed
      current.changes.forEach((stop, j) => {
        if (stop.at === ref.changes[j]?.at && next.changes[j]) stop.at = next.changes[j].at
      })
      current.changes = cleanChanges(current.changes, ref.machine)
    })
  }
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

// Keep each nozzle's last adjustment, including when a shot temporarily
// switches machines. Older gel projects predate the selector and used Solid.
function nozzleOptions(item) {
  const options = {}
  if (typeof item.gelForm === 'string' && Object.hasOwn(gelProfiles, item.gelForm))
    options.gelForm = item.gelForm
  for (const { setting } of Object.values(gelProfiles)) {
    if (!setting) continue
    const { key, min, max } = setting
    if (Number.isFinite(item[key])) options[key] = clamp(item[key], min, max)
  }
  return options
}

function normalizeProject(value) {
  if (
    typeof value?.ratio !== 'string' ||
    typeof value.bed !== 'string' ||
    !Object.hasOwn(ratios, value.ratio) ||
    !(value.bed === 'Auto' || value.bed === 'Custom' || Object.hasOwn(ratios, value.bed)) ||
    !Array.isArray(value.shots) ||
    !value.shots.length ||
    value.shots.length > 100
  )
    throw Error('Invalid sequence')
  const shots = value.shots.map((item) => {
    const machine = item.machine ?? 'plotter'
    if (
      typeof item.text !== 'string' ||
      item.text.length > 400 ||
      typeof item.color !== 'string' ||
      typeof item.tool !== 'string' ||
      typeof item.camera !== 'string' ||
      typeof machine !== 'string' ||
      !Object.hasOwn(machines, machine) ||
      !machines[machine].tools.includes(readTool(item.tool, machine)) ||
      !Object.hasOwn(cameras, item.camera) ||
      !/^#[a-f0-9]{6}$/i.test(item.color) ||
      typeof item.park !== 'boolean'
    )
      throw Error('Invalid shot')
    const result = shot(item.text)
    if (item.rig!=null) {
      if (!catalogue.some(r=>r.id===item.rig && machine===r.machine)) throw Error('Unknown rig preset')
      result.rig = item.rig
    }
    for (const input of fields) {
      const k = input.id,
        v = item[k] ?? result[k]
      if (input.type === 'number') {
        const min = k === 'yaw' ? -180 : +input.min
        const max = k === 'tilt' ? 90 : k === 'yaw' ? 180 : +input.max
        if (!Number.isFinite(v)) throw Error('Invalid ' + k)
        result[k] = clamp(v, min, max)
        continue
      }
      if (input.tagName === 'SELECT' && !Array.from(input.options).some((option) => option.value === v))
        throw Error('Invalid ' + k)
      result[k] = v
    }
    if (item.machine) result.machine = machine
    result.tool = readTool(item.tool, machine)
    result.changes = cleanChanges(item.changes, machine)
    if (Number.isFinite(item.layers)) result.layers = clamp(Math.round(item.layers), 1, 6)
    if (Number.isFinite(item.cutDepth)) result.cutDepth = clamp(item.cutDepth, 0.3, 2.5)
    if (Number.isFinite(item.spread)) result.spread = clamp(item.spread, 6, 32)
    if (Number.isFinite(item.stitchPitch)) result.stitchPitch = clamp(item.stitchPitch, 0.8, 9)
    Object.assign(result, nozzleOptions(item))
    if (machine === 'gel') result.gelForm ??= 'solid'
    if (item.drained === true) result.drained = true
    result.fresh = item.fresh === true
    result.paper = item.paper === true
    if ([0.3, 0.6, 1.2].includes(item.transition)) result.transition = item.transition
    result.keys = importKeys(result, item.keys)
    if (/^#[a-f0-9]{6}$/i.test(item.color2)) result.color2 = item.color2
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
    story: ['specimen', 'ecal-2027', 'machines', 'cross-cuts'].includes(value.story)
      ? value.story
      : undefined,
  }
}
function showSaveState(mode, stamp, recovered, invalid) {
  const at = stamp ? new Date(stamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
  let label = 'Save',
    desc = 'Edits save automatically in this browser.'
  if (mode === 'localStorage') {
    label = 'Saved'
    desc = at ? 'Autosaved at ' + at + ' in this browser.' : 'Saved in this browser.'
  } else if (mode === 'sessionStorage' || mode === 'history') {
    label = 'Tab only'
    desc = 'Saved for this tab only. Download or copy the project before closing it.'
  } else if (mode === 'failed') {
    label = 'Save needed'
    desc = 'This browser blocked autosave. Download or copy the project before leaving.'
  }
  if (recovered) desc = 'Restored your previous backup. ' + desc
  if (invalid) desc += ' An unreadable draft is available below.'
  el('saveLabel').textContent = label
  el('saved').textContent = desc
  el('saved').hidden = !mode && !invalid && !recovered
  el('saveStatus').dataset.mode = invalid || recovered ? 'warning' : mode || 'new'
  el('saveStatus').setAttribute('aria-description', desc + ' Open project options.')
  if (mode === 'failed' || recovered || (invalid && !mode)) toast(desc)
}
function flushView() {
  if (!initialized || !editingDraft || !timeline) return
  lastViewSave = performance.now()
  vault.remember({
    active,
    time,
    poster,
    panel,
    zoom: +el('trackZoom').value,
    fps: el('fps').value,
    resolution: el('resolution').value,
    exportQuality: el('exportQuality').value,
    videoSound: el('videoSound').checked,
  })
}
function rememberView() {
  if (!initialized || rememberQueued) return
  rememberQueued = true
  queueMicrotask(() => {
    rememberQueued = false
    flushView()
  })
}
function store() {
  if (!initialized) return
  const current = JSON.stringify(project)
  editingDraft = current !== openingPreview && current !== motionPreview && current !== reelPreview && current !== emptySequence
  if (!editingDraft) {
    showSaveState()
    return
  }
  vault.save(project)
  rememberView()
}
function offerResume() {
  const draft = vault.current()
  el('resume').hidden = !draft || editingDraft
  if (el('resume').hidden) return
  el('resume').onclick = () => {
    const view = vault.view()
    // Resuming an existing revision must not rotate its recovery copy.
    record()
    project = parseProject(draft.raw)
    editingDraft = true
    active = 0
    refreshProject()
    resize()
    el('projectDialog').close()
    showSaveState(draft.scope, draft.savedAt, false, !!vault.invalid())
    if (Number.isFinite(view?.zoom)) changeZoom(view.zoom)
    seek(Number.isFinite(view?.time) ? view.time : clip().finish, true)
    showPanel(['writing', 'camera', 'plotter'].includes(view?.panel) ? view.panel : 'writing')
    poster = view?.poster === 'full' ? 'full' : view?.poster === true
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
function frameAt(seconds, preview = !playing && !running ? previewPose : null) {
  const index = currentClip(timeline, seconds),
    section = timeline.clips[index]
  seconds = clamp(seconds, section.start, section.end)
  const point = position(section, seconds)
  const fraction = localFraction(section, seconds)
  const camera = { ...section.shot, ...poseAt(section.shot, fraction) }
  if (preview) Object.assign(camera, preview)
  let scene = section
  for (const key of section.shot.keys) {
    if (key.at > fraction + 1e-9) break
    if (key.scene || key.ease === 'cut') scene = key
    if (key.scene) camera.paper = key.paper
  }
  const previous = timeline.clips[index - 1]
  const move = preview ? null : shotTransition(previous, section, fraction)
  if (move) {
    Object.assign(camera, move)
    // A fresh sheet can reset the carriage. Start from the last visible tool
    // position rather than jumping to the next shot's parked head.
    if (move.fromCamera === 'Follow pen' || move.fromCamera === 'Pen mount') {
      const tip = position(previous, previous.end)
      const tracking = move.fromCamera === 'Follow pen'
      const center = tracking ? focusPoint(previous, previous.end) : tip
      camera.priorTool = { x: center.x, z: center.z, y: tracking
        ? previous.machine === 'gel' ? 0.326 + tip.h : 0.44
        : 0.361 + tip.h }
    }
  }
  const focus = camera.follow || camera.camera === 'Follow pen' ? focusPoint(section, seconds) : point
  const pen = section.swap && point.time < 0.16 ? section.previous : penAt(section, point.time)
  const shot = {
    ...camera,
    tool: pen.tool,
    color: pen.color,
    color2: pen.color2,
    timeline,
    index,
    layerStart: section.layerStart,
    speed: section.shot.speed,
    machine: section.machine,
    drained: section.shot.drained,
    seconds,
  }
  return { section, index, scene, shot, point, focus }
}
const stills=new Map()
let firstStill=1
for (const item of catalogue){
  stills.set(item.id,{first:firstStill,count:item.count})
  firstStill+=item.count
}
const pressed=id=>el(id).getAttribute('aria-pressed')==='true'
function useViewport(){
  el('compareTake').setAttribute('aria-pressed','false')
  el('still').hidden=true
}
function listen(at,reset=false){
  const audio=el('soundtrack')
  if(!audio.src||!playing||!pressed('playMix')||running||at>=848/24){
    audio.pause()
    return
  }
  if(reset||Math.abs(audio.currentTime-at)>.13) audio.currentTime=at
  if(audio.paused) audio.play().catch(e=>{if(e.name!=='AbortError'){
    el('playMix').textContent='Mix off'
    el('playMix').setAttribute('aria-pressed','false')
    toast('Could not play the reference sound.')
  }})
}
function draw(seconds, preview) {
  const { section, index, shot, point, focus } = frameAt(seconds, preview)
  const compare=!running && shot.rig && pressed('compareTake')
  el('still').hidden=!compare
  if(compare){
    const {first,count}=stills.get(shot.rig)
    const frame=first+clamp(Math.floor(point.time*24+1e-6),0,count-1)
    const video=el('still').firstElementChild
    const sourceTime=(frame-1)/24
    if(Math.abs(video.currentTime-sourceTime)>.001)video.currentTime=sourceTime
    return
  }
  if (shot.rig) {
    rendered=null
    if(!ready(shot.rig)){
      preload(shot.rig).then(()=>{ if(!playing && !running && selected().rig===shot.rig)draw(time) })
        .catch(error=>toast(error.message))
      return
    }
    rig.render(shot,point,focus)
    return
  }
  const updated = paint(timeline, index, point)
  if (
    !updated &&
    (running || playing) &&
    rendered === section &&
    point.time === section.base &&
    section.lastTime === point.time &&
    !section.shot.transition && !section.shot.keys.length
  )
    return
  paper.detail = playing
    ? null
    : detail(timeline, index, point, shot, renderQuality, Math.max(canvas.width, canvas.height))
  rig.render(shot, point, focus, updated, paper.detail)
  rendered = section
  section.lastTime = point.time
}
function resize() {
  if (!rig || running) return
  const [a, b] = ratios[project.ratio]
  const margin = clean ? 0 : innerWidth <= 700 ? 14 : 34
  const vertical = clean ? 0 : 45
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
// Keep the rack values for saved projects and machine round trips. Gel has
// one finish, so only the colour varies between stops in a shot.
function toolIcon(machine, tool) {
  return penIcons[machine === 'gel' ? 'Polished silicone' : tool]
}
function colorName(color) {
  return Object.keys(colors).find(name => colors[name] === color.toLowerCase()) ?? color
}
function gelCaption(shot) {
  const shape = gelProfiles[shot.gelForm ?? defaultGelForm].name
  const count = new Set([shot, ...shot.changes].map(stop => stop.color.toLowerCase())).size
  return shape + ' · ' + (count > 1 ? count + ' colours' : colorName(shot.color))
}
function inkList() {
  const c = clip()
  const gel = c.machine === 'gel'
  const noun = gel ? 'Colour' : machines[c.machine].noun
  el('inkStops').replaceChildren(
    ...[selected(), ...selected().changes].map((pen, index) => {
      const stop = document.createElement('button')
      const at = c.write + (pen.at || 0) * (c.finish - c.write)
      const stamp = clock(at)
      const name = gel ? colorName(pen.color) : toolLabel(pen.tool)
      stop.setAttribute('aria-label', noun + ' ' + (index + 1) + ' · ' + name + ' · ' + stamp)
      stop.style.setProperty('--paint', pen.color)
      stop.style.setProperty('--paint2', pen.color2 ?? secondInk)
      stop.innerHTML = '<svg viewBox="0 0 24 32" aria-hidden="true">' + toolIcon(c.machine, pen.tool) + '</svg>'
      const start = document.createElement('span')
      start.textContent = stamp.startsWith('00:') ? stamp.slice(3).replace(/^0/, '') + ' s' : stamp
      stop.append(start)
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
  const gel = c.machine === 'gel'
  const insert = !field || (playing && c.base > 0 && time > c.write && time < c.finish)
  if (playing && field && pen[field] === value) return
  if (playing && field && c.base && time >= c.finish) {
    toast('This pass is complete. Change ' + (gel ? 'colours' : 'tools') + ' during a stroke.')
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
    toast('Maximum 100 ' + (gel ? 'colour' : 'tool') + ' changes per shot')
    syncColor()
    return
  }
  if (!field) pause()
  record(field ? active + '-ink-' + field : undefined)
  if (insert) {
    const base = penAt(c, at * c.base)
    const stop = { at, tool: base.tool, color: base.color, color2: base.color2 }
    if (field) stop[field] = value
    item.changes = cleanChanges([...item.changes, stop], machineOf(item))
    time = c.write + at * (c.finish - c.write)
  } else if (field) pen[field] = value
  const fraction = clamp((time - c.write) / (c.finish - c.write || 1), 0, 1)
  if (playing && insert && c.machine === 'plotter') {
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
  if (!field) {
    const choice = gel ? 'colour' : c.machine === 'drill' ? 'cutter' : 'tool or colour'
    toast('Choose a ' + choice + ' for this change.')
  }
}
function inkEdges() {
  const strip = el('inkStops')
  strip.classList.toggle('earlier', strip.scrollLeft > 1)
  strip.classList.toggle('later', strip.scrollWidth - strip.clientWidth - strip.scrollLeft > 1)
}
function syncColor() {
  const item = currentInk()
  const tint = item.color
  lastInk = item
  el('tool').value = item.tool
  const strip = el('inkStops')
  let activeStop
  for (const [i, stop] of Array.from(strip.children).entries()) {
    const current = (i ? selected().changes[i - 1] : selected()) === item
    stop.setAttribute('aria-pressed', String(current))
    if (current) activeStop = stop
  }
  // Measure after the previous button has given up its timestamp.
  if (activeStop && strip.scrollWidth > strip.clientWidth)
    strip.scrollLeft = activeStop.offsetLeft - (strip.clientWidth - activeStop.clientWidth) / 2
  inkEdges()
  el('deleteInk').disabled = item === selected()
  for (const swatch of el('palette').children) {
    const checked = swatch.dataset.color
      ? item.color === swatch.dataset.color
      : !Object.values(colors).includes(item.color)
    swatch.setAttribute('aria-pressed', String(checked))
    swatch.style.setProperty('--swatch', swatch.dataset.color || item.color)
    if (!swatch.dataset.color) swatch.style.setProperty('--custom', checked ? tint : 'white')
  }
  el('secondInkField').hidden = item.tool !== doublePen
  el('secondInk').value = item.color2 ?? secondInk
  el('penArt').style.setProperty('--paint2', item.color2 ?? secondInk)
  el('customColor').value = tint
  el('penArt').style.setProperty('--paint', tint)
  el('penArt').innerHTML = '<svg viewBox="0 0 24 32" aria-hidden="true">' + toolIcon(clip().machine, item.tool) + '</svg>'
}
function configureRender(quality) {
  const bed = timeline.bed
  const sameBed =
    currentBed?.width === bed.width && currentBed?.depth === bed.depth && renderQuality === quality
  if (sameBed && previewMode === playing) return
  if (!sameBed) rig.setBed(bed, quality, timeline.clips[active]?.machine)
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
  rememberView()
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
const processSettings = {
  mirror: {
    key: 'spread',
    name: 'Spread',
    label: 'Width of light field',
    min: 6,
    max: 32,
    step: 1,
    unit: 'mm',
    value: 16,
  },
  drill: {
    key: 'cutDepth',
    name: 'Depth',
    label: 'Cut depth from the plate surface',
    min: 0.3,
    max: 2.5,
    step: 0.1,
    unit: 'mm',
    value: 1.6,
  },
  printer: {
    key: 'layers',
    name: 'Layers',
    label: 'Print layers',
    min: 1,
    max: 6,
    step: 1,
    unit: '',
    value: 1,
  },
  sewing: {
    key: 'stitchPitch',
    name: 'Pitch',
    label: 'Stitch spacing',
    min: 0.8,
    max: 9,
    step: 0.1,
    unit: 'mm',
    value: 3.2,
  },
}
function processSetting(shot) {
  const id = machineOf(shot)
  return id === 'gel' ? gelProfiles[shot.gelForm ?? defaultGelForm].setting : processSettings[id]
}
const machineIcon = (id) =>
  '<svg viewBox="0 0 32 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">' +
  machineArt[id] +
  '</svg>'
function syncMachine(preserve) {
  const shot = selected(),
    id = machineOf(shot),
    m = machines[id],
    setting = processSetting(shot)
  if (el('tool').dataset.machine !== id) {
    const gel = id === 'gel'
    const change = gel ? 'colour change' : 'tool change'
    el('tool').dataset.machine = id
    el('tool').closest('.line').hidden = gel
    const options = gel ? [] : toolsFor(shot).map(name => new Option(name, name))
    el('tool').replaceChildren(...options)
    el('toolLabel').textContent = m.noun
    el('inkStops').setAttribute('aria-label', gel ? 'Colours in this shot' : 'Tools in this shot')
    el('insertInk').setAttribute('aria-label', 'Add ' + change)
    el('insertInk').setAttribute('aria-description', 'Add a ' + change + ' at the playhead')
    el('deleteInk').setAttribute('aria-label', 'Remove ' + change)
    el('deleteInk').setAttribute('aria-description', 'Remove current ' + change)
    el('processName').textContent = m.action
    el('drawTime').setAttribute('aria-label', m.action)
    el('palette').hidden = id === 'drill'
    el('palette').setAttribute('aria-label', m.color + ' colour')
    el('modelNumber').textContent = m.model
    el('machineOpen').setAttribute('aria-label', 'Change machine, currently ' + m.label)
    for (const n of document.querySelectorAll('.modelName')) n.textContent = m.label
    for (const n of document.querySelectorAll('.modelArt')) n.innerHTML = machineIcon(id)
    for (const o of el('camera').options) o.textContent = cameraName(o.value, id)
    el('fresh').parentElement.lastChild.textContent = 'Start on fresh ' + m.surface
    el('park').parentElement.lastChild.textContent =
      id === 'plotter' ? 'Park pen after writing' : 'Park head after pass'
    el('paper').parentElement.lastChild.textContent = 'Frame ' + m.surface
  }
  el('studioFormRow').hidden = id !== 'gel'
  if (id === 'gel') {
    const nozzle = gelProfiles[shot.gelForm ?? defaultGelForm]
    if (el('studioForm').value !== nozzle.name) {
      el('studioForm').value = nozzle.name
      el('studioForm').setAttribute('aria-description', nozzle.label)
    }
  }
  el('studioBath').hidden = id !== 'gel'
  el('studioBath').textContent = shot.drained ? 'Refill gel' : 'Drain gel'
  el('processSetting').hidden = !setting
  if (setting) {
    // The slider can change units even when two shots use the same machine.
    if (el('processSetting').dataset.key !== setting.key) {
      el('processSetting').dataset.key = setting.key
      el('processLabel').textContent = setting.name
      el('processUnit').textContent = setting.unit
      for (const field of [el('processValue'), el('processRange')]) {
        field.min = setting.min
        field.max = setting.max
        field.step = setting.step
        field.setAttribute('aria-label', setting.label)
      }
    }
    const value = shot[setting.key] ?? setting.value
    slider('processRange', value)
    if (preserve !== el('processValue')) el('processValue').value = value
  }
  const boundary = active > 0 && machineOf(project.shots[active - 1]) !== id
  el('fresh').disabled = boundary
  el('fresh').checked = boundary || shot.fresh
}
function changeMachine(target, all) {
  const affected = project.shots.map((item, i) => (all || i === active) && machineOf(item) !== target)
  if (!affected.some(Boolean)) return
  const gap = inGap()
  const fraction = localFraction(clip(), time)
  record()
  project.shots.forEach((s, i) => {
    if (affected[i]) convert(s, target)
  })
  // Retime from measured travel. Keep cut points and camera keys intact
  // where the 0.1–10x speed range allows, including adjacent tool lifts.
  const next = compile(project)
  let limited = false
  for (const [i, c] of next.clips.entries()) {
    const old = timeline.clips[i]
    if (c.base === old.base || !c.base || !old.base) continue
    const speed = c.base / (old.finish - old.write)
    c.shot.speed = clamp(speed, 0.1, 10)
    if (c.shot.speed !== speed) limited = true
  }
  rebuild()
  seek(gap ? time : Math.min(clipEnd(clip()), atTime(clip(), fraction)), true)
  poster = all ? 'full' : true
  if (limited) toast('Some shots changed length at the speed limit.')
}
function openMachines(anchor) {
  if (playing) pause()
  const picker = el('machineMenuTemplate').content.firstElementChild.cloneNode(true)
  const [whole, single] = picker.querySelectorAll('#machineScope button')
  const options = picker.querySelector('#machineOptions')
  const machine = machineOf(selected())
  const uniform = project.shots.every((shot) => machineOf(shot) === machine)
  let all = uniform || inGap()
  single.disabled = inGap()
  single.textContent = 'Shot ' + two(active + 1)
  const rows = Object.entries(machines).map(([id, model]) => {
    const row = document.createElement('button')
    row.setAttribute('role', 'menuitemradio')
    row.tabIndex = -1
    row.className = 'pickerRow'
    row.dataset.model = id
    row.innerHTML = machineIcon(id) + model.label
    const tools = id === 'gel'
      ? Object.values(gelProfiles).map(profile => profile.name)
      : model.tools.map(toolLabel)
    row.setAttribute('aria-description', [model.model, model.description, tools.join(', ')].join(' · '))
    row.onclick = () => {
      menu.close(true)
      changeMachine(id, all)
    }
    options.append(row)
    return row
  })
  function scope(value) {
    all = value
    whole.setAttribute('aria-checked', String(all))
    single.setAttribute('aria-checked', String(!all))
    for (const row of rows)
      row.setAttribute('aria-checked', String((!all || uniform) && row.dataset.model === machine))
  }
  whole.onclick = () => scope(true)
  single.onclick = () => scope(false)
  scope(all)
  const menu = showPicker(anchor, picker, [whole, single, ...rows].filter(row => !row.disabled), {
    centered: anchor === el('machineOpen'),
    initial: rows.find((row) => row.dataset.model === machine),
  })
}
function bindMachines() {
  for (const anchor of [el('machineOpen'), el('chooseMachine')]) {
    anchor.onclick = () => openMachines(anchor)
    anchor.onkeydown = (event) => {
      if (event.key === ' ') event.stopPropagation()
      if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault()
        openMachines(anchor)
      }
    }
  }
  el('crossCuts').onclick = () => {
    replace({ ...crossCuts(project.ratio), quality: project.quality })
    showPanel('writing')
    seek(timeline.duration, true)
    poster = 'full'
  }
  el('study').onclick = () => {
    replace({ ...study(project.ratio), quality: project.quality })
    showPanel('writing')
    seek(atTime(timeline.clips[2], 0.66), true)
    poster = 'full'
  }
  el('tool').oninput = () => editInk('tool', el('tool').value)
  for (const input of [el('processRange'), el('processValue')]) {
    input.oninput = () => {
      const s = processSetting(selected())
      if (!s || !input.value || !input.validity.valid) return
      changeShot(s.key, +input.value, input)
    }
    input.onblur = () => syncMachine()
    input.onkeydown = (e) => {
      if (e.key === 'Enter') input.blur()
    }
  }
}

function inspect(preserve) {
  syncMachine(preserve)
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
  const isRig=!!selected().rig
  document.body.classList.toggle('preset',isRig)
  el('compareTake').disabled=!isRig
  if(isRig&&!el('library').open)el('library').open=true
  el('referenceLabel').hidden=!isRig
  el('rigTiming').hidden=!isRig
  el('rigName').textContent=isRig?selected().text:''
  el('machineOpen').disabled=el('chooseMachine').disabled=isRig
  if(isRig) el('takePicker').value=selected().rig
  el('rigLabel').textContent=isRig?selected().rig+' / 30':'In Motion'
  el('rigHelp').textContent=isRig?'Orbit, tilt and zoom offset the original camera. Reset returns to its path.':'Insert a rig after the selected shot. The original camera stays editable.'
  el('processName').textContent=isRig?'Action':machines[machineOf(selected())].action
  el('text').readOnly=isRig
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
  el('missing').hidden = !c.missing.length && !c.bathFull
  el('missing').textContent = c.bathFull
    ? 'Not enough gel above this print. Move or shrink the text, or start on a fresh bath.'
    : 'Missing in Draft: ' + c.missing.join(' ')
  slider('speedRange', selected().speed)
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
  el('paperSize').textContent = 'Surface ' + (width - 123) + ' × ' + (depth - 90) + ' mm'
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
    let detail = (i ? 'Keyframe ' + i : 'Start keyframe') + ' · ' + clock(atTime(clip(), key.at ?? 0))
    if (i) detail += ' · ' + el('ease').querySelector('[value="' + key.ease + '"]').textContent
    button.setAttribute('aria-description', detail)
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
  el('addKey').setAttribute('aria-label', index >= 0 ? 'Edit keyframe' : 'Add camera keyframe')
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
  el('transitionRow').hidden = active === 0
  el('shotTransition').value = String(selected().transition ?? 0)
  el('paper').checked = scene.start.paper
  el('paper').parentElement.hidden = mounted || mode === 'Follow pen'
  const split = el('splitScene')
  split.disabled = index === 0 || time >= clip().end - 0.00001
  split.textContent = start && index > 0 ? 'Join previous' : '+ Scene'
  split.setAttribute(
    'aria-description',
    start && index > 0 ? 'Use the previous scene’s view' : 'Start a new scene at the playhead',
  )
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
  useViewport()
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
  el('shotTransition').onchange = e => {
    if (!active) return
    pause()
    record()
    const duration = Number(e.target.value)
    if (duration) selected().transition = duration
    else delete selected().transition
    updateKeys()
    poster = true
  }
  el('splitScene').onclick = splitScene
  el('resetView').onclick = () => editCamera(selected().rig ? {...neutral} : preset(currentScene().start.camera))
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
    const name = short ? compact[full] : cameraName(full, c.machine)
    cam.querySelector('b').textContent = space < name.length * 8 + 22 ? (space > 31 ? name[0] : '') : name
    cam.setAttribute('aria-label', cameraName(full, c.machine) + ' · Shot ' + two(+cam.dataset.index + 1))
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
  const mixed = timeline.clips.some((c) => c.machine !== timeline.clips[0].machine)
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
    const fresh = item.fresh || (index > 0 && c.layerStart === index)
    if (fresh) node.classList.add('newSheet')
    const tone = (pen) =>
      c.machine === 'drill'
        ? ['#505969', '#99a0aa', '#465268', '#788591', '#343c46'][machines.drill.tools.indexOf(pen.tool)]
        : pen.color
    if (item.changes.length) {
      const cuts = [item, ...item.changes].map((pen) => {
        const progress = (item.delay + (pen.at || 0) * (c.finish - c.write)) / duration
        return [tone(pen), 100 * progress + '%']
      })
      const stops = cuts.map(([color, start], i) => color + ' ' + start + ' ' + (cuts[i + 1]?.[1] || '100%'))
      node.style.setProperty('--ink-track', 'linear-gradient(to right,' + stops.join(',') + ')')
      node.classList.add('multi')
    }
    const swatch = item.text.trim() ? tone(item) : '#575b64'
    const tint = 'color-mix(in srgb,' + swatch + ' 14%,white)'
    node.style.setProperty('--color', tint)
    node.style.setProperty('--outline', 'color-mix(in srgb,' + swatch + ' 32%,white)')
    node.style.setProperty('--paint', tone(item))
    node.setAttribute(
      'aria-description',
      clock(c.start) + ' to ' + clock(c.end) +
        (fresh ? ' · Fresh ' + machines[c.machine].surface : '') +
        ' · Drag to reorder. Drag the left edge to delay writing or the right edge to retime. Shift-drag to adjust hold.',
    )
    const tool = mixed
      ? '<span class="clipModel">' + machineIcon(c.machine) + '</span>'
      : item.text.trim()
        ? '<svg class="tool" viewBox="0 0 24 32" aria-hidden="true">' + toolIcon(c.machine, item.tool) + '</svg>'
        : ''
    node.innerHTML =
      '<span class="lead"></span><span class="tail"></span>' +
      tool +
      '<b></b><small></small><span class="seconds"></span><span class="trim left" data-trim="lead"></span><span class="trim right" data-trim="retime"></span>'
    node.querySelector('.lead').style.width = (item.delay / duration) * 100 + '%'
    node.querySelector('.tail').style.width = item.text.trim() ? (item.hold / duration) * 100 + '%' : '0%'
    node.querySelector('b').dataset.short = item.text.trim().slice(0, 1)
    node.querySelector('b').textContent = item.text.trim() || (item.park ? 'Park' : 'Camera only')
    const gelDetail = c.machine === 'gel' && item.text.trim() ? gelCaption(item) : ''
    const caption = node.querySelector('small')
    if (gelDetail) caption.textContent = gelDetail
    else if (mixed) caption.textContent = machines[c.machine].label
    else if (item.text.trim())
      caption.textContent = item.changes.length ? item.changes.length + 1 + ' tools' : toolLabel(item.tool)
    node.setAttribute(
      'aria-label',
      'Shot ' +
        two(index + 1) +
        ' · ' +
        (item.text.trim() || 'Camera only') +
        ' · ' +
        machines[c.machine].label +
        (gelDetail ? ' · ' + gelDetail : ''),
    )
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
      const mode = cameraName(scene.start.camera, c.machine)
      cam.setAttribute('aria-description', 'Double-click to add a keyframe')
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
        marker.setAttribute('aria-description', clock(atTime(c, key.at ?? 0)) + (k ? ' · Drag to move' : ''))
        marker.setAttribute('aria-label', 'Shot ' + two(index + 1) + ' · ' + mode + ' · ' + name)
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
  rememberView()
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
  // Let the default film out point follow retiming. Preserve deliberate trims.
  if(timeline && project.shots.some(s=>s.rig) && project.duration!=null && Math.abs(project.duration-timeline.contentEnd)<1e-6)
    delete project.duration
  store()
  refreshProject(preserve)
}
function refreshProject(preserve) {
  timeline = compile(project)
  configureRender(project.quality)
  syncPlotter(preserve)
  buildTrack()
  inspect(preserve)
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
  if (!playing || performance.now() - lastViewSave > 1500) rememberView()
  if (scroll && refresh) revealPlayhead()
  draw(time)
}
function pause() {
  el('soundtrack').pause()
  const wasPlaying = playing
  playing = false
  if (wasPlaying) {
    rememberView()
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
  listen(next)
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
  listen(time,true)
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
  if (
    key === processSetting(item)?.key ||
    ['text', 'size', 'x', 'y', 'alternate', 'tool', 'color', 'park', 'gelForm'].includes(key)
  )
    t = clip().finish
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
    : shot('Text', {
        size: 40,
        machine: machineOf(selected()),
        cutDepth: selected().cutDepth,
        spread: selected().spread,
        stitchPitch: selected().stitchPitch,
        layers: selected().layers,
        drained: selected().drained,
        ...nozzleOptions(selected()),
        tool: selected().tool,
        color: selected().color,
        color2: selected().color2,
      })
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
  vault.checkpoint()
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
    button.setAttribute('aria-label', title)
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
    swatch.setAttribute('aria-label', name)
    swatch.onclick = () => editInk('color', color)
    el('palette').append(swatch)
  }
  const label = document.createElement('label')
  label.className = 'custom'
  const custom = document.createElement('input')
  el('secondInk').oninput = () => editInk('color2', el('secondInk').value)
  custom.type = 'color'
  custom.id = 'customColor'
  custom.setAttribute('aria-label', 'Custom colour')
  custom.oninput = () => editInk('color', custom.value)
  label.append(custom)
  el('palette').append(label)
}
function bind() {
  for(const take of catalogue) el('takePicker').add(new Option(take.name,take.id))
  el('referenceFile').onchange=event=>{
    const file=event.target.files[0]
    if(!file)return
    pause()
    useViewport()
    const video=el('still').firstElementChild
    if(video.src)URL.revokeObjectURL(video.src)
    video.src=el('soundtrack').src=URL.createObjectURL(file)
    video.onloadedmetadata=()=>{el('compareRow').hidden=false}
    video.onerror=()=>{
      el('compareRow').hidden=true
      useViewport()
      toast('Choose a playable copy of In Motion 4K V2.')
    }
  }
  el('compareTake').onclick=()=>{
    el('compareTake').setAttribute('aria-pressed',String(!pressed('compareTake')))
    draw(time)
  }
  el('playMix').onclick=()=>{
    const enabled=!pressed('playMix')
    el('playMix').textContent=enabled?'Mix on':'Mix off'
    el('playMix').setAttribute('aria-pressed',String(enabled))
    listen(time,true)
  }
  el('insertTake').onclick = async () => {
    useViewport()
    const id=el('takePicker').value
    if(project.shots.length>=100)return toast('This sequence has reached 100 shots.')
    pause()
    try {await preload(id)}catch(e){return toast(e.message)}
    record()
    project.shots.splice(active+1,0,presetShot(id))
    // Extend a previous explicit out point when inserting a new performance.
    if(project.duration!==undefined) project.duration=Math.max(project.duration,compile(project).contentEnd)
    newSelection(active+1)
    showPanel('camera')
    seek(clip().start,true)
  }
  el('rigCamera').onclick=()=>showPanel('camera')
  for(const link of document.querySelectorAll('.motionEdit a')){
    link.onclick=async event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
      event.preventDefault()
      try{
        await navigator.clipboard.writeText(link.href)
        link.textContent='Copied'
        setTimeout(()=>link.textContent='Copy link',1800)
      }catch{
        window.prompt('Copy this link to the original preset',link.href)
      }
    }
  }
  async function loadEdit(name) {
    useViewport()
    try {
      const edit=await readPreset(name)
      if(edit.shots[0].rig) await preload(edit.shots[0].rig)
      motionPreview=JSON.stringify(edit)
      replace(edit)
      showPreset(name)
    } catch(e){toast(e.message)}
  }
  el('openMotion').onclick=()=>loadEdit('motion')
  el('openLetters').onclick=()=>loadEdit('letters')
  el('undo').onclick = () => restore(undo, redo)
  el('redo').onclick = () => restore(redo, undo)
  el('play').onclick = togglePlay
  el('loop').onclick = () => {
    looping = (looping + 1) % 3
    el('loop').classList.toggle('shotLoop', looping === 2)
    el('loop').setAttribute('aria-pressed', looping !== 0)
    el('loop').setAttribute('aria-label', ['Loop sequence', 'Loop selected shot', 'Turn looping off'][looping])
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
  bindMachines()
  bindCamera()
  bindTimeline()
  el('speedRange').oninput = (e) => changeShot('speed', +e.target.value)
  for (const input of [...fields, el('start'), el('drawTime')]) {
    input.oninput = () => {
      if (input.type === 'number' && (!input.value || +input.value < +input.min || +input.value > +input.max))
        return
      const value =
        input.type === 'checkbox' ? input.checked : input.type === 'number' ? +input.value : input.value
      if (input.id === 'camera') editMode(value)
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
  projectFiles({
    vault,
    getProject: () => project,
    parse: parseProject,
    replace,
    pause: () => {
      if (playing) pause()
    },
    offerResume,
    toast,
  })
  window.addEventListener('pagehide', flushView)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushView()
  })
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
  el('inkStops').onscroll = inkEdges
  new ResizeObserver(inkEdges).observe(el('inkStops'))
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
  const nozzles = Object.keys(gelProfiles)
  function stepNozzle(direction) {
    const current = nozzles.indexOf(selected().gelForm ?? defaultGelForm)
    changeShot('gelForm', nozzles[(current + direction + nozzles.length) % nozzles.length])
  }
  el('prevNozzle').onclick = () => stepNozzle(-1)
  el('nextNozzle').onclick = () => stepNozzle(1)
  el('studioFormRow').onkeydown = event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    // Let Space activate the focused button without also starting playback.
    if (event.key === ' ') return event.stopPropagation()
    const directions = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }
    if (!Object.hasOwn(directions, event.key)) return
    event.preventDefault()
    stepNozzle(directions[event.key])
  }
  el('studioBath').onclick = () => changeShot('drained', !selected().drained)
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
    useViewport()
    const next = { ...preview(), ...values }
    previewPose = { ...pose(next), panX: next.panX, panY: next.panY }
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
      updateCamera(dragView(preview(), dx, dy, canvas.clientWidth, canvas.clientHeight))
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
  const quality = el('exportQuality')
  const sound = el('videoSound')
  if (!window.AudioEncoder || !window.AudioData || !window.OfflineAudioContext || !window.VideoEncoder) {
    sound.checked = false
    sound.disabled = true
    sound.labels[0].title = 'This browser cannot encode machine sound.'
  }
  if (!rig.supportsStudio) {
    if (quality.value === 'studio') quality.value = 'ultra'
    quality.querySelector('[value="studio"]').remove()
  }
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
  const preview = el('videoPreview'),
    info = el('exportInfo'),
    resultPanel = el('exportResult')
  const scenePanel = el('blenderResult')
  let blender = false, still = false
  function clearFrame() {
    el('frameResult').hidden = true
    el('framePreview').removeAttribute('src')
    resetFile('frame')
  }
  async function traceCurrentFrame(width, height, signal) {
    // Keep Studio's playhead and camera. Only the dialog needs a small
    // copy of the raster frame under the incoming full-resolution tiles.
    const screen = el('frameTrace')
    const raster = screen.querySelector('canvas')
    const scale = Math.min(1, 960 / Math.max(width, height))
    raster.width = Math.round(width * scale)
    raster.height = Math.round(height * scale)
    let preview
    try {
      const ctx = raster.getContext('2d')
      if (ctx) {
        ctx.drawImage(canvas, 0, 0, raster.width, raster.height)
        preview = tracePreview(screen, raster, { width, height })
        screen.hidden = !preview
      }
      return await rig.tracePNG(width, height, signal, (p, retry, tile) => {
        if (signal.aborted) return
        if (retry) preview?.reset()
        if (tile) preview?.update(tile)
        el('progress').value = p
        message.textContent = retry === 'webgl' ? 'Ray tracing with WebGL…' : retry ? 'Retrying with smaller tiles…' : 'Ray tracing ' + Math.floor(p * 100) + '%'
      })
    } finally {
      screen.hidden = true
      preview?.dispose()
      raster.width = raster.height = 1
    }
  }
  let check = 0,
    last = null,
    cacheRequest = 0
  function settings() {
    preview.pause()
    clearFrame()
    scenePanel.hidden = true
    resetFile('glb')
    resetFile('blenderSetup')
    resetFile('blenderBundle')
    resultPanel.hidden = true
    el('lastVideo').hidden = blender || still || !last
    start.hidden = el('settings').hidden = false
    message.textContent = ''
    dialog.scrollTop = 0
    details()
  }
  const formats = ['video', 'frame', 'blender']
  function chooseFormat(mode) {
    blender = mode === 'blender'
    still = mode === 'frame'
    for (const name of formats) el(name + 'Mode').setAttribute('aria-pressed', String(mode === name))
    quality.labels[0].hidden = quality.parentElement.hidden = blender
    sound.labels[0].hidden = blender || still
    for (const field of [range, fps]) field.labels[0].hidden = field.parentElement.hidden = still
    settings()
  }
  for (const name of formats) el(name + 'Mode').onclick = () => chooseFormat(name)
  el('newFrameExport').onclick = settings
  el('newSceneExport').onclick = settings
  function showResult(fresh = false) {
    if (!last) return
    ++check
    start.hidden = el('settings').hidden = el('lastVideo').hidden = el('retrySmall').hidden = true
    info.textContent = ''
    message.textContent = ''
    resultPanel.hidden = false
    el('resultTitle').textContent = fresh ? 'Video ready' : 'Last export'
    dialog.scrollTop = 0
  }
  function attachVideo(record, cached) {
    const { blob, filename, width, height, rate, mode, stamp } = record
    if (!(blob instanceof Blob) || !blob.size || !['video/mp4', 'video/webm'].includes(blob.type)) return
    const url = prepareFile('video', download, blob, filename)
    preview.src = url
    el('openVideo').href = url
    download.querySelector('span').textContent = 'Download ' + (blob.type === 'video/mp4' ? 'MP4' : 'WebM')
    const rateText = mode === 'frames' ? rate + ' fps' : 'Real-time capture'
    el('videoMeta').textContent =
      (record.traced ? 'Studio (Ray tracing) · ' : record.studio ? 'Studio · ' : '') +
      (record.sound ? 'Sound · ' : '') +
      width +
      ' × ' +
      height +
      ' · ' +
      rateText +
      ' · ' +
      (blob.size / 1e6).toFixed(1) +
      ' MB'
    el('videoNote').textContent = cached
      ? 'Saved in this browser on ' + new Date(stamp).toLocaleString() + '.'
      : ''
    last = record
    el('lastVideo').hidden = blender || still || !resultPanel.hidden || !!running
  }
  function restoreVideo() {
    const token = ++cacheRequest
    videoCache('read')
      .then((data) => {
        if (data && !last && token === cacheRequest) attachVideo(data, true)
      })
      .catch(() => {})
  }
  el('lastVideo').onclick = () => showResult()
  el('newVideo').onclick = settings
  el('forgetVideo').onclick = async () => {
    ++cacheRequest
    preview.pause()
    preview.removeAttribute('src')
    preview.load()
    resetFile('video')
    download.removeAttribute('href')
    el('openVideo').removeAttribute('href')
    el('videoSaveAs').onclick = el('videoShare').onclick = null
    last = null
    settings()
    try {
      await videoCache('remove')
    } catch {
      message.textContent = 'Removed from this tab. The browser could not clear its cached copy.'
    }
  }
  dialog.onclose = () => {
    clearFrame()
    preview.pause()
    resetFile('glb')
    resetFile('blenderSetup')
    resetFile('blenderBundle')
  }
  async function details() {
    const id = ++check
    start.disabled = true
    start.textContent = 'Checking video support…'
    el('retrySmall').hidden = true
    el('retrySmall').textContent =
      'Try ' + Math.min(+res.value, 720) + 'p · ' + Math.min(+fps.value, 30) + ' fps'
    const [width, height] = dimensions(+res.value)
    const { offset, duration } = bounds()
    const skipped = timeline.clips.findIndex(c => c.bathFull && c.end > offset && c.start < offset + duration)
    if (!still && skipped !== -1)
      message.textContent = 'Shot ' + two(skipped + 1) + ' has no room in the gel. Its print will be skipped.'
    if (!blender && quality.value==='studio' && timeline.clips.some(c=>c.shot.rig)) {
      message.textContent='Use High or Ultra for rig previews, or export GLB for Blender.'
      start.textContent='Choose High or Ultra'
      return
    }
    if (blender) {
      info.textContent = 'GLB · ' + clock(bounds().duration) + ' · ' + project.ratio +
        ((range.value === 'shot' ? [selected()] : project.shots).some(shot => shot.rig)
          ? ' · Includes the Blender setup and rig restore tool in a ZIP. Full detail requires your original In Motion V2 scenes.'
          : ' · Animated machine, artwork and cameras. Includes a separate Blender 5 setup script.')
      start.disabled = false
      start.textContent = 'Export GLB'
      return
    }
    const traced = quality.value === 'studio'
    if (still) {
      info.textContent = 'PNG · Shot ' + two(active + 1) + ' · ' + clock(time) +
        (traced ? ' · Ray tracing at 16 samples per pixel' : '')
      start.disabled = false
      start.textContent = 'Export current frame'
      return
    }
    let format
    try {
      format = await videoFormat(width, height, +fps.value, traced, sound.checked)
    } catch {}
    if (id !== check) return
    info.textContent = format
      ? format + ' · ' + clock(bounds().duration) + ' · ' + project.ratio + ' · No UI'
      : 'Video encoding is unavailable here. Download your project and open it in a full browser such as Chrome or Safari.'
    if (traced)
      info.textContent = format
        ? info.textContent + ' · Ray tracing takes longer. WebGPU uses 16 samples per pixel, WebGL uses 8.'
        : 'Ray tracing needs a frame encoder. Try a smaller resolution or choose Ultra.'
    if (!format && sound.checked)
      info.textContent = 'This browser cannot export sound at these settings. Try a smaller size or turn off machine sound.'
    start.disabled = !format
    start.textContent = 'Export ' + (format || 'video')
    if (!format && !traced && (+res.value > 720 || +fps.value > 30)) el('retrySmall').hidden = false
  }
  range.onchange =
    res.onchange =
    sound.onchange =
    quality.onchange = () => {
      rememberView()
      message.textContent = ''
      details()
    }
  fps.onchange = () => {
    el('fpsLabel').textContent = fps.value + ' fps'
    rememberView()
    details()
  }
  el('exportOpen').onclick = () => {
    if (playing) pause()
    flushView()
    range.value = 'full'
    range.options[1].textContent = 'Shot ' + two(active + 1) + ' only'
    for (const entry of res.options) {
      entry.textContent = dimensions(+entry.value).join(' × ') + (entry.value === '540' ? ' · Test' : '')
    }
    chooseFormat('video')
    dialog.showModal()
    if (!last) restoreVideo()
  }
  dialog.oncancel = (e) => {
    if (running) e.preventDefault()
  }
  el('cancel').onclick = () => running?.abort()
  el('retrySmall').onclick = async () => {
    res.value = String(Math.min(+res.value, 720))
    fps.value = String(Math.min(+fps.value, 30))
    quality.value = 'draft'
    el('fpsLabel').textContent = fps.value + ' fps'
    rememberView()
    message.textContent = ''
    await details()
    if (dialog.open && !start.disabled && !start.hidden) start.click()
  }
  start.onclick = async () => {
    if (running) return
    flushView()
    running = new AbortController()
    ++check
    const [width, height] = dimensions(+res.value)
    start.hidden =
      el('settings').hidden =
      el('exportClose').hidden =
      el('lastVideo').hidden =
      el('retrySmall').hidden =
        true
    el('progress').hidden = el('cancel').hidden = false
    el('progress').value = 0
    const traced = !blender && quality.value === 'studio'
    let label = traced ? 'Ray tracing' : 'Rendering',
      prev = -1
    message.textContent = still ? 'Preparing frame…' : 'Preparing video…'
    const frameTime = time
    const framePose = previewPose
    let secondary
    try {
      rendered = null
      const { offset, duration } = bounds()
      const upper = range.value === 'shot' ? clipEnd(clip()) : timeline.duration
      const rate = +fps.value
      const toLoad=range.value==='shot' || still ? [selected()] : project.shots
      await warm(toLoad,running.signal)
      running.signal.throwIfAborted()
      if (blender) {
        message.textContent = 'Preparing scene…'
        info.textContent = ''
        const { renderGLB } = await import('./blender.js?v=7')
        running.signal.throwIfAborted()
        const capture = rig.captureFrames()
        let hasRig = false
        const blob = await renderGLB({
          width, height, fps: rate, timeline, duration, offset, upper, signal: running.signal,
          sample(seconds, aspect) {
            const { index, scene, shot, point, focus } = frameAt(seconds)
            if (shot.rig) hasRig = true
            return { ...capture(shot, point, focus, aspect), index, scene }
          },
          progress(p) {
            el('progress').value = p
            message.textContent = 'Building scene ' + Math.floor(p * 100) + '%'
          },
        })
        const stem = 'Draft-' + project.ratio.replace(':', 'x') + (range.value === 'shot' ? '-shot-' + two(active + 1) : '')
        const glb = el('downloadGLB'), setup = el('downloadSetup'), bundle = el('downloadBundle')
        const { signal } = running
        signal.throwIfAborted()
        attachFile('glb', glb, blob, stem + '.glb')
        setup.href = './draft_blender.py?v=5'
        setup.download = stem + '.py'
        bundle.hidden = true
        message.textContent = hasRig ? 'Packing Blender tools…' : ''
        try {
          const response = await fetch(setup.href, { signal })
          if (!response.ok || response.headers.get('content-type')?.includes('text/html'))
            throw Error('Cannot download Blender setup.')
          const script = await response.blob()
          if (!script.size) throw Error('Missing Blender setup.')
          attachFile('blenderSetup', setup, script, stem + '.py')
          if (hasRig) {
            const { restoreBundle } = await import('./restore-zip.js?v=1')
            const zip = await restoreBundle(stem, blob, script, signal)
            attachFile('blenderBundle', bundle, zip, stem + '.zip')
            bundle.hidden = false
          }
        } catch (error) {
          // Keep both standalone links available if a bundled helper is offline.
          signal.throwIfAborted()
          console.warn('Blender tools unavailable', error)
        }
        signal.throwIfAborted()
        glb.classList.toggle('primary', bundle.hidden)
        glb.textContent = bundle.hidden ? 'Download GLB' : 'Download GLB only'
        el('bundleHelp').hidden = bundle.hidden
        el('setupHelp').hidden = !bundle.hidden
        el('blenderMeta').textContent = Math.ceil(rate * duration) + ' frames · ' + rate + ' fps · ' +
          (blob.size / 1e6).toFixed(1) + ' MB'
        message.textContent = hasRig && bundle.hidden
          ? 'The restore ZIP was unavailable. Download the GLB now or export again to retry the ZIP.'
          : ''
        scenePanel.hidden = false
        dialog.scrollTop = 0
        return
      }
      configureRender(traced ? 'ultra' : quality.value)
      rig.resize(width, height)
      if (still) {
        const { signal } = running
        await rig.readyLighting(timeline.clips[currentClip(timeline, frameTime)].machine)
        signal.throwIfAborted()
        draw(frameTime, framePose)
        const blob = traced
          ? await traceCurrentFrame(width, height, signal)
          : await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
        signal.throwIfAborted()
        if (!blob) throw new Error('Could not encode the frame.')
        const name = 'Draft-shot-' + two(active + 1) + '-' + clock(frameTime).replace(':', '-') + '.png'
        el('framePreview').src = attachFile('frame', el('downloadFrame'), blob, name)
        el('frameResult').hidden = false
        info.textContent = 'PNG · ' + width + ' × ' + height + ' · ' + clock(frameTime)
        message.textContent = ''
        dialog.scrollTop = 0
        return
      }
      let ctx
      if (traced) {
        secondary = document.createElement('canvas')
        secondary.width = width
        secondary.height = height
        ctx = secondary.getContext('2d', { alpha: false })
      }
      const encode = (traceFrame, backend) => renderVideo({
        framesOnly: traced,
        sound: sound.checked ? { clips: timeline.clips, offset } : null,
        canvas: secondary || canvas,
        width,
        height,
        duration,
        fps: rate,
        signal: running.signal,
        async draw(seconds) {
          // On a cut, wait for the next machine's lighting before encoding
          // its first frame so it doesn't change partway into a shot.
          const at = Math.min(upper, offset + seconds)
          await rig.readyLighting(timeline.clips[currentClip(timeline, at)].machine)
          running.signal.throwIfAborted()
          draw(at)
          if (traceFrame) ctx.drawImage(await traceFrame(), 0, 0)
        },
        status(text) {
          label = text
          prev = -1
        },
        progress(p) {
          const value = Math.floor(p * 100)
          if (value === prev && p !== 0) return
          prev = value
          el('progress').value = p
          message.textContent = label + ' ' + value + '%' + (backend ? ' · ' + backend : '')
        },
      })
      const result = traced
        ? await rig.traceMovie(width, height, running.signal, encode)
        : await encode()
      const filename =
        (traced ? 'Draft-Studio-' : 'Draft-') + project.ratio.replace(':', 'x') + '.' + result.extension
      const record = {
        blob: result.blob,
        traced,
        sound: sound.checked,
        mode: result.mode,
        filename,
        width,
        height,
        rate,
        stamp: Date.now(),
      }
      const token = ++cacheRequest
      attachVideo(record, false)
      showResult(true)
      const note = el('videoNote')
      videoCache('write', record)
        .then(() => {
          if (token === cacheRequest && !note.textContent)
            note.textContent =
              'Last export saved in this browser. Download or share it to keep a separate copy.'
        })
        .catch(() => {
          if (token === cacheRequest && !note.textContent)
            note.textContent = 'This video is available in this tab only. Save it before refreshing.'
        })
    } catch (error) {
      start.hidden = el('settings').hidden = false
      el('lastVideo').hidden = blender || still || !last
      const cancelled = error.name === 'AbortError'
      message.textContent = cancelled
        ? 'Export cancelled.'
        : 'Export failed. ' + error.message + (blender ? '' : ' Try a smaller size or a different browser.')
      el('retrySmall').hidden =
        blender || still || traced ||
        cancelled ||
        (+res.value <= 720 && +fps.value <= 30 && quality.value === 'draft')
    } finally {
      if (secondary) secondary.width = secondary.height = 1
      running = null
      el('exportClose').hidden = false
      el('progress').hidden = el('cancel').hidden = true
      configureRender(project.quality)
      resize()
    }
  }
}

let motionPreview
async function readPreset(name) {
  const response=await fetch('./'+name+'.json')
  if (!response.ok) throw Error('Could not open the In Motion preset.')
  return normalizeProject(await response.json())
}
function showPreset(name) {
  el('fps').value='24'
  el('resolution').value='2160'
  el('fpsLabel').textContent='24 fps'
  showPanel(name==='motion'?'camera':'writing')
  seek(0,true)
  poster='full'
  warm(project.shots).catch(e=>toast(e.message))
}
async function init() {
  setup()
  const restored = vault.load()
  const view = restored?.view
  el('videoSound').checked = view?.videoSound !== false
  if (!restored?.recovered && !vault.invalid()) showSaveState()
  const requested=new URLSearchParams(location.search).get('preset')
  const presetName=requested==='in-motion'?'motion':requested==='in-motion-type'?'letters':null
  project = presetName ? await readPreset(presetName) : specimen(innerWidth <= 700 ? '9:16' : '16:9')
  openingPreview = JSON.stringify(project)
  for (const field of ['fps', 'resolution', 'exportQuality']) {
    if (view && Array.from(el(field).options).some((o) => o.value === view[field]))
      el(field).value = view[field]
    else if (field === 'exportQuality') el(field).value = project.quality
  }
  el('fpsLabel').textContent = el('fps').value + ' fps'
  const assets = await Promise.all([
    makeRig(el('canvas'), paper, () => {
      rendered = null
      if (initialized && !running && !playing) draw(time)
    }),
    document.fonts?.load('35px Draft').catch(() => undefined),
  ])
  rig = assets[0]
  canvas = rig.canvas
  detail = detailRenderer(!rig.hardware)
  el('fpsLabel').setAttribute(
    'aria-description',
    'Measured during playback · Export rate while paused · ' + (rig.hardware ? 'WebGL' : 'Software rendering'),
  )
  time = 0
  rebuild()
  historyButtons()
  resize()
  bind()
  installMenus()
  if(presetName) {
    if(project.shots[0].rig)await preload(project.shots[0].rig)
    showPreset(presetName)
  } else previewSpecimen()
  initialized = true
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
  el('loading').textContent = 'Could not load the 3D machine. ' + error.message
})
