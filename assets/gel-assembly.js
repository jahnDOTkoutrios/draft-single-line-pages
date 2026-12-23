export function gelTracks(model, parts, slide) {
  // Keep the glass around the liquid and lift only its narrow edge seals.
  for (const [i, [post, cap]] of parts.posts.entries()) {
    const sign = i ? 1 : -1
    const [side, edge] = parts.rim[i]
    slide(side, .05, .45, sign * .24, .19, 0, sign)
    slide(edge, .08, .5, 0, .19, sign * .21)
    slide(post, .07 + i * .05, .48 + i * .05, sign * .62, .28, 0, sign)
    slide(cap, .2 + i * .05, .65 + i * .05, sign * .62, .65, 0, sign)
  }
  for (const screw of parts.screws) {
    const x = Math.sign(screw.position.x)
    slide(screw, .15, .57, .32 * x, .42, 0, x)
  }
  slide(parts.rail, .16, .59, 0, .55, -.28, 'top')
  slide(parts.motor, .28, .7, .49, .89, -.28, 'top')
  slide(parts.rod, .25, .69, 0, .43, .12, 'top')

  // The telescoping needle is a sibling of the slide in the live rig,
  // so both ride the same offset while the pressure hose unplugs above.
  slide([parts.saddle, parts.head], .34, .89, -.46, 1.27, .42, 'top')
  slide(parts.hoseMesh, .48, .95, 0, .31, 0)
  slide(parts.boom, .41, .83, -.18, 0, 0)
  slide(parts.slide, .48, .92, -.38, .09, 0)
  const [barrel, bottom, top, ...marks] = parts.syringe
  slide([barrel, ...marks], .46, .89, .43, 0, 0)
  slide(bottom, .46, .89, .43, -.13, 0)
  slide(top, .46, .89, .43, .13, 0)
}
