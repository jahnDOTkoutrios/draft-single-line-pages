import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from '../animation/vendor.js'
import { compile, focusPoint, position } from '../animation/sequence.js'
import {
  drawingTime, exchangeAt, exchangesFor, exchangeSeconds, liveExchange,
  scheduleExchanges, timeAtStop, toolFrame,
} from '../animation/tool-change.js'
import { morphTool } from '../animation/tool-pose.js'

const pen = (tool, at) => ({ tool, color: '#005fff', at })
const shot = tool => ({ ...pen(tool), text: '', delay: 0.2, hold: 0.5, speed: 1, changes: [] })
const pair = (a, b) => compile({ bed: 'A4', shots: [a, b] }).clips[1]

test('older shots keep their timing and the incoming shot chooses the exchange', () => {
  const a = shot('Pencil'), b = shot('Marker')
  const legacy = pair(a, b)
  const cut = pair(a, { ...b, toolTransition: 'cut' })
  assert.equal(cut.finish, legacy.finish)
  assert.deepEqual(cut.points, legacy.points)
  assert.equal(legacy.extra, 0)
  const anim = { ...b, toolTransition: 'morph' }
  const c = pair(a, anim)
  assert.equal(c.extra, exchangeSeconds)
  assert.equal(c.finish, c.write + exchangeSeconds)
  assert.equal(toolFrame(b, exchangeAt(c, c.start)).tool, 'Pencil')
  assert.equal(toolFrame(b, exchangeAt(c, c.write + 0.7)).tool, 'Marker')
  assert.equal(exchangeAt(c, c.finish), undefined)
  assert.equal(pair(a, { ...anim, fresh: true }).extra, exchangeSeconds)
  assert.equal(pair({ ...a, machine: 'drill', tool: 'V-bit' }, anim).extra, 0)
  assert.equal(pair({ ...a, changes: [pen('Marker', 0.8)] }, anim).extra, 0)
})

test('tool stops freeze motion in real seconds and preserve drawing coordinates on reverse seeks', () => {
  for (const speed of [0.1, 1, 10]) {
    const c = { base: 2, write: 3, points: [
      { time: 0, x: 0, z: 0, h: 0 }, { time: 2, x: 2, z: 0, h: 0, ink: true },
    ], shot: { ...shot('Pencil'), speed, toolTransition: 'morph', changes: [
      pen('Marker', 0.2), { ...pen('Marker', 0.3), color: '#ff0000' }, pen('Jumbo', 0.31),
    ] } }
    scheduleExchanges(c, exchangesFor(c.shot, shot('Fineliner')))
    assert.deepEqual(c.exchanges.map(e => e.at), [0, 0.2, 0.31])
    for (const f of [1, 0.31, 0.3, 0.2, 0.05, 0]) {
      const t = timeAtStop(c, f)
      assert.ok(Math.abs(drawingTime(c, t) - f * c.base) < 1e-8)
    }
    const t = timeAtStop(c, 0.2)
    for (const delta of [0.95, 0.5, 0.01]) {
      const p = position(c, t + delta)
      assert.equal(p.x, 0.4)
      assert.ok(Math.abs(focusPoint(c, t + delta).x - p.x) < 1e-9)
      assert.equal(p.ink, false)
    }
    assert.equal(position(c, t + exchangeSeconds + 0.001).ink, true)
  }
})

test('gel modes sharing the same die leave the head in place', () => {
  const gel = gelForm => ({ machine: 'gel', gelForm, toolTransition: 'morph' })
  assert.equal(exchangesFor(gel('twist'), gel('twistAll')).length, 0)
  assert.equal(exchangesFor(gel('round'), gel('strand')).length, 0)
  assert.equal(exchangesFor(gel('extrude'), gel('revolve')).length, 1)
})

