import { interpolateView } from '../animation/keyframes.js?v=3'

const fraction = (time, start, end) => Math.min(1, Math.max(0, (time - start) / (end - start)))

// Each track starts at an exploded offset in its parent's coordinate system.
// Keep structural units together and the work surface planted. Nothing is
// reparented, so baked lighting and existing prints retain their mesh paths.
function tracksFor(machine, model, parts) {
  const tracks = []
  const named = name => model.getObjectByName(name)
  function slide(nodes, start, end, x, y, z) {
    for (const node of Array.isArray(nodes) ? nodes : [nodes]) {
      tracks.push({ node, start, end, x, y, z, rest: node.position.clone() })
    }
  }
  function sides([left, right], x, y) {
    slide(left, .04, .47, -x, y, 0)
    slide(right, .09, .52, x, y, 0)
  }
  const dial = named('Feed_dial')
  switch (machine) {
    case 'plotter': {
      const rails = model.children.filter(p => /^(Track|Y_|Bearing_seat|(?:Bolt|Hex)(?:00[1-3])?$)/.test(p.name))
      sides([rails.filter(p => p.position.x < 0), rails.filter(p => p.position.x >= 0)], .68, .26)
      const controls = model.children.filter(p => /^(Console|Dial_base|Feed_dial|Button_well|Key)/.test(p.name))
      slide(controls, .15, .56, 0, .1, .85)
      for (const { part, head } of parts.moving) {
        if (head) slide(part, .27, .75, 0, .86, .44)
        else slide(part, .13, .62, 0, .61, -.27)
      }
      // Drop the pen through the collars once the carriage has aligned.
      slide(parts.pen, .39, .93, 0, 1.61, 0)
      break
    }
    case 'drill':
      slide(dial.parent, .09, .48, 0, .08, .9)
      slide(named('Drill_bridge'), .09, .6, 0, .78, -.4)
      slide(named('Z_slide'), .22, .71, 0, 1.08, .18)
      slide(parts.head, .33, .84, 0, 1.09, .81)
      slide(named('Spindle'), .46, .93, 0, -.38, 0)
      break
    case 'printer':
      slide(parts.panel, .09, .47, 0, .09, .87)
      slide(parts.portal, .08, .58, 0, .47, -.37)
      slide(parts.bridge, .21, .65, 0, .35, .51)
      slide(parts.shoe, .31, .73, 0, 0, .26)
      slide(parts.spool, .24, .75, -.36, .21, .94)
      slide(parts.head, .39, .94, 0, .87, 1.04)
      break
    case 'sewing':
      slide(parts.frame, .04, .46, 0, .49, .19)
      slide(parts.arm, .09, .6, .47, .69, -.33)
      slide(parts.wheel, .22, .68, .39, 0, 0)
      slide(parts.selector, .28, .72, 0, 0, .48)
      slide([parts.body, parts.head], .29, .82, 0, .82, .69)
      slide(parts.spool, .47, .94, 0, 1.08, 0)
      break
    case 'mirror':
      sides(parts.rails, .64, .21)
      slide(dial, .09, .52, .64, .21, 0)
      slide(parts.spine, .13, .54, 0, .24, -.57)
      slide(parts.base, .18, .63, 0, .78, 0)
      slide(parts.turret, .27, .71, 0, .45, 0)
      // The elbow's local X is its hinge pin, even on a rotated arm.
      slide(parts.fore, .33, .8, -.9, 0, 0)
      slide(parts.head, .43, .94, .58, .35, .32)
      break
    case 'gel':
      sides(parts.posts, .62, .25)
      slide(dial.parent, .12, .55, 0, .04, .8)
      slide(parts.rail, .19, .68, 0, .52, -.18)
      slide([parts.saddle, parts.head], .34, .94, -.53, 1.47, .42)
      break
  }
  return tracks
}

export const machineEntrance = () => machineAssembly(false)
export const machineExit = () => machineAssembly(true)

function machineAssembly(leaving) {
  const duration = leaving ? 640 : 1080
  let tracks, clock, time = leaving ? 1 : 0
  return {
    play(stage) {
      // Keep the outgoing bed hidden until the next exploded pose is drawn.
      clock = leaving
        ? stage.animate([{ opacity: 1 }, { opacity: 1, offset: .72 }, { opacity: 0 }], { duration, fill: 'forwards' })
        : stage.animate([{ opacity: 0 }, { opacity: 1, offset: .14 }, { opacity: 1 }], { duration })
      return clock.finished
    },
    cancel() {
      clock.cancel()
    },
    view(target) {
      // Reverse the camera move and every part's track on the same clock.
      const elapsed = (clock?.currentTime ?? 0) / duration
      time = leaving ? 1 - elapsed : elapsed
      const close = target.follow || target.mounted || target.zoom > 135
      const wide = { yaw: 25, tilt: 34, zoom: Math.min(target.zoom, 76), panY: .07 * target.viewport.height }
      const progress = fraction(time, close ? .57 : .16, 1)
      // The live view can itself be partway through a camera transition.
      // Interpolate from it to preserve its fractional follow/mount weights.
      return { ...interpolateView(target, wide, 1 - progress), viewport: target.viewport }
    },
    draw(machine, model, parts, render) {
      tracks ??= tracksFor(machine, model, parts)
      for (const { node, rest, x, y, z, start, end } of tracks) {
        rest.copy(node.position)
        const t = fraction(time, start, end)
        const offset = 1 - t * t * (3 - 2 * t)
        node.position.set(rest.x + x * offset, rest.y + y * offset, rest.z + z * offset)
      }
      try {
        parts.connectFeed?.()
        render()
      } finally {
        for (const { node, rest } of tracks) node.position.copy(rest)
        parts.connectFeed?.()
      }
    },
  }
}
