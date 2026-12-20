import { movement, position } from '../animation/sequence.js?v=19'
import { setCutDepth } from './cut-depth.js'
import { adjustGel, gelSlots, remainingGel } from './gel-settings.js?v=3'
import { machines, secondInk, gelParkHeight } from '../animation/machines.js?v=34'
import { defaultGelForm, gelProfiles, gelValue, wholeText } from '../animation/gel-profiles.js?v=2'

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
  function replace(clip) {
    state.timeline = { bed, clips: [...state.timeline.clips.slice(0, -1), clip] }
  }
  let slots, pending, pace
  function clear() {
    slots = pending = null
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
  // The portion already printed becomes a normal earlier pass. Keep its
  // original time base so colour and material changes stay where they were.
  function continueGel() {
    const { count, time } = pending
    pending = null
    const clip = current()
    const tip = position(clip, clip.write + time)
    const clips = state.timeline.clips.slice(0, -1)
    if (count) {
      const points = clip.points.slice(0, tip.index + 1)
      if (time > points.at(-1).time) points.push(tip)
      clips.push({ ...clip, points, bodies: clip.bodies.slice(0, count) })
    }
    slots = slots.slice(count)
    const shot = options()
    state.drawing = remainingGel(slots, shot)
    const next = pass(shot, state.drawing, tip)
    next.continuation = count > 0 || clip.continuation
    next.write = clip.write + time
    state.time -= time
    state.timeline = { bed, clips: [...clips, next] }
  }
  function reshape(relayout) {
    if (!state.running || machine !== 'gel') return
    const clip = current()
    // A common pivot belongs to the entire layout. Once any layer has
    // started, changing it would separate the walls from the earlier ink.
    if (wholeText(clip.shot.gelForm) || wholeText(state.gelForm)) {
      pending = null
      if (!relayout || clip.continuation || state.time > clip.bodies[0]?.inkStart) return 'next print'
      const tip = position(clip, clip.write + state.time)
      const shot = options()
      state.drawing = drawingFor(relayout())
      slots = gelSlots(state.drawing, shot, bed)
      const next = pass(shot, state.drawing, tip)
      next.write = clip.write
      pace = Math.max(1, next.base / 26)
      state.time = 0
      replace(next)
      return
    }
    const result = adjustGel(clip, state.time, state)
    if (result.clip !== current()) replace(result.clip)
    pending = result.boundary
    if (pending && pending.time <= state.time) {
      continueGel()
      return
    }
    if (!result.live) return pending ? 'next letter' : 'next print'
  }
  function start(box) {
    if (state.running) stop()
    const clips = state.timeline.clips
    const from = current().points.at(-1)
    if (!state.drawing) clips.length = 0
    state.drawing = drawingFor(box)
    const shot = options()
    if (machine === 'gel') slots = gelSlots(state.drawing, shot, bed)
    pending = null
    const next = pass(shot, state.drawing, from)
    // Keep playback speed stable when the remaining letters become a new pass.
    pace = Math.max(1, next.base / 26)
    const previous = clips.at(-1)
    if (previous) next.write = previous.write + previous.points.at(-1).time
    clips.push(next)
    state.timeline = { bed, clips }
    state.paused = false
    state.running = true
    state.time = 0
  }
  function stop() {
    slots = pending = null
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
    const at = state.time / previous.base
    const changes = previous.shot.changes.filter(change => change.at < at)
    changes.push({ at, tool: state.tool, color: state.color, color2: state.color2 })
    const shot = { ...previous.shot, changes }
    // A material or cutter swap must not rebuild a variable-width bead,
    // a partly completed stack of layers or the earlier Z profile.
    if (machine === 'gel' || machine === 'drill') replace({ ...previous, shot, cuts: undefined })
    else replace({ ...pass(shot, state.drawing, previous.points[0]), write: previous.write })
  }
  function setDepth(value) {
    state.cutDepth = value
    if (state.running) replace(setCutDepth(current(), state.time, value))
  }
  function advance(dt, instant) {
    let clip = current()
    if (state.running && !state.paused) {
      state.time = instant
        ? clip.base
        : Math.min(clip.base, state.time + dt * state.speed * pace)
      if (pending && state.time >= pending.time) {
        continueGel()
        clip = current()
        state.time = instant ? clip.base : Math.min(state.time, clip.base)
      }
      if (state.time >= clip.base) state.running = false
    }
    const tip = position(clip, clip.write + state.time)
    if (!state.running) Object.assign(tip, home)
    return tip
  }
  clear()
  return Object.assign(state, { start, change, reshape, setDepth, stop, advance, clear })
}
