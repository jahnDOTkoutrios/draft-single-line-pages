import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { swipeStep } from '../assets/specimen.js'

test('each landscape specimen has a matching portrait movie', () => {
  const movies = dir => readdirSync(new URL('../assets/specimens/' + dir, import.meta.url))
    .filter(name => name.endsWith('.mp4')).sort()
  assert.ok(movies('').length)
  assert.deepEqual(movies('portrait/'), movies(''))
})

test('horizontal swipes move one board, including long or slightly angled swipes', () => {
  assert.equal(swipeStep(-110, 21), 1)
  assert.equal(swipeStep(44, -8), -1)
  assert.equal(swipeStep(350, 0), -1)
})

test('taps still click, while short, vertical and diagonal drags take no action', () => {
  assert.equal(swipeStep(0, 0), null)
  assert.equal(swipeStep(6, -4), null)
  assert.equal(swipeStep(-34, 0), 0)
  assert.equal(swipeStep(3, 170), 0)
  assert.equal(swipeStep(118, -98), 0)
})
