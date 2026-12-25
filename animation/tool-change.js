// Exchange time is real time. Speed changes only affect travel, so even a
// fast engraving pass leaves time for the clamp to open and close.
export const exchangeSeconds = 0.96

function hardware(machine, pen) {
  if (machine !== 'gel') return pen.tool
  const form = pen.printingForm ?? pen.gelForm
  if (form === 'twistAll' || form === 'twist') return 'twist'
  if (form === 'revolveAll' || form === 'revolve') return 'revolve'
  return form === 'extrude' ? 'extrude' : 'needle'
}

export function exchangesFor(shot, prior) {
  const list = []
  if (shot.toolTransition !== 'assemble') return list
  const gel = shot.machine === 'gel'
  let from = gel ? prior : prior?.changes?.at(-1) ?? prior
  function add(to, at) {
    if (from && hardware(shot.machine, from) !== hardware(shot.machine, to))
      list.push({ at, from })
    from = to
  }
  add(shot, 0)
  if (!gel) for (const stop of shot.changes || []) add(stop, stop.at)
  return list
}

// Keep ink and tool keys in drawing coordinates. Intervals in the playback
// clock can then hold the exact point, even in the middle of a long stroke.
export function scheduleExchanges(clip, list) {
  clip.exchanges = list
  clip.extra = exchangeSeconds * list.length
  for (const [i, change] of list.entries()) {
    change.time = change.at * clip.base
    change.start = clip.write + change.time / clip.shot.speed + i * exchangeSeconds
  }
}

export function drawingTime(clip, seconds) {
  let elapsed = seconds - clip.write
  for (const change of clip.exchanges ?? []) {
    if (seconds < change.start) break
    if (seconds < change.start + exchangeSeconds) return change.time
    elapsed -= exchangeSeconds
  }
  return Math.max(0, Math.min(clip.base, elapsed * clip.shot.speed))
}

export function timeAtStop(clip, at) {
  let time = clip.write + at * clip.base / clip.shot.speed
  for (const change of clip.exchanges ?? []) {
    if (change.at >= at - 1e-9) break
    time += exchangeSeconds
  }
  return time
}

export function exchangeAt(clip, seconds) {
  for (const change of clip.exchanges) {
    if (seconds < change.start && change.at > 0) break
    if (seconds < change.start + exchangeSeconds)
      return { from: change.from, progress: Math.max(0, (seconds - change.start) / exchangeSeconds) }
  }
}

// The incoming tool is already selected in the UI. Only the rendered
// hardware stays on the old tool until the two halves meet.
export function toolFrame(shot, exchange) {
  if (!exchange) return shot
  const { from, progress } = exchange
  const pen = progress < 0.5 ? from : shot
  return {
    ...shot, tool: pen.tool, color: pen.color, color2: pen.color2,
    headForm: pen.printingForm ?? pen.gelForm ?? 'round',
    exchange: progress, returnSide: exchange.returnSide,
  }
}

// Retarget a second selection during withdrawal. If the new tool has
// already started seating, back it out from its current position.
export function liveExchange(previous, next, current, dt) {
  if (!previous || previous.machine !== next.machine) return
  if (hardware(next.machine, previous) !== hardware(next.machine, next)) {
    if (current && current.progress < 0.5) return current
    return { from: previous, progress: current ? 1 - current.progress : 0, returnSide: !!current }
  }
  if (current) {
    const progress = current.progress + dt / exchangeSeconds
    if (progress < 1) return { ...current, progress }
  }
}
