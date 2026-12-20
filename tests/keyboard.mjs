import test from 'node:test'
import assert from 'node:assert/strict'
import { editorLift } from '../assets/dock.js'

// The homepage sends only the part hidden below visualViewport. On iPhone
// the accessory bar and compact address pill may overlay that viewport.
test('iPhone typing clears the toolbar and browser address pill after a pan or resize', () => {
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
