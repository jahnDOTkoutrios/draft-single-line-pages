// Only the live plotter pauses for a pen change. The current model leaves
// first, so a second click can redirect the change without a visible cut.
const halfDuration = 0.215
const clearance = 0.58
const travel = 2.08

function snapshot({ tool, color, color2 }) {
  return { tool, color, color2 }
}

export function penExchange(previous, target, current, dt) {
  if (previous?.machine !== 'plotter' || target.machine !== 'plotter') return
  if (!current) {
    if (previous.tool === target.tool) return
    return { pen: snapshot(previous), amount: 1, lift: 0, scale: 1 }
  }

  const entering = current.pen.tool === target.tool
  const amount = Math.max(0, current.amount + (entering ? dt : -dt) / halfDuration)
  if (entering && amount >= 1) return
  const pen = entering || amount === 0 ? snapshot(target) : current.pen
  // Accelerate up the barrel axis, then retrace the curve on the way in.
  // Keep the full barrel until the nib clears the upper collet (0.426).
  const lift = travel * (1 - amount) ** 2.5
  const scale = Math.min(1, (travel - lift) / (travel - clearance))
  return { pen, amount, lift, scale }
}
