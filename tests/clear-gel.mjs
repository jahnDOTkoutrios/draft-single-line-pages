import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Group, Mesh, Vector3 } from '../animation/vendor.js'
import { compile, position } from '../animation/sequence.js'
import { deposits } from '../animation/gel.js'
import { outlet } from '../animation/gel-flow.js'
import { surfaceChange } from '../assets/clear-surface.js'
import { drainGel } from '../assets/clear-gel.js'
import { work } from '../assets/work.js'

test('the near end of a long stroke stretches first and its highlights follow the bend', () => {
  const model = new Group(), bed = { width: 2.97, depth: 2.1 }
  const bar = new Mesh(new BoxGeometry(2.6, .08, .1, 64, 1, 1))
  bar.position.set(0, .8, .5)
  bar.name = 'GelPrint'
  model.add(bar)
  const drain = drainGel(model, bed)
  const bounds = t => {
    let box
    drain.draw({ t, hide() {}, attach(mesh) {
      const geometry = mesh.geometry
      geometry.computeBoundingBox()
      box = geometry.boundingBox.clone().translate(mesh.position)
      const reference = geometry.clone()
      reference.computeVertexNormals()
      const expected = reference.attributes.normal.array
      assert.ok(geometry.attributes.normal.array.every((v,i) => Math.abs(v - expected[i]) < 1e-5))
    } })
    return box
  }
  const early = bounds(.12)
  assert.ok(early.min.y < .7 && early.max.y > .84)
  assert.ok(early.max.z > .6 && Math.abs(early.max.x - 1.3) < .001)
  const late = bounds(.49)
  assert.ok(late.max.x < -1 && late.min.x > -bed.width / 2)
  assert.ok(late.min.z > .55 && late.max.z < bed.depth / 2)
  assert.equal(bounds(.55), undefined)
  drain.dispose()
})

function letterPair() {
  const settings = {
    text: 'II', machine: 'gel', gelForm: 'extrude', tool: 'Satin silicone', color: '#129dd5',
    changes: [{ at: .25, color: '#ff6622', tool: 'Soft rubber' }],
    x: 50, y: 50, size: 100, park: true, delay: 0, speed: 1, hold: 0,
  }
  const timeline = compile({ bed: 'A4', shots: [settings] })
  return { ...settings, timeline, index: 0, layerStart: 0 }
}

// Halfway through the second I. The two glyphs share position buffers,
// the first changes ink, and the live rim has a draw offset and child caps.
function partialPrint() {
  const shot = letterPair()
  const clip = shot.timeline.clips[0], { cuts } = clip.bodies[1]
  shot.seconds = clip.write + cuts[Math.floor(cuts.length / 2)].time
  const point = position(clip, shot.seconds)
  const model = new Group()
  model.position.set(.12, -.07, .04)
  model.rotation.y = .26
  deposits(model)(shot, point, {})
  const blank = work('gel', shot.color)
  const change = surfaceChange({ shot, point }, blank.timeline)
  let elapsed = 0
  function frame(t, inspect) {
    const next = .45 + 1.92*t // retract, then drain and refill
    const display = change.sample(next - elapsed, { timeline: blank.timeline, gelLevel: 1 }, blank.advance(0))
    elapsed = next
    change.draw('gel', model, {}, inspect)
    return display.shot.gelLevel
  }
  const { bed } = shot.timeline
  const intake = new Vector3(-bed.width/2 + .13, .347, bed.depth/2 - .13)
  return { model, frame, change, intake: model.localToWorld(intake) }
}

