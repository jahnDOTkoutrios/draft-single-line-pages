import { interpolateNib, restingNib } from '../animation/sequence.js?v=27'
import { releaseFilament, unpick } from './clear-material.js?v=2'
import * as T from '../animation/vendor.js?v=6'
import { slideBatches } from './assembly-batches.js'
import { paperFeed } from './clear-paper.js?v=3'

const duration = { plotter: 1.32, drill: 1.36, printer: 1.2, sewing: 1.08, mirror: .92, gel: 1.46 }
function ease(t, a, b) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// The controls at the front of the mill stand proud of the work surface.
// Release the hold-downs and clear both encoders before advancing the stock.
function stockFeed(model, bed) {
  const tiles = model.children.filter(part => part.name === 'MachinedPlate')
  const clamps = [], batches = {}
  const track = slideBatches([model.getObjectByName('Fixture')], batches, nodes => clamps.push(...nodes))
  track('clamps-1')
  track('clamps1')
  const height = .041
  const geometry = new T.BoxGeometry(bed.width, height, bed.depth)
  const material = tiles[0].material.clone()
  material.vertexColors = false
  const blank = new T.Mesh(geometry, material)
  blank.receiveShadow = blank.castShadow = true
  // Leave the top open so the actual milled channels remain visible.
  const sides = geometry.clone()
  const indices = Array.from(sides.index.array)
  indices.splice(12, 6)
  sides.setIndex(indices)
  const back = new T.Mesh(sides, material)
  return {
    draw({ t, ramp, move, attach, shade }) {
      const release = ramp(0, .13) * (1 - ramp(.86, 1))
      const rise = .098 * ramp(.1, .22) * (1 - ramp(.76, .9))
      const out = 8 * Math.max(0, (t - .19) / .69) ** 2.2
      const incoming = -8 * Math.max(0, (.8 - t) / .69) ** 2.2
      for (const node of clamps) move(node, 0, release * .126, 0)
      batches.syncAssembly()
      back.position.set(0, .326 - height / 2 + rise, out)
      attach(back)
      for (const part of tiles) move(part, 0, rise, out)
      blank.position.set(0, .326 - height / 2 + rise, incoming)
      if (incoming > -8) attach(blank)
      shade(out, incoming)
    },
    restore: batches.syncAssembly,
    dispose() { geometry.dispose(); sides.dispose(); material.dispose() },
  }
}

// Flex the removable print sheet up at the front. The instant it snaps
// back, the deposited layers keep travelling together, clear of the dial.
function ejectPrint(model, bed, map, fresh) {
  const geometry = new T.BoxGeometry(bed.width, .009, bed.depth)
  const material = new T.MeshStandardMaterial({ map, roughness: .78 })
  const plate = new T.Mesh(geometry, material)
  const print = releaseFilament(model)
  plate.receiveShadow = plate.castShadow = true
  // The box top faces the opposite texture direction to the Blender bed.
  for (let i = 0; i < geometry.attributes.uv.count; i++)
    geometry.attributes.uv.setY(i, 1 - geometry.attributes.uv.getY(i))
  return {
    draw(frame) {
      const { t, ramp, hide, attach } = frame
      const release = .35
      const tilt = .113 * ramp(.11, release)
      const snap = ramp(release, .48)
      const rise = .018 * ramp(.03, .14) + Math.sin(tilt) * bed.depth / 2
      hide(model.getObjectByName('A4'))
      material.map = t < release ? map : fresh
      plate.rotation.x = -tilt * (1 - snap)
      plate.position.set(0, .326 - .0045 * Math.cos(plate.rotation.x) + rise * (1 - snap) +
        .012 * Math.sin(Math.PI * ramp(.48, .59)), -.0045 * Math.sin(plate.rotation.x))
      attach(plate)
      const flight = Math.max(0, t - release) * duration.printer
      print.draw(frame, flight, rise, tilt - .24 * ramp(.44, .79))
    },
    dispose() { print.dispose(); geometry.dispose(); material.dispose() },
  }
}

// The normal chassis shadow is baked. Extend the same soft contact onto
// the table under the two moving sheets while they are outside the bed.
function floorShadows(bed) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 192
  const ctx = canvas.getContext('2d')
  ctx.shadowColor = '#12151b38'
  ctx.shadowBlur = 13
  ctx.shadowOffsetX = 300
  ctx.fillRect(24 - 300, 22, 208, 148)
  const map = new T.CanvasTexture(canvas)
  const mat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  const geo = new T.PlaneGeometry(bed.width * 256/208, bed.depth * 192/148)
  const pair = [new T.Mesh(geo, mat), new T.Mesh(geo, mat)]
  return {
    place(zs, attach) {
      pair.forEach((mesh, i) => {
        if (Math.abs(zs[i]) >= 8) return
        mesh.rotation.x = -Math.PI / 2
        mesh.position.set(.04, .001, zs[i] - .04)
        attach(mesh)
      })
    },
    dispose() { geo.dispose(); mat.dispose(); map.dispose() },
  }
}

