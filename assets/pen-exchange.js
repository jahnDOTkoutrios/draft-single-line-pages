// Only the live plotter pauses for a pen change. The current model leaves
// first, so a second click can redirect the change without a visible cut.
const halfDuration = 0.28

function snapshot({ tool, color, color2 }) {
  return { tool, color, color2 }
}

export function penExchange(previous, target, current, dt) {
  if (previous?.machine !== 'plotter' || target.machine !== 'plotter') return
  if (!current) {
    if (previous.tool === target.tool) return
    return { pen: snapshot(previous), amount: 1, scale: 1 }
  }

  const entering = current.pen.tool === target.tool
  const amount = Math.max(0, current.amount + (entering ? dt : -dt) / halfDuration)
  if (entering && amount >= 1) return
  const pen = entering || amount === 0 ? snapshot(target) : current.pen
  // Ease away from the seated position and through zero without a bounce.
  const scale = amount * (1 + amount * (1 - amount))
  return { pen, amount, scale }
}
