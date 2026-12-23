import { interpolateView } from '../animation/keyframes.js?v=3'
import { plotterTracks } from './plotter-assembly.js'
import { drillTracks } from './drill-assembly.js'
import { printerTracks, sewingTracks } from './print-assembly.js'
import { mirrorTracks } from './mirror-assembly.js'
import { gelTracks } from './gel-assembly.js'

const plans = {
  plotter: plotterTracks, drill: drillTracks, printer: printerTracks,
  sewing: sewingTracks, mirror: mirrorTracks, gel: gelTracks,
}

const fraction = (time, start, end) => Math.min(1, Math.max(0, (time - start) / (end - start)))

// Each track starts at an exploded offset in its parent's coordinate system.
// Keep structural units together and the work surface planted. Nothing is
// reparented, so baked lighting and existing prints retain their mesh paths.
function tracksFor(machine, model, components) {
  // Vertex snapshots for batched parts only live for this transition.
  const parts = { ...components }
  const tracks = []
  function slide(nodes, start, end, x, y, z) {
    for (const node of Array.isArray(nodes) ? nodes : [nodes]) {
      tracks.push({ node, start, end, x, y, z, rest: node.position.clone() })
    }
  }
  if (machine === 'gel' || machine === 'drill') {
    const panel = model.getObjectByName('Feed_dial').parent
    slide(panel, .11, .52, 0, .05, .9)
    // Lift each encoder off its printed scale in sequence.
    for (const key of panel.children) {
      if (!/_dial$|^Drain_key$/.test(key.name)) continue
      const delay = .09 * key.position.x
      slide(key, .26 + delay, .74 + delay, key.position.x * .19, .26, 0)
    }
  }
  plans[machine](model, parts, slide)
  return { tracks, syncAssembly: parts.syncAssembly }
}

export const machineEntrance = () => machineAssembly(false)
export const machineExit = () => machineAssembly(true)

function machineAssembly(leaving) {
  const duration = leaving ? 640 : 1080
  let motion, clock, time = leaving ? 1 : 0
  return {
    play(stage) {
      // Keep the outgoing bed hidden until the next exploded pose is drawn.
      clock = leaving
        ? stage.animate([{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration, fill: 'forwards' })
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
      const wide = { yaw: 25, tilt: 34, zoom: Math.min(target.zoom, 73), panY: .07 * target.viewport.height }
      const progress = fraction(time, close ? .57 : .16, 1)
      // The live view can itself be partway through a camera transition.
      // Interpolate from it to preserve its fractional follow/mount weights.
      return { ...interpolateView(target, wide, 1 - progress), viewport: target.viewport }
    },
    draw(machine, model, parts, render) {
      motion ??= tracksFor(machine, model, parts)
      const { tracks, syncAssembly } = motion
      for (const { node, rest, x, y, z, start, end } of tracks) {
        rest.copy(node.position)
        const t = fraction(time, start, end)
        const offset = 1 - t * t * (3 - 2 * t)
        node.position.set(rest.x + x * offset, rest.y + y * offset, rest.z + z * offset)
      }
      try {
        syncAssembly?.()
        parts.connectFeed?.()
        render()
      } finally {
        for (const { node, rest } of tracks) node.position.copy(rest)
        syncAssembly?.()
        parts.connectFeed?.()
      }
    },
  }
}
