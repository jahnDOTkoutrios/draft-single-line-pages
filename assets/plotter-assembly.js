// The plotter is a GLB. Its bolt and hex pairs are separate meshes, with
// matching suffixes for the bed (0–3), gantry (4–7) and carriage (8–9).
export function plotterTracks(model, { moving, pen }, slide) {
  for (const part of model.children) {
    const { name, position } = part
    const x = Math.sign(position.x), z = Math.sign(position.z)
    const delay = (x > 0 ? .05 : 0) + (z > 0 ? .025 : 0)
    const rail = (start, end, dx, dy, dz = 0) =>
      slide(part, start + delay, end + delay, dx * x, dy, dz * z, x)
    if (/^Track/.test(name)) rail(.04, .44, .52, .13)
    else if (/^Y_timing/.test(name)) rail(.09, .5, .88, .32)
    else if (/^Y_guide/.test(name)) rail(.14, .55, .6, .63)
    else if (/^Bearing_seat/.test(name)) rail(.11, .51, .6, .38, .15)
    else if (/^(Bolt|Hex)(00[1-3])?$/.test(name)) rail(.24, .64, .6, .83, .15)
    else if (/^Paper_stop/.test(name)) rail(.08, .45, .12, .18, .06)
    else if (/^Pin/.test(name)) rail(.22, .57, .12, .41, .06)
    else if (/^(Console|Button_well|Dial_base)/.test(name)) slide(part, .11, .52, 0, .07, .86)
    else if (/^Key/.test(name)) slide(part, .21, .63, .14, .26, .86)
    else if (name === 'Feed_dial') slide(part, .26, .7, -.13, .38, .86)
  }

  // Position relative to the current pass so the carriage stays aligned
  // with the pen even when the plotter was paused halfway across the bed.
  for (const { part, head } of moving) {
    const { name } = part
    const side = Math.sign(part.position.x)
    if (head) {
      if (/^(Bolt|Hex)/.test(name)) slide(part, .41, .86, 0, 1.31, .38, 'top')
      else if (/^Finger/.test(name)) slide(part, .47, .89, .73, .92, .68, 'top')
      else if (/^Clamp/.test(name)) slide(part, .4, .84, .39, .92, .68, 'top')
      else if (/^(Pen_yoke|Collet)/.test(name)) slide(part, .34, .81, 0, .92, .68, 'top')
      else if (/^Slider/.test(name)) slide(part, .21, .66, 0, .68, .23, 'top')
      else slide(part, .28, .75, 0, .86, .38, 'top')
    } else if (/^(Bolt|Hex)/.test(name)) slide(part, .35, .78, side * .4, 1.41, -.31, side)
    else if (/^(End_cap|Belt_cover)/.test(name)) slide(part, .26, .71, side * .4, 1, -.31, side)
    else if (/^Gantry_cheek/.test(name)) slide(part, .18, .61, side * .4, .68, -.31, side)
    else if (/^Linear_bearing/.test(name)) slide(part, .14, .56, side * .4, .36, -.31, side)
    else if (/^X_guide/.test(name)) slide(part, .22, .68, 0, .68, .06, 'top')
    else if (/^T_slot/.test(name)) slide(part, .23, .66, 0, .96, -.35, 'top')
    else slide(part, .15, .61, 0, .63, -.35, 'top')
  }

  // Sectioned pens use local height from the nib. Keep thin trim bands
  // with their housings, and part the two halves of a double fineliner.
  slide(pen, .39, .93, 0, 1.58, 0, 'top')
  for (const piece of pen.children) {
    if (piece.name === 'Rotary head') continue
    const x = Math.sign(piece.position.x) * .12
    const y = piece.position.y
    if (y < .1) slide(piece, .51, .94, x, -.33, 0)
    else if (y < .18) slide(piece, .51, .94, x, -.15, 0)
    else if (y > .92) slide(piece, .51, .94, x, .32, 0)
    else if (y > .76) slide(piece, .51, .94, x, .14, 0)
    else if (x) slide(piece, .51, .94, x, 0, 0)
  }
}
