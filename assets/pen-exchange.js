// Only the live plotter pauses for a pen change. The current model leaves
// first, so a second click can redirect the change without a visible cut.
const halfDuration = 0.25
const clearance = 0.58
const travel = 2.6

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
  // Snap floating-point residue at the ends to avoid an extra frame at 60 Hz.
  const next = current.amount + (entering ? dt : -dt) / halfDuration
  if (entering && next >= 1 - 1e-9) return
  const amount = next < 1e-9 ? 0 : next
  const pen = entering || amount === 0 ? snapshot(target) : current.pen
  // Accelerate up the barrel axis, then retrace the curve on the way in.
  // Keep the full barrel until the nib clears the upper collet (0.426).
  const lift = travel * (1 - amount) ** 2.5
  const scale = Math.min(1, (travel - lift) / (travel - clearance))
  return { pen, amount, lift, scale }
}
