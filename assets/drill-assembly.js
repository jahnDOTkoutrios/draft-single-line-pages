import { slideBatches } from './assembly-batches.js'

export function drillTracks(model, parts, slide) {
  const named = name => model.getObjectByName(name)
  const bridge = named('Drill_bridge'), carriage = named('Z_slide')
  const spindle = named('Spindle')
  const move = slideBatches([model, named('Fixture'), bridge, carriage, named('Quill')], parts, slide)

  // Keep the machined blank still. Fit the castings beneath it, then seat
  // the runners from either side and clamp the blank at the front and back.
  move('skid', 0, .38, 0, -.56, .52)
  move('casting', .03, .41, 0, -.29, .23)
  move('table', .07, .44, 0, -.11, -.43)
  for (const side of [-1, 1]) {
    const lag = side < 0 ? 0 : .04
    move('way' + side, .04 + lag, .43 + lag, side * .78, .12, 0, side)
    move('clamps' + side, .16 + lag, .54 + lag, 0, .25, side * .51)
    move('cheek' + side, .14 + lag, .55 + lag, side * .65, 0, 0)
  }
  move('keys', .19, .58, -.16, .38, .55)
  move('stop', .22, .61, .16, .51, .55)

  // The uprights, beam and guides all inherit the bridge's travel.
  slide(bridge, .1, .59, 0, .52, -.36, 'top')
  move('beam', .18, .63, 0, .41, -.24)
  move('guides', .25, .69, 0, .3, .15)
  slide(carriage, .26, .76, 0, .98, .24, 'top')
  move('drive', .36, .79, 0, .43, 0)

  // Seat the bit in the spindle before the workhead reaches the stock.
  slide(parts.head, .31, .96, 0, 1.12, .92, 'top')
  move('cap', .39, .82, 0, .42, 0)
  slide(spindle, .4, .88, 0, -.32, 0)
  slide(spindle.children.filter(child => child.isGroup), .47, .91, 0, -.21, 0)
}
