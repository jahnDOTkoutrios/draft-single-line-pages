import { doublePen } from '../animation/machines.js?v=36'

// Animate idle changes only. During a pass the timeline records the new
// pen at the current point, so the head can keep moving without a pause.
const halfDuration = 0.25
const emptyDuration = 0.15
const tipDuration = .17
const tipHold = .08
const tipTravel = .036
// Scale both distances together so the nib still clears at full size
// and shrinking starts at the same point in the exchange.
const clearance = 0.754
const travel = 3.38

// The normal double fineliner occupies both positions in its own holder.
// On the rotary head the same choice denotes a single fineliner in slot 1.
function tip(pen, slot) {
  if (slot === 2) return pen.tool2 ?? 'Fineliner'
  return pen.tool === doublePen ? 'Fineliner' : pen.tool
}

function snapshot(pen, ink = pen) {
  return { tool: pen.tool, tool2: pen.tool2, rotary: pen.rotary, color: ink.color, color2: ink.color2 }
}

function begin(mounted, target) {
  let slot
  if (mounted.rotary && target.rotary) {
    if (tip(mounted, 1) !== tip(target, 1)) slot = 1
    else if (tip(mounted, 2) !== tip(target, 2)) slot = 2
    else return
  } else if (!!mounted.rotary === !!target.rotary && mounted.tool === target.tool) return
  return { pen: snapshot(mounted, slot ? target : mounted), amount: 1, lift: 0, scale: 1, slot }
}

function changeTip(current, target, dt) {
  const { slot } = current
  const pen = snapshot(current.pen, target.rotary ? target : current.pen)
  const desired = tip(target.rotary ? target : pen, slot)
  let { amount } = current
  // Return to the seat when a change is cancelled or the holder itself
  // is about to be removed. Only switch tips while inside the socket.
  if (amount === 0) dt -= current.hold
  else if (tip(pen, slot) !== desired) {
    amount -= dt / tipDuration
    dt = amount > 1e-9 ? 0 : -amount * tipDuration - tipHold
  }
  if (amount <= 1e-9) {
    amount = 0
    pen[slot === 1 ? 'tool' : 'tool2'] = desired
    if (dt <= 1e-9) return { pen, slot, amount, scale: 0, lift: tipTravel, hold: Math.max(0, -dt) }
  }
  amount += dt / tipDuration
  // Compare the actual seated pair with the latest selection. A pending
  // change on the opposite side never lifts the whole holder.
  if (amount >= 1 - 1e-9) return begin(pen, target)
  const lift = tipTravel * (1 - amount * amount * (3 - 2 * amount))
  return { pen, slot, amount, lift, scale: 1 }
}

export function penExchange(previous, target, current, dt) {
  if (previous?.machine !== 'plotter' || target.machine !== 'plotter' || target.running) return
  if (!current) return begin(previous, target)
  if (current.slot) return changeTip(current, target, dt)

  // While the holder is empty a new choice can replace the incoming pen
  // without restarting the pause. Carry partial frames across both edges.
  if (current.amount === 0) {
    dt -= current.hold
    if (dt <= 1e-9) return { ...current, pen: snapshot(target), hold: Math.max(0, -dt) }
  }
  // Once the shared holder is visible, seat it before swapping a tip.
  const paired = current.pen.rotary && target.rotary && current.amount > 0
  const entering = current.amount === 0 || paired ||
    (!!current.pen.rotary === !!target.rotary && current.pen.tool === target.tool)
  const pen = paired ? snapshot(current.pen, target)
    : entering ? snapshot(target) : current.pen
  // Snap floating-point residue at the ends to avoid an extra frame at 60 Hz.
  const amount = current.amount + (entering ? dt : -dt) / halfDuration
  if (entering && amount >= 1 - 1e-9) return begin(pen, target)
  if (!entering && amount < 1e-9) {
    const hold = Math.max(0, emptyDuration + amount * halfDuration)
    return { pen: snapshot(target), amount: 0, lift: travel, scale: 0, hold }
  }
  // Quartic lift puts 68% of the travel in the last quarter of the
  // exit. The incoming pen follows the same path in reverse.
  // Keep the full barrel until the nib clears the upper collet (0.426).
  const lift = travel * (1 - amount) ** 4
  const scale = Math.min(1, (travel - lift) / (travel - clearance))
  return { pen, amount, lift, scale }
}
