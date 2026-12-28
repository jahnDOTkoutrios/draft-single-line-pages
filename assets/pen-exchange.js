// Animate idle changes only. During a pass the timeline records the new
// pen at the current point, so the head can keep moving without a pause.
const halfDuration = 0.25
const emptyDuration = 0.15
// Scale both distances together so the nib still clears at full size
// and shrinking starts at the same point in the exchange.
const clearance = 0.754
const travel = 3.38

function samePen(a, b) {
  return a.tool === b.tool && !!a.rotary === !!b.rotary && (!a.rotary || a.tool2 === b.tool2)
}

function snapshot({ tool, color, color2, rotary, tool2 }) {
  return { tool, color, color2, rotary, tool2 }
}

export function penExchange(previous, target, current, dt) {
  if (previous?.machine !== 'plotter' || target.machine !== 'plotter' || target.running) return
  if (!current) {
    if (samePen(previous, target)) return
    // Keep the bearing and the neighbouring refill seated for a single
    // cartridge change. A different holder still exchanges as a unit.
    let slot
    if (previous.rotary && target.rotary) {
      if (previous.tool === target.tool) slot = 2
      if (previous.tool2 === target.tool2) slot = 1
    }
    return { pen: snapshot(previous), amount: 1, lift: 0, scale: 1, slot }
  }

  const slot = target.rotary && previous.rotary && current.slot &&
    (current.slot === 1 ? target.tool2 === previous.tool2 : target.tool === previous.tool)
    ? current.slot : undefined

  // While the holder is empty a new choice can replace the incoming pen
  // without restarting the pause. Carry partial frames across both edges.
  if (current.amount === 0) {
    dt -= current.hold
    if (dt <= 1e-9) return { ...current, slot, pen: snapshot(target), hold: Math.max(0, -dt) }
  }
  const entering = current.amount === 0 || samePen(current.pen, target)
  // Snap floating-point residue at the ends to avoid an extra frame at 60 Hz.
  const amount = current.amount + (entering ? dt : -dt) / halfDuration
  if (entering && amount >= 1 - 1e-9) return
  if (!entering && amount < 1e-9) {
    const hold = Math.max(0, emptyDuration + amount * halfDuration)
    return { slot, pen: snapshot(target), amount: 0, lift: travel, scale: 0, hold }
  }
  const pen = entering ? snapshot(target) : current.pen
  // Quartic lift puts 68% of the travel in the last quarter of the
  // exit. The incoming pen follows the same path in reverse.
  // Keep the full barrel until the nib clears the upper collet (0.426).
  const lift = travel * (1 - amount) ** 4
  const scale = Math.min(1, (travel - lift) / (travel - clearance))
  return { pen, amount, lift, scale, slot }
}