// Clearing commits immediately. Only the live view retains the frozen pass.
// A new pass, export or machine switch can safely interrupt any frame.
export function surfaceChange(frozen, timeline, makeBlank) {
  const { shot, point } = frozen
  const { machine } = shot
  // A long first extrusion is already visible before its endpoint is reached.
  const printing = machine === 'printer' && point.ink && point.time > shot.timeline.clips[shot.index].points[point.index]?.time
  const marked = printing || shot.timeline.clips.some((clip, i) => i <= shot.index && clip.points.some(p =>
    p.ink && (i < shot.index || p.time <= point.time)))
  if (!marked) return null
  const parked = timeline.clips[0].points[0]
  const retract = Math.hypot(point.x - parked.x, point.z - parked.z) > .001 || point.h < parked.h
    ? machine === 'gel' ? .45 : .28 : 0
  let age = 0, t = 0, feed, fresh, shadows
  const ramp = (a, b) => ease(t, a, b)
  // Only the material moves on this clock. Parking the tool is silent.
  function audioTime() {
    if (age < retract || t >= 1) return null
    return { progress: t, seconds: duration[machine] }
  }
  function gelTime() {
    if (machine !== 'gel' || !audioTime()) return null
    if (t < .5) return { leaving: true, progress: t / .5, seconds: duration.gel * .5 }
    if (t < .55) return null
    return { leaving: false, progress: (t - .55) / .45, seconds: duration.gel * .45 }
  }
  function sample(dt, current, home) {
    if (current.timeline !== timeline) return
    age += dt
    t = Math.max(0, (age - retract) / duration[machine])
    if (t >= 1) return
    const lift = retract ? ease(age, 0, retract * .42) : 1
    const park = retract ? ease(age, retract * .36, retract) : 1
    const h = { drill: .143, printer: .25, sewing: .105 }[machine] ?? home.h
    const raised = retract ? lift : ramp(0, .13)
    const tip = { ...point, ink: false,
      x: point.x + (home.x - point.x) * park, z: point.z + (home.z - point.z) * park,
      h: point.h + (h - point.h) * raised + (home.h - h) * ramp(.85, 1),
    }
    if (point.nib) tip.nib = interpolateNib(point.nib, home.nib ?? restingNib, park, false)
    const display = { ...current, timeline: shot.timeline, index: shot.index, seconds: shot.seconds,
      printingForm: shot.printingForm, frozenPoint: point }
    if (machine === 'mirror') display.resetProgress = t
    if (machine === 'gel') display.gelLevel = current.gelLevel * (1 - ramp(0, .5) + ramp(.55, 1))
    return { shot: display, point: tip }
  }
  function draw(id, model, parts, render) {
    const undo = []
    function move(node, x, y, z) {
      if (!node) return
      const pos = node.position, start = pos.clone()
      undo.push(() => pos.copy(start))
      pos.set(pos.x + x, pos.y + y, pos.z + z)
    }
    function shade(...zs) {
      shadows ??= floorShadows(timeline.bed)
      shadows.place(zs, attach)
    }
    function hide(node) {
      const visible = node.visible
      undo.push(() => { node.visible = visible })
      node.visible = false
    }
    function attach(mesh) {
      model.add(mesh)
      undo.push(() => model.remove(mesh))
    }
    try {
      if (machine === 'gel') {
        // Follow the receding bath down towards the intake, then refill.
        const drop = ramp(.21, .55)
        for (const piece of model.children) {
          if (piece.name !== 'GelPrint' || !piece.visible) continue
          if (drop === 1) hide(piece)
          else {
            const scale = piece.scale.clone()
            undo.push(() => piece.scale.copy(scale))
            const pinch = ramp(.27, .55)
            piece.scale.multiplyScalar(1 - pinch)
            move(piece, (-timeline.bed.width / 2 + .13 - piece.position.x) * pinch,
              (.34 - piece.position.y) * drop, (timeline.bed.depth / 2 - .13 - piece.position.z) * pinch)
          }
        }
      } else if (machine !== 'mirror' && t > 0) {
        if (!feed) {
          const map = model.getObjectByName('A4_2').material.map
          if (machine !== 'drill') {
            fresh = new T.CanvasTexture(makeBlank(timeline))
            fresh.flipY = false
            fresh.colorSpace = map.colorSpace
          }
          if (machine === 'drill') feed = stockFeed(model, timeline.bed)
          else if (machine === 'printer') feed = ejectPrint(model, timeline.bed, map, fresh)
          else if (machine === 'sewing') feed = unpick(model, fresh, frozen)
          else feed = paperFeed(timeline.bed, map, fresh)
        }
        feed.draw({ model, parts, t, ramp, move, hide, attach, shade })
      }
      render()
    } finally {
      for (const reset of undo) reset()
      feed?.restore?.()
    }
  }
  return { sample, draw, audioTime, gelTime, dispose() { feed?.dispose(); fresh?.dispose(); shadows?.dispose() } }
}
