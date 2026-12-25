// Exchange time is real time. Speed changes only affect travel, so even a
// fast engraving pass preserves the same morph duration.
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
  if (shot.toolTransition !== 'morph' && shot.toolTransition !== 'assemble') return list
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

// A lead-in holds the exact previous model. During the morph the regular
// pose selects the destination and the renderer blends its profile in place.
export function toolFrame(shot, exchange) {
  if (!exchange) return shot
  const { from, progress } = exchange
  const pen = progress <= 0 ? from : exchange.to ?? shot
  return {
    ...shot, tool: pen.tool, color: pen.color, color2: pen.color2,
    headForm: pen.printingForm ?? pen.gelForm ?? 'round',
    sourceTool: from, exchange: progress * progress * (3 - 2 * progress),
  }
}

function snapshot({ tool, color, color2, printingForm, gelForm }) {
  return { tool, color, color2, printingForm, gelForm }
}

// Reverse the same blend when switching back. For a third selection,
// finish the current profile quickly before taking the latest destination.
export function liveExchange(previous, next, current, dt) {
  if (!previous || previous.machine !== next.machine) return
  const id = pen => hardware(next.machine, pen)
  let from = previous
  if (current) {
    if (id(next) === id(current.from))
      return { from: current.to, to: snapshot(next), progress: 1 - current.progress }
    const pending = id(next) !== id(current.to)
    const progress = current.progress + dt / (pending ? 0.18 : 0.55)
    if (progress < 1) return { from: current.from, to: pending ? current.to : snapshot(next), progress }
    from = current.to
  }
  if (id(from) !== id(next)) return { from: snapshot(from), to: snapshot(next), progress: 0 }
}
