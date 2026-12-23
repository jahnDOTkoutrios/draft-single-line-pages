import { slideBatches } from './assembly-batches.js'

export function printerTracks(model, parts, slide) {
  const { fixed, portal, bridge, panel, spool, housing, encoder, rotor, dies } = parts
  const move = slideBatches([fixed, portal, bridge, panel, spool, housing].filter(Boolean), parts, slide)

  // The sprung bed stays put. The four corner blocks slide onto the ends
  // of the frame, followed by the two guides and their travelling towers.
  slide(portal, .05, .43, 0, .39, -.31, 'top')
  for (const side of [-1, 1]) {
    move('corner' + side + 'back', .01, .32, side * .69, .08, -.39, side)
    move('corner' + side + 'front', .05, .36, side * .69, .08, .39, side)
    move('guide' + side, .07, .4, side * .55, .21, 0, side)
    move('foot' + side, .09, .44, side * .52, 0, .12)
    move('post' + side, .12, .51, side * .79, .25, 0)
    move('motor' + side, .17, .55, side * .44, .1, .36)
    move('cap' + side, .24, .62, side * .54, .65, 0)
    move('bearing' + side, .26, .63, side * .38, 0, .11)
  }
  slide(panel, .1, .45, 0, .11, .74)
  move('display', .18, .53, 0, 0, .24)
  if (encoder) slide(encoder, .25, .6, 0, 0, .54)

  slide(bridge, .2, .65, 0, .38, .58)
  move('upper', .25, .67, 0, .16, .26)
  move('lower', .28, .69, 0, -.16, .26)
  slide(parts.shoe, .31, .74, 0, 0, .52)

  // Move along the axle even when the spool has already unwound.
  slide(spool, .23, .74, 0, 0, .94)
  move('flange-1', .22, .67, 0, 0, -.31)
  move('flange1', .29, .77, 0, 0, .33)
  move('endcap', .36, .84, 0, 0, 1.66)

  // The die seats before the carriage descends towards the print.
  slide(parts.head, .39, .94, 0, .95, 1.26, 'top')
  move('heater', .3, .68, 0, -.28, 0)
  if (dies) slide(dies, .36, .75, 0, -.55, 0)
  const fan = [.41, .87, 0, 0, .63]
  move('fan', ...fan)
  if (rotor) slide(rotor, ...fan)
}

export function sewingTracks(model, parts, slide) {
  const { base, frame, arm, body, wheel, bobbins } = parts
  const move = slideBatches([base, frame, arm, body, wheel], parts, slide)

  // Drop the nested hoops over the stationary cloth, then lock the clamp.
  slide(frame, .02, .38, 0, .35, 0, 'top')
  move('outer', .07, .45, 0, .29, 0)
  move('inner', .13, .5, 0, .6, 0)
  move('clamp', .16, .54, -.68, .11, 0)
  slide(bobbins[0], .18, .57, -.52, .9, -.24, -1)
  slide(bobbins[1], .23, .61, -.52, .9, .24, -1)
  const dial = model.getObjectByName('Feed_dial')
  if (dial) slide(dial, .18, .53, 0, .43, .62)
  move('buttons', .21, .56, 0, .37, .68)

  move('plate', .02, .35, .56, .1, 0)
  move('runner-1', .08, .42, .36, .33, 0, 1)
  move('runner1', .1, .44, .86, .33, 0, 1)
  slide(arm, .12, .62, .31, .77, -.46, 'top')
  move('bearing', .08, .49, .15, -.31, .16)
  move('belt', .21, .6, 0, 0, .37)
  move('guide', .27, .67, 0, 0, .74)
  slide(wheel, .22, .68, .44, 0, 0)
  move('hub', .3, .75, .26, 0, 0)
  slide(parts.selector, .29, .74, 0, 0, .78)

  // The needle and take-up lever share a continuous thread path. Keep
  // them together as the presser foot and shuttle meet the cast shell.
  slide([body, parts.head], .32, .87, -.14, .86, 1.01, 'top')
  move('shuttle', .24, .68, 0, 0, -.29)
  slide(parts.presser, .34, .76, -.36, -.22, 0)
  slide(parts.feet, .38, .79, 0, -.18, .28)
  slide(parts.spool, .47, .94, 0, .97, 0)
}
