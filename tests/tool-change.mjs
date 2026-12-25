import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from '../animation/vendor.js'
import { compile, position } from '../animation/sequence.js'
import {
  drawingTime, exchangeAt, exchangesFor, exchangeSeconds, liveExchange,
  scheduleExchanges, timeAtStop, toolFrame,
} from '../animation/tool-change.js'
import { separateTool } from '../animation/tool-pose.js'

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
  const anim = { ...b, toolTransition: 'assemble' }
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
    ], shot: { ...shot('Pencil'), speed, toolTransition: 'assemble', changes: [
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
      assert.equal(p.ink, false)
    }
    assert.equal(position(c, t + exchangeSeconds + 0.001).ink, true)
  }
})

test('gel modes sharing the same die leave the head in place', () => {
  const gel = gelForm => ({ machine: 'gel', gelForm, toolTransition: 'assemble' })
  assert.equal(exchangesFor(gel('twist'), gel('twistAll')).length, 0)
  assert.equal(exchangesFor(gel('round'), gel('strand')).length, 0)
  assert.equal(exchangesFor(gel('extrude'), gel('revolve')).length, 1)
})

test('retargeting the live exchange preserves the currently visible pen', () => {
  const a = pen('Marker'), b = pen('Pencil'), c = pen('Jumbo')
  const first = liveExchange(a, b, null, 4)
  assert.equal(first.progress, 0)
  const early = liveExchange(b, c, { ...first, progress: 0.25 }, 0.01)
  assert.equal(toolFrame(c, early).tool, a.tool)
  const late = liveExchange(b, c, { ...first, progress: 0.75 }, 0.01)
  assert.equal(toolFrame(c, late).tool, b.tool)
  assert.equal(late.progress, 0.25)
  assert.equal(liveExchange(c, c, late, 1), undefined)
})

test('withdrawal and the hidden midpoint restore every part on arbitrary seeks', () => {
  const pen = new Group(), nib = new Group(), clamp = new Group(), rail = new Group()
  clamp.name = 'Finger_grip'
  pen.add(nib)
  pen.position.set(0.12, 0.36, -0.4)
  const parts = { pen, moving: [{ part: clamp, head: true }, { part: rail, head: false }] }
  const before = pen.position.clone()
  for (const f of [0.7, 0.5, 0.3, 0.7]) {
    const reset = separateTool(parts, f)
    assert.ok(clamp.position.x > 0 && pen.position.y > before.y && nib.position.y < 0)
    assert.equal(pen.visible, f !== 0.5)
    assert.equal(rail.position.length(), 0)
    reset()
    assert.deepEqual(pen.position, before)
    assert.equal(pen.visible, true)
    assert.equal(pen.scale.x, 1)
    assert.equal(nib.position.y, 0)
    assert.equal(clamp.position.length(), 0)
  }
})
