import { interpolateView } from '../animation/keyframes.js?v=3'
import { Vector3 } from '../animation/vendor.js?v=6'
import { plotterTracks } from './plotter-assembly.js?v=3'
import { drillTracks } from './drill-assembly.js?v=2'
import { printerTracks, sewingTracks } from './print-assembly.js?v=2'
import { mirrorTracks } from './mirror-assembly.js?v=2'
import { gelTracks } from './gel-assembly.js?v=2'

const plans = {
  plotter: plotterTracks, drill: drillTracks, printer: printerTracks,
  sewing: sewingTracks, mirror: mirrorTracks, gel: gelTracks,
}

const fraction = (time, start, end) => Math.min(1, Math.max(0, (time - start) / (end - start)))

// Give the trip across the frame its own extra time. The bed arrives
// first, then the two sides, then the gantry and tool. Related parts use
// the same local start so they stay together on the way through the edge.
const stagger = .14
function flightDelay(edge, start) {
  const wave = edge === 'top' ? .11 : edge === 1 ? .065 : .02
  return wave + .06 * start
}

// The outer groups enter from the top or either side (-1, +1). Their
// children inherit that travel and only need local offsets for assembly.
// Everything else, including the print, rides in with the bed.
function tracksFor(machine, model, components) {
  // Vertex snapshots for batched parts only live for this transition.
  const parts = { ...components }
  const tracks = []
  function slide(nodes, start, end, x, y, z, edge) {
    const delay = edge === undefined ? 0 : flightDelay(edge, start)
    for (const node of Array.isArray(nodes) ? nodes : [nodes]) {
      tracks.push({ node, start, end, x, y, z, edge, delay, rest: node.position.clone() })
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

// Accelerate away from the exploded pose. Keep some velocity at the edge
// so pieces pass through the frame without stopping at the screen border.
function flight(phase, end) {
  return (1 - fraction(phase, 0, end)) ** 3
}

export const machineEntrance = () => machineAssembly(false, Math.round(1640 * (1 + stagger)))
// The host slides the entire iframe away in 880 ms on return to the terminal.
const terminalExit = 800
export const machineExit = (terminal = false) => machineAssembly(true, terminal ? terminalExit : Math.round(1180 * (1 + stagger)))

function machineAssembly(leaving, duration) {
  const up = new Vector3(), right = new Vector3()
  let motion, clock, phase, time, drop
  return {
    play(stage) {
      // Use the document timeline and override the page's initial CSS fade.
      clock = stage.animate([{ opacity: 1 }, { opacity: 1 }], { duration })
      return clock.finished
    },
    // A new machine or export needs the seated rig. Allow the existing
    // transition to clean up before the next action takes ownership.
    finish() {
      clock.finish()
      return clock.finished
    },
    // A quick return to the terminal can interrupt an entrance. Retrace
    // only the part already played rather than completing it offscreen.
    setVisible(visible) {
      if (!leaving && clock) clock.playbackRate = visible ? 1 : -duration / terminalExit
    },
    // Use the same clock for the sound, including a mid-entrance reversal.
    audioTime() {
      if (clock?.currentTime == null || !clock.playbackRate) return null
      const reverse = clock.playbackRate < 0
      const progress = fraction(clock.currentTime, 0, duration)
      return {
        leaving: leaving || reverse,
        progress: reverse ? 1 - progress : progress,
        seconds: duration / (1000 * Math.abs(clock.playbackRate)),
      }
    },
    // The tray travels empty. Use the reversible parts clock to raise the
    // surface as the head seats, preserving any manually drained level.
    gelTime() {
      const clock = this.audioTime()
      const t = fraction(time, .16, .96)
      if (!clock || t <= 0 || t >= 1) return null
      return {
        leaving: clock.leaving,
        progress: clock.leaving ? 1 - t : t,
        seconds: clock.seconds * .8 * .77 / (1 + stagger),
      }
    },
    gelLevel(level = 1) {
      const t = fraction(time, .16, .96)
      return level * t * t * (3 - 2 * t)
    },
    view(target) {
      // Reverse the camera move and every part's track on the same clock.
      const elapsed = (clock?.currentTime ?? 0) / duration
      phase = (leaving ? 1 - elapsed : elapsed) * (1 + stagger)
      // Keep the original pause in the exploded pose and the seating speed.
      time = fraction(phase - stagger, .23, 1)
      const close = target.follow || target.mounted || target.zoom > 135
      const wide = { yaw: 25, tilt: 34, zoom: Math.min(target.zoom, 73), panY: .07 * target.viewport.height }
      const progress = fraction(time, close ? .57 : .25, 1)
      // A camera move keeps the bed, its shadow and the printed work together.
      drop = flight(phase, .35) * (1 - target.viewport.center + .3 * target.viewport.height)
      wide.panY += drop
      // The live view can itself be partway through a camera transition.
      // Interpolate from it to preserve its fractional follow/mount weights.
      return { ...interpolateView(target, wide, 1 - progress), viewport: target.viewport }
    },
    draw(machine, model, parts, render, camera) {
      motion ??= tracksFor(machine, model, parts)
      const { tracks, syncAssembly } = motion
      // Only the wide, orthographic part of the shot crosses the frame.
      // Use the camera's axes so tall phones and wide monitors both clear.
      const travelling = phase < .42 + stagger && camera?.isOrthographicCamera
      if (travelling) {
        up.set(0, camera.top - camera.bottom, 0).applyQuaternion(camera.quaternion)
        right.set(camera.right - camera.left, 0, 0).applyQuaternion(camera.quaternion)
      }
      for (const { node, rest, x, y, z, start, end, edge, delay } of tracks) {
        rest.copy(node.position)
        const t = fraction(time, start, end)
        const offset = 1 - t * t * (3 - 2 * t)
        node.position.set(rest.x + x * offset, rest.y + y * offset, rest.z + z * offset)
        if (travelling && edge !== undefined) {
          const travel = flight(phase - delay, .35 + .13 * start)
          node.position.addScaledVector(up, drop)
          if (edge === 'top') node.position.addScaledVector(up, .86 * travel)
          else node.position.addScaledVector(right, edge * .56 * travel)
        }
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
