import test from 'node:test'
import assert from 'node:assert/strict'
import { editorLift, keyboardEdge } from '../assets/dock.js'

test('a measured keyboard edge needs just one gap in Safari and installed mode', () => {
  for (const [offsetTop, bottom] of [[663, 466], [727, 498]]) {
    const row = { offsetTop, offsetHeight: 48 }
    assert.equal(offsetTop + editorLift(row, bottom, 0) + row.offsetHeight, bottom - 10)
  }
})

test('a temporary page pan cannot pull the entry and machine back down', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const changes = []
  const edge = keyboardEdge(value => changes.push(value))
  edge.open(308)
  for (const inset of [0, 134, 247, 409, 0, 341, 409]) {
    edge.measure(inset)
    t.mock.timers.tick(40)
    assert.equal(edge.value, 308)
  }
  t.mock.timers.tick(400)
  assert.deepEqual(changes, [409])
  edge.measure(0)
  t.mock.timers.tick(30)
  edge.measure(409)
  t.mock.timers.tick(600)
  assert.deepEqual(changes, [409])
  edge.measure(0)
  edge.reset()
  t.mock.timers.tick(600)
  assert.deepEqual(changes, [409])
})

test('the estimate expires if a physical keyboard leaves the viewport intact', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const edge = keyboardEdge(() => {})
  edge.open(350)
  edge.measure(0)
  t.mock.timers.tick(600)
  assert.equal(edge.value, 0)
})

test('legacy estimates allow room for the iPhone toolbar and browser address pill', () => {
  for (const [installed, overlay] of [[true, 58], [false, 98]]) {
    for (const bottom of [566, 589, 614]) {
      const row = { offsetTop: 724, offsetHeight: 48 }
      const lift = editorLift(row, bottom, 62, true, installed)
      assert.equal(row.offsetTop + lift + row.offsetHeight, bottom - overlay - 10)
    }
  }
})

test('retain ordinary keyboard spacing and keep the editor in a short visible area', () => {
  const row = { offsetTop: 300, offsetHeight: 44 }
  assert.equal(344 + editorLift(row, 218, 0, false, false), 208)
  assert.ok(300 + editorLift(row, 174, 56, true, false) >= 56)
})
