// All motions are local to the existing pivots. The mirror field and its
// backing stay put while the rails, two articulated links and optics dock.
export function mirrorTracks(model, parts, slide) {
  for (const { side, body, cover, rods, strip, sockets, edge, trim } of parts.sides) {
    const delay = side > 0 ? .04 : 0
    slide(body, .02 + delay, .38 + delay, side * .56, .12, 0, side)
    slide(rods[0], .06 + delay, .43 + delay, side * .56 - .13, .29, -.26, side)
    slide(rods[1], .06 + delay, .43 + delay, side * .56 + .13, .29, .26, side)
    slide(strip, .09 + delay, .47 + delay, side * .56, .45, 0, side)
    for (const { seat, washer, bolt } of sockets) {
      slide(seat, .08 + delay, .45 + delay, side * .56, .4, 0, side)
      slide(washer, .13 + delay, .51 + delay, side * .56, .64, 0, side)
      slide(bolt, .17 + delay, .56 + delay, side * .56, .88, 0, side)
    }
    slide(cover, .14 + delay, .58 + delay, side * 1.03, .27, 0, side)
    slide(edge, .02, .39, 0, .11, side * .44)
    slide(trim, .07, .44, 0, .34, side * .44)
  }
  slide(model.getObjectByName('Feed_dial'), .2, .64, .56, .73, .17, 1)

  slide(parts.backbone, .04, .42, 0, .16, -.8, 'top')
  slide(parts.lid, .11, .54, 0, .49, -1.02, 'top')
  for (const { side, bar, ring, cap } of parts.buses) {
    slide(bar, .08, .46, side * .16, .38, -.69, 'top')
    slide(ring, .12, .51, side * .16, .6, -.69, 'top')
    slide(cap, .16, .56, side * .16, .81, -.69, 'top')
  }
  slide(parts.base, .12, .52, 0, .32, -.51, 'top')
  slide(parts.sleeve, .16, .56, 0, .08, -.42)
  slide(parts.flange, .16, .55, 0, .18, 0)
  slide(parts.hub, .19, .58, 0, .34, 0)
  slide(parts.gasket, .22, .61, 0, .49, 0)
  slide(parts.turret, .23, .65, 0, .7, 0)
  slide(parts.collar, .25, .67, 0, .09, -.34)
  for (const { side, bracket, cover } of parts.forks) {
    slide(bracket, .26, .65, side * .22, 0, 0)
    slide(cover, .3, .71, side * .48, 0, 0)
  }

  // X remains the hinge axis at every shoulder, elbow and wrist angle.
  slide(parts.upper, .23, .66, 0, .36, 0)
  slide(parts.fore, .31, .77, -.92, 0, 0)
  slide(parts.wrist, .4, .84, -.43, 0, 0)
  for (const { sign, shroud, rods, clamps, wire, fibre, marks } of parts.links) {
    slide(rods[0], .24, .63, -.12, 0, 0)
    slide(rods[1], .24, .63, .12, 0, 0)
    for (const { clip, seal } of clamps) {
      slide(clip, .26, .67, 0, -.22, 0)
      slide(seal, .29, .71, 0, -.22, .1)
    }
    slide(wire, .29, .7, 0, .24, 0)
    slide(fibre, .31, .72, sign * .28, .12, 0)
    slide(shroud, .34, .78, sign * .52, 0, 0)
    slide(marks, .36, .8, sign * .52, .16, 0)
  }
  for (const { side, race, seal, hub, pin, cover, bolts } of parts.bearings) {
    slide(race, .3, .68, side * .08, 0, 0)
    slide(seal, .32, .71, side * .16, 0, 0)
    slide(hub, .35, .74, side * .24, 0, 0)
    slide(pin, .37, .77, side * .31, 0, 0)
    slide(bolts, .4, .81, side * .39, 0, 0)
    slide(cover, .43, .85, side * .51, 0, 0)
  }
  slide(parts.cuff, .35, .75, 0, 0, -.26)
  slide(parts.coupling, .38, .79, 0, -.12, 0)
  slide(parts.chuck, .41, .83, 0, -.25, 0)

  // The optical head is independently driven by the print timeline. Stack
  // its glass elements on the optical axis, then close the outer guard.
  const lens = parts.optics
  slide(parts.head, .43, .94, .57, .46, .45, 'top')
  slide(lens.objective, .34, .72, 0, -.32, 0)
  slide(lens.bezel, .33, .7, 0, -.1, 0)
  slide(lens.filter, .34, .72, 0, .09, 0)
  slide(lens.seat, .36, .75, 0, .18, 0)
  slide(lens.barrel, .37, .78, 0, .27, 0)
  slide(lens.band, .39, .8, 0, .38, 0)
  slide(lens.topRing, .41, .82, 0, .47, 0)
  slide(lens.drum, .44, .85, 0, .55, 0)
  slide(lens.cap, .47, .88, 0, .7, 0)
  slide(lens.skirt, .39, .78, 0, -.2, 0)
  slide([lens.rim, lens.bottomRing], .43, .82, 0, -.42, 0)
  for (const { side, post, wire } of lens.wiring) {
    slide(post, .4, .79, side * .17, .23, 0)
    slide(wire, .43, .82, side * .27, .23, 0)
  }
  slide(lens.housing, .46, .86, .61, .23, 0)
  slide(lens.cradle, .48, .88, 0, .15, .36)
  slide([lens.guard, lens.guardRing], .51, .94, 0, .15, .63)
}