// Measure the rendered triangles in world space. A compacted replacement
// can have entirely different vertex indices and unused buffer capacity.
function rendered(model, sources) {
  model.updateMatrixWorld(true)
  const counts = {}, centre = new Vector3(), p = new Vector3()
  let total = 0
  model.traverseVisible(mesh => {
    if (mesh.name !== 'GelPrint') return
    const { attributes, index, drawRange } = mesh.geometry
    if (sources) {
      assert.ok(!sources.positions.has(attributes.position.array))
      assert.ok(sources.materials.has(mesh.material))
      assert.ok(attributes.normal.array.every(Number.isFinite))
    }
    const { start, count } = drawRange
    const end = Math.min(start + count, index?.count ?? attributes.position.count)
    const color = mesh.material.color.getHexString()
    counts[color] = (counts[color] ?? 0) + end - start
    for (let i = start; i < end; i++) {
      const vertex = index ? index.getX(i) : i
      centre.add(p.fromBufferAttribute(attributes.position, vertex).applyMatrix4(mesh.matrixWorld))
      total++
    }
  })
  assert.ok(Number.isFinite(centre.lengthSq()))
  return { counts, centre: centre.divideScalar(total || 1), total }
}

test('the visible prefix and both pigments travel into the intake and stay gone on refill', () => {
  const { model, frame, change, intake } = partialPrint()
  const original = rendered(model)
  assert.deepEqual(Object.keys(original.counts).sort(), ['129dd5', 'ff6622'])
  const sources = { positions: new Set(), materials: new Set() }
  model.traverseVisible(m => {
    if (!m.isMesh) return
    sources.positions.add(m.geometry.attributes.position.array)
    sources.materials.add(m.material)
  })
  // The first suction frame swaps geometry before any appreciable movement.
  for (const t of [0, .0001]) frame(t, () => {
    const start = rendered(model, t ? sources : null)
    assert.deepEqual(start.counts, original.counts)
    assert.ok(start.centre.distanceTo(original.centre) < 1e-6)
  })
  frame(.1, () => assert.deepEqual(rendered(model).counts, original.counts))
  for (const t of [.25, .4]) frame(t, () => {
    const moving = rendered(model, sources)
    assert.ok(moving.total > 0 && moving.total <= original.total)
    assert.ok(moving.centre.distanceTo(intake) < original.centre.distanceTo(intake))
  })
  const empty = () => model.traverseVisible(m => assert.notEqual(m.name, 'GelPrint'))
  assert.ok(frame(.56, empty) < .02)
  assert.ok(frame(.84, empty) > .5)
  change.dispose()
})

test('an interrupted draw restores shared geometry, child caps and the original draw ranges', () => {
  const { model, frame, change } = partialPrint()
  function snapshot() {
    const state = []
    model.updateMatrixWorld(true)
    model.traverse(m => {
      if (!m.isMesh) return
      const { attributes, index, drawRange, uuid } = m.geometry
      state.push([m.uuid, m.parent.uuid, m.visible, m.matrixWorld.toArray(), m.material.uuid, uuid,
        { ...drawRange }, index?.array.slice(), Object.values(attributes).map(a => a.array.slice())])
    })
    return state
  }
  const original = snapshot()
  assert.throws(() => frame(.23, () => { throw Error('interrupted') }), /interrupted/)
  assert.deepEqual(snapshot(), original)
  frame(.31, () => assert.ok(rendered(model).total > 0))
  assert.equal(change.sample(.01, { timeline: {} }), undefined)
  change.dispose()
  assert.deepEqual(snapshot(), original)
})

test('Clear during pinch-off leaves the deposited prefix without dragging a jet to park', () => {
  const shot = letterPair()
  const clip = shot.timeline.clips[0]
  const end = clip.points.find((p, i, a) => p.ink && !a[i + 1].ink && a[i + 1].h > p.h)
  shot.seconds = clip.write + end.time + .015
  const point = position(clip, shot.seconds), flow = outlet(clip, point)
  assert.ok(flow.release > 0 && flow.release < 1)
  const model = new Group(), print = deposits(model)
  print(shot, point, {})
  const deposited = rendered(model)
  print(shot, point, flow, shot.gelForm)
  assert.ok(rendered(model).total > deposited.total)

  const blank = work('gel', shot.color)
  const change = surfaceChange({ shot, point }, blank.timeline)
  for (const dt of [.08, .52]) {
    const frame = change.sample(dt, { ...shot, timeline: blank.timeline, gelLevel: 1 }, blank.advance(0))
    print(frame.shot, frame.point, outlet(clip, frame.point), shot.gelForm)
    assert.deepEqual(rendered(model), deposited)
  }
  change.dispose()
})
