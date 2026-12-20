import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setCutDepth } from '../assets/cut-depth.js'
import { movement, position } from '../animation/sequence.js'
import { sweeps } from '../animation/mill.js'

// Three independent strokes. A single long feed makes the split inside B
// observable without relying on glyph resampling in a particular browser.
function pass() {
  const home = { x: 1, z: -0.5, h: 0.048 }
  const shot = { machine: 'drill', tool: 'End mill', speed: 1, cutDepth: 1.6, changes: [], park: true }
  const paths = [-0.5, 0, 0.5].map(x => [{ x, z: -0.4 }, { x, z: 0.4 }])
  const path = movement(shot, home, home, false, { paths, scale: 1, missing: [] })
  return { ...path, write: 7, shot }
}

test('a live depth change preserves the finished stroke and the exact part of the current feed', () => {
  const original = pass()
  const cuts = sweeps(original)
  const { a, b } = cuts[3]
  const time = (a.time + b.time) / 2
  const adjusted = setCutDepth(original, time, 2.5)
  const result = sweeps(adjusted)
  assert.deepEqual(result.slice(0, 3), cuts.slice(0, 3))
  assert.equal(result[3].b.h, -0.016)
  assert.ok(Math.abs(result[3].b.z) < 1e-10)
  assert.equal(result[4].a, result[3].b)
  assert.ok(result.slice(4).every(cut => cut.b.h === -0.025))
  assert.equal(adjusted.base, original.base)
  assert.ok(cuts.every(cut => cut.b.h === -0.016))
  const paused = setCutDepth(adjusted, time, 0.3)
  assert.equal(paused.points.length, adjusted.points.length)
  assert.deepEqual(sweeps(paused).slice(0, 4), result.slice(0, 4))
  assert.ok(sweeps(paused).slice(4).every(cut => cut.b.h === -0.003))
})

test('a later tool change and another depth change keep earlier cut heights', () => {
  const clip = pass()
  const { a, b } = sweeps(clip)[3]
  const time = (a.time + b.time) / 2
  const adjusted = setCutDepth(clip, time, 0.5)
  const swap = (time + b.time) / 2
  adjusted.shot.changes.push({ at: swap / adjusted.base, tool: 'V-bit' })
  const cuts = sweeps(adjusted)
  assert.equal(cuts[4].tool, 'End mill')
  assert.equal(cuts[5].tool, 'V-bit')
  assert.equal(cuts[5].b.h, -0.005)
  const travel = (cuts[5].b.time + cuts[6].a.time) / 2
  const last = setCutDepth(adjusted, travel, 2)
  assert.deepEqual(sweeps(last).slice(0, 6), cuts.slice(0, 6))
  assert.ok(sweeps(last).slice(6).every(cut => cut.b.h === -0.02))
  assert.deepEqual(position(last, travel + last.write), position(adjusted, travel + adjusted.write))
  assert.equal(setCutDepth(last, last.base, 1), last)
})
