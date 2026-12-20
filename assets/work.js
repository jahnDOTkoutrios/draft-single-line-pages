import { movement, position } from '../animation/sequence.js?v=14'
import { machines, secondInk, gelParkHeight } from '../animation/machines.js?v=34'
import { defaultGelForm, gelProfiles, gelValue } from '../animation/gel-profiles.js'

export const bed = { width: 2.97, depth: 2.1 }
const park = { x: 1.425, z: -0.585, h: 0.048, bed }

function pass(shot, drawing, from) {
  const path = movement(shot, from, park, false, drawing)
  return { ...path, shot, write: 0, layerStart: 0 }
}

// Each machine keeps its own surface. The last pass is live, earlier ones
// remain in the shared renderer for overprinting, cutting and stacking.
export function work(machine, color) {
  const home = { x: park.x, z: park.z, h: machine === 'gel' ? gelParkHeight : park.h }
  const state = {
    machine,
    color,
    tool: machines[machine].tools[0],
    color2: secondInk,
    gelForm: defaultGelForm,
    cutDepth: 1.6,
    paused: false,
    running: false,
    time: 0,
    speed: 1,
  }
  function nozzle() {
    if (machine !== 'gel') return {}
    const { gelForm } = state
    const { setting } = gelProfiles[gelForm]
    return setting ? { gelForm, [setting.key]: gelValue(state) } : { gelForm }
  }
  function options() {
    const { tool, color, color2, cutDepth } = state
    return { machine, tool, color, color2, cutDepth, ...nozzle(), speed: 1, park: true, changes: [] }
  }
  function current() {
    return state.timeline.clips.at(-1)
  }
  function clear() {
    state.running = state.paused = false
    state.drawing = null
    state.time = 0
    const blank = pass(options(), { paths: [], scale: 1, missing: [] }, home)
    state.timeline = { bed, clips: [blank] }
  }
  function drawingFor(box) {
    return {
      paths: machine === 'gel' ? [] : box.paths(),
      glyphs: machine === 'gel' ? box.solidGlyphs() : [],
      scale: box.scale,
      missing: [],
    }
  }
  // Changing the nozzle edits only the latest pass. Keep earlier
  // layers, colour changes and the playback fraction on the new path.
  function reshape(box) {
    const clip = current()
    if (!state.drawing || (!state.running && state.time < clip.base)) return
    const fraction = state.running ? state.time / clip.base : 1
    state.drawing = drawingFor(box)
    const shot = { ...clip.shot, ...nozzle() }
    const next = pass(shot, state.drawing, clip.points[0])
    next.write = clip.write
    const clips = state.timeline.clips.slice(0, -1)
    clips.push(next)
    state.timeline = { bed, clips }
    state.time = fraction * next.base
  }
  function start(box) {
    if (state.running) stop()
    const clips = state.timeline.clips
    const from = current().points.at(-1)
    if (!state.drawing) clips.length = 0
    state.drawing = drawingFor(box)
    const next = pass(options(), state.drawing, from)
    const previous = clips.at(-1)
    if (previous) next.write = previous.write + previous.points.at(-1).time
    clips.push(next)
    state.timeline = { bed, clips }
    state.paused = false
    state.running = true
    state.time = 0
  }
  function stop() {
    // Editing text interrupts a pass. Preserve only the portion already made.
    const clip = current()
    const tip = position(clip, clip.write + state.time)
    clip.points = clip.points.slice(0, tip.index + 1)
    if (tip.time > clip.points.at(-1).time) clip.points.push(tip)
    clip.rows = clip.rows.map((row) => row.filter((stitch) => stitch.hit.time <= tip.time))
    delete clip.dabs
    delete clip.cuts
    state.running = state.paused = false
    state.timeline = { ...state.timeline }
  }
  function change(values) {
    Object.assign(state, values)
    if (!state.running) return
    const previous = current()
    const shot = previous.shot
    const at = state.time / previous.base
    shot.changes = shot.changes.filter((change) => change.at < at)
    shot.changes.push({ at, tool: state.tool, color: state.color, color2: state.color2 })
    const clips = state.timeline.clips
    clips[clips.length - 1] = { ...pass(shot, state.drawing, previous.points[0]), write: previous.write }
    state.timeline = { bed, clips }
  }
  function setDepth(value) {
    state.cutDepth = value
    const clip = current()
    // Keep the head in place while adjusting the depth of the latest cut.
    for (const point of clip.points) {
      if (point.h < 0) point.h = -value / 100
    }
    clip.shot.cutDepth = value
    delete clip.cuts
    state.timeline = { ...state.timeline }
  }
  function advance(dt, instant) {
    const clip = current()
    if (state.running && !state.paused) {
      state.time = instant
        ? clip.base
        : Math.min(clip.base, state.time + dt * state.speed * Math.max(1, clip.base / 26))
      if (state.time >= clip.base) state.running = false
    }
    const tip = position(clip, clip.write + state.time)
    if (!state.running) Object.assign(tip, home)
    return tip
  }
  clear()
  return Object.assign(state, { start, change, reshape, setDepth, stop, advance, clear })
}