test('gel drives span the socket and the die stays at the print point', () => {
  const head = new Group(), outlet = new Group()
  const forms = ['round', 'twist', 'extrude', 'revolve']
  const nozzles = forms.map(() => {
    const drive = new Group(), die = new Group()
    head.add(drive)
    outlet.add(die)
    return { drive, die }
  })
  const gel = gelForm => ({ ...pen('Soft rubber'), gelForm })
  for (const a of forms) for (const b of forms) if (a !== b) {
    const reset = morphTool({ nozzles }, { ...gel(b), sourceTool: gel(a), exchange: 0.5 })
    for (const parent of [head, outlet]) {
      const [base, body] = parent.children.at(-1).children.map(({ geometry }) => {
        geometry.computeBoundingBox()
        const { min, max } = geometry.boundingBox
        assert.ok(max.x > min.x && max.y > min.y && max.z > min.z)
        return geometry.boundingBox
      })
      assert.equal(base.max.y, body.min.y)
      if (parent === head) assert.ok(base.min.y < 0 && body.max.y > 0)
      else assert.equal(base.min.y, 0)
    }
    reset()
  }
})

test('new selections reverse the same morph or finish it before the next one', () => {
  const a = pen('Marker'), b = pen('Pencil'), c = pen('Jumbo')
  const initial = liveExchange(a, b, null, 4)
  assert.equal(initial.progress, 0)
  const moving = { ...initial, progress: 0.25 }
  const reverse = liveExchange(b, a, moving, 0.01)
  assert.equal(reverse.progress, 0.75)
  assert.equal(reverse.to.tool, a.tool)
  const queued = liveExchange(b, c, moving, 0.01)
  assert.equal(queued.to.tool, b.tool)
  const next = liveExchange(c, c, queued, 0.18)
  assert.equal(next.from.tool, b.tool)
  assert.equal(next.to.tool, c.tool)
  assert.equal(liveExchange(c, c, next, 1), undefined)
})

test('old reassembly shots map to the same intervals as Morph', () => {
  const a = shot('Pencil'), b = shot('Jumbo')
  const times = toolTransition => pair(a, { ...b, toolTransition }).exchanges.map(e => e.start)
  assert.deepEqual(times('assemble'), times('morph'))
})

test('all pen pairs keep a solid profile at the same contact point and fit inside the collets', () => {
  const holder = new Group(), original = new Group()
  holder.position.set(0.12, 0.36, -0.4)
  holder.add(original)
  const tools = ['Fineliner', 'Pencil', 'Broad nib', 'Jumbo', 'Marker', 'Double fineliner']
  function sample(a, b, t) {
    const reset = morphTool({ pen: holder }, { ...pen(b), sourceTool: pen(a), exchange: t })
    const layer = holder.children[1], bounds = []
    assert.ok(layer.visible && !original.visible)
    for (const mesh of layer.children.filter(m => m.visible)) {
      const g = mesh.geometry
      g.computeBoundingBox()
      const { min, max } = g.boundingBox
      assert.ok(min.y >= 0 && max.y > min.y && max.x > min.x && max.z > min.z)
      if (min.y < 0.426 && max.y > 0.138)
        assert.ok(Math.max(-min.x, max.x, -min.z, max.z) < 0.103)
      if (!min.y) assert.equal(bounds.length % 12, 0)
      else assert.equal(bounds.at(-1).max.y, min.y)
      bounds.push(g.boundingBox)
    }
    assert.equal(bounds[0].min.y, 0)
    assert.ok(bounds.at(-1).max.y > 1 && bounds.at(-1).max.y < 1.26)
    reset()
    assert.ok(original.visible && !layer.visible)
    assert.deepEqual(holder.position.toArray(), [0.12, 0.36, -0.4])
    return bounds
  }
  for (const a of tools) for (const b of tools) if (a !== b) {
    const mid = sample(a, b, 0.5)
    sample(a, b, 0.99)
    sample(b, a, 0.8)
    assert.deepEqual(sample(a, b, 0.5), mid)
    assert.deepEqual(sample(b, a, 0.5), mid)
  }
})
