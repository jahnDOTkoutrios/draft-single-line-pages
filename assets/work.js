import { rotaryPaths } from './offgrid.js?v=2'
import { movement, position } from '../animation/sequence.js?v=20'
import { gelBath } from '../animation/gel-bend.js'
import { setCutDepth } from './cut-depth.js'
import { adjustGel, gelSlots, remainingGel } from './gel-settings.js?v=4'
import { machines, secondInk, gelParkHeight } from '../animation/machines.js?v=36'
import { defaultGelForm, gelProfiles, gelValue, wholeText } from '../animation/gel-profiles.js?v=3'

export const bed = { width: 2.97, depth: 2.1 }
const park = { x: 1.425, z: -0.585, h: 0.048, bed }

// Only slow down the approach to each letter, not the many short strokes
// within a solid fill. Shared-axis nozzles revisit each letter on every layer.
function gelTravel({ points, bodies }, form) {
  const starts = wholeText(form)
    ? bodies.flatMap(body => body.layers).sort((a, b) => a - b)
    : bodies.map(body => body.start + 1)
  const moves = []
  for (const first of starts) {
    for (let i = first; i < points.length && !points[i].ink; i++) {
      const a = points[i - 1], b = points[i]
      const distance = Math.hypot(b.x - a.x, b.z - a.z)
      const seconds = distance
        ? Math.max(0.16, 0.08 + 0.36 * distance)
        : Math.max(0.035, 0.36 * Math.abs(b.h - a.h))
      moves.push({ start: a.time, end: b.time, seconds, lateral: distance > 0 })
    }
  }
  return moves
}

// Limit travel in playback seconds, after the long-print speedup. Spend
// any leftover frame time at the next move's rate so the nozzle and ink
// still use the same path clock, even when a frame straddles a lift.
function advanceTime(clip, time, elapsed, pace) {
  for (const { start, end, seconds, lateral } of clip.travel) {
    if (time >= end) continue
    if (time + elapsed * pace <= start) break
    if (time < start) {
      elapsed -= (start - time) / pace
      time = start
    }
    const rate = Math.min(pace, (end - start) / seconds)
    // Keep intermediate positions visible even after a dropped frame.
    const step = lateral ? Math.min(elapsed * rate, (end - start) / 3) : elapsed * rate
    if (time + step < end) return time + step
    elapsed -= (end - time) / rate
    time = end
  }
  return time + elapsed * pace
}

function pass(shot, drawing, from, bath) {
  const path = movement(shot, from, park, false, drawing, bath)
  const travel = path.bodies ? gelTravel(path, shot.gelForm) : []
  return { ...path, shot, travel, write: 0, layerStart: 0 }
}

// Each machine keeps its own surface. The last pass is live, earlier ones
// remain in the shared renderer for overprinting, cutting and stacking.
export function work(machine, color, color2 = secondInk) {
  const home = { x: park.x, z: park.z, h: machine === 'gel' ? gelParkHeight : park.h }
  const state = {
    machine,
    color,
    tool: machines[machine].tools[0],
    color2,
    tool2: 'Fineliner',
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
    const { tool, tool2, color, color2, cutDepth } = state
    return { machine, tool, tool2, color, color2, cutDepth, ...nozzle(), speed: 1, park: true, changes: [] }
  }
  function current() {
    return state.timeline.clips.at(-1)
  }
  function replace(clip) {
    state.timeline = { bed, clips: [...state.timeline.clips.slice(0, -1), clip] }
  }
  let slots, pending, pace, bath, recorded
  function clear() {
    bath = null
    recorded = 0
    slots = pending = null
    state.running = state.paused = false
    state.drawing = null
    state.time = 0
    const blank = pass(options(), { paths: [], scale: 1, missing: [] }, home)
    state.timeline = { bed, clips: [blank] }
  }
  function drawingFor(box) {
    const rotary = machine === 'plotter' && !!box.offgrid
    return {
      rotary,
      paths: rotary ? rotaryPaths(box) : machine === 'gel' ? [] : box.paths(),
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
    const shot = options()
    const remaining = slots.slice(count)
    const drawing = remainingGel(remaining, shot)
    const next = pass(shot, drawing, tip, bath)
    if (next.bathFull) return false
    slots = remaining
    state.drawing = drawing
    next.continuation = count > 0 || clip.continuation
    next.write = clip.write + time
    // The replacement nozzle has its own approach. Start at the handoff
    // instead of carrying the old nozzle's partial move into the new path.
    state.time = 0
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
      const drawing = drawingFor(relayout())
      const next = pass(shot, drawing, tip, bath)
      if (next.bathFull) return 'next print'
      state.drawing = drawing
      slots = gelSlots(drawing, shot, bed)
      next.write = clip.write
      pace = Math.max(1, next.base / 26)
      state.time = 0
      replace(next)
      return
    }
    const result = adjustGel(clip, state.time, state, bath)
    if (result.clip !== current()) replace(result.clip)
    pending = result.boundary
    if (pending && pending.time <= state.time) {
      if (continueGel() === false) return 'next print'
      return
    }
    if (!result.live) return pending ? 'next letter' : 'next print'
  }
  function start(box) {
    if (state.running) stop()
    const clips = state.timeline.clips
    const from = current().points.at(-1)
    if (!state.drawing) clips.length = 0
    const drawing = drawingFor(box)
    const shot = options()
    // Freeze only finished or interrupted passes. A dial change can split a
    // pass into continuations, which still share the original print surface.
    if (machine === 'gel' && clips.length) {
      bath ??= gelBath(bed)
      while (recorded < clips.length) bath.add(clips[recorded++])
    }
    const next = pass(shot, drawing, from, bath)
    if (next.bathFull) return false
    state.drawing = drawing
    if (machine === 'gel') slots = gelSlots(drawing, shot, bed)
    pending = null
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
    changes.push({ at, ...(previous.rotary && { tool2: state.tool2 }), tool: state.tool, color: state.color, color2: state.color2 })
    const shot = { ...previous.shot, changes }
    // A material or cutter swap must not rebuild a variable-width bead,
    // a partly completed stack of layers or the earlier Z profile.
    if (previous.rotary) replace({ ...previous, shot, dabs: undefined })
    else if (machine === 'gel' || machine === 'drill') replace({ ...previous, shot, cuts: undefined })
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
        : Math.min(clip.base, advanceTime(clip, state.time, dt * state.speed, pace))
      if (pending && state.time >= pending.time) {
        continueGel()
        clip = current()
        if (instant) state.time = clip.base
      }
      if (state.time >= clip.base) state.running = false
    }
    const tip = position(clip, clip.write + state.time)
    if (!state.running) {
      Object.assign(tip, home)
      delete tip.nib
    }
    return tip
  }
  clear()
  return Object.assign(state, { start, change, reshape, setDepth, stop, advance, clear })
}
