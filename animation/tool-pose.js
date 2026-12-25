function ease(t, start, end) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)))
  return u * u * (3 - 2 * u)
}

// Retract before detaching. Feed tubes and thread follow the raised head,
// while the camera and the deposited material stay at the drawing point.
export function releasePoint(machine, point, progress) {
  const height = machine === 'drill' ? 0.29 : machine === 'printer' ? 0.17 : machine === 'sewing' ? 0.12 : 0
  const release = ease(1 - Math.abs(2 * progress - 1), 0, 0.42)
  return { ...point, h: point.h + height * release, ink: false }
}

// Apply offsets after the ordinary carriage pose. Restore them *before*
// the next pose, including when a seek jumps straight out of a swap.
export function separateTool(parts, progress, returnSide) {
  const side = progress < 0.5 && !returnSide ? -1 : 1
  const t = 1 - Math.abs(2 * progress - 1)
  const release = ease(t, 0, 0.42)
  const lift = ease(t, 0.12, 0.73)
  const slide = ease(t, 0.45, 1)
  const size = 1 - ease(t, 0.68, 0.98)
  const saved = []
  function move(part, x, y, z, scale = 1) {
    if (!part.visible) return
    saved.push([part, part.position.clone(), part.scale.clone()])
    part.position.x += x
    part.position.y += y
    part.position.z += z
    if (scale === 0) part.visible = false
    else part.scale.multiplyScalar(scale)
  }

  if (parts.pen) {
    // Back out the thumbscrew, part the clamp, then lift the pen clear
    // of its collet before separating the nib, barrel and cap.
    const open = ease(t, 0.12, 0.6)
    for (const { part, head } of parts.moving) {
      if (!head) continue
      if (/^Finger/.test(part.name)) move(part, 0.28 * release, 0.2 * open, 0)
      else if (/^Clamp/.test(part.name)) move(part, 0.15 * release, 0.2 * open, 0)
      else if (/^Collet/.test(part.name)) move(part, 0, (part.name === 'Collet' ? -0.045 : 0.2) * open, 0)
    }
    const split = ease(t, 0.23, 0.68)
    move(parts.pen, side * 0.5 * slide, 0.81 * lift + 0.46 * slide, 0.16 * slide, size)
    for (const piece of parts.pen.children) {
      const { x, y } = piece.position
      const dy = y < 0.1 ? -0.26 : y < 0.18 ? -0.13 : y > 0.92 ? 0.26 : y > 0.76 ? 0.13 : 0
      move(piece, Math.sign(x) * 0.08 * split, dy * split, 0)
    }
  } else if (parts.spindle) {
    // Move the spindle in carriage space so the bit doesn't orbit as it turns.
    move(parts.spindle, side * 0.32 * slide, -0.09 * lift, 0.2 * slide, size)
    for (const tool of parts.cutters) move(tool, 0, -0.088 * lift, 0)
  } else if (parts.dies) {
    for (const die of parts.dies) move(die, side * 0.29 * slide, -0.11 * lift, 0.22 * lift, size)
  } else if (parts.feet) {
    for (const foot of parts.feet) move(foot, side * 0.27 * slide, -0.04 * lift, 0.21 * lift, size)
  } else if (parts.optics) {
    const { guard, guardRing, drum, cap } = parts.optics
    move(guard, 0, 0.09 * release, 0)
    move(guardRing, 0, 0.09 * release, 0)
    move(drum, 0, 0.16 * lift, 0, size)
    for (const lens of cap) move(lens, side * 0.24 * slide, 0.29 * lift, 0, size)
  } else if (parts.nozzles) {
    for (const { drive, die } of parts.nozzles) {
      move(drive, side * 0.23 * slide, 0.13 * lift, 0.14 * lift, size)
      move(die, side * 0.23 * slide, 0.12 * lift, 0.14 * lift, size)
    }
  }

  return () => {
    for (const [part, position, scale] of saved) {
      part.position.copy(position)
      part.scale.copy(scale)
      part.visible = true
    }
  }
}
