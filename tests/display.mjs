import test from 'node:test'
import assert from 'node:assert/strict'
import { machineDisplay, openMachineDisplay } from '../animation/rig.js'

function display(...contexts) {
  const attempts = []
  let visible
  function canvas() {
    return {
      getContext(type, options) {
        assert.equal(type, 'webgl2')
        attempts.push(options.antialias)
        return contexts.shift()
      },
      cloneNode: canvas,
      replaceWith(next) {
        assert.equal(this, visible)
        visible = next
      },
    }
  }
  const original = visible = canvas()
  return { original, attempts, visible: () => visible }
}

const healthy = { isContextLost: () => false, getContextAttributes: () => ({ alpha: false }) }
const invalid = { isContextLost: () => false, getContextAttributes: () => null }
class Renderer {
  constructor({ context }) {
    this.alpha = context.getContextAttributes().alpha
  }
}

test('null WebGL attributes retry on a new canvas with a smaller graphics allocation', () => {
  const page = display(invalid, healthy)
  const result = machineDisplay(page.original, Renderer)
  assert.deepEqual(page.attempts, [true, false])
  assert.notEqual(result.canvas, page.original)
  assert.equal(result.canvas, page.visible())
  assert.equal(result.context, healthy)
  assert.equal(result.renderer.alpha, false)
})

test('loss during renderer creation and a failed retry leave a fresh canvas for software', () => {
  let reads = 0
  const interrupted = { ...healthy, getContextAttributes: () => ++reads === 1 ? { alpha: false } : null }
  const page = display(interrupted, { isContextLost: () => true })
  const result = machineDisplay(page.original, Renderer)
  assert.deepEqual(page.attempts, [true, false])
  assert.equal(result.canvas, page.visible())
  assert.equal(result.context, null)
  assert.equal(result.renderer, null)
})

test('available and unsupported WebGL keep the original canvas and surface unrelated errors', () => {
  for (const context of [healthy, null]) {
    const page = display(context)
    const result = machineDisplay(page.original, Renderer)
    assert.deepEqual(page.attempts, [true])
    assert.equal(result.canvas, page.original)
    assert.equal(result.context, context)
  }
  class BrokenRenderer {
    constructor() { throw new Error('Unrelated failure') }
  }
  assert.throws(() => machineDisplay(display(healthy).original, BrokenRenderer), /Unrelated failure/)
})

test('a graphics reset can outlast both initial attempts without locking the viewer into software', async () => {
  const lost = { isContextLost: () => true }
  for (const failures of [2, 3]) {
    const page = display(...Array(failures).fill(lost), healthy)
    const delays = []
    const result = await openMachineDisplay(page.original, Renderer, ms => delays.push(ms))
    assert.equal(result.canvas, page.visible())
    assert.equal(result.context, healthy)
    assert.equal(result.renderer.alpha, false)
    assert.equal(delays.length, failures - 1)
    assert.ok(delays.every(ms => ms > 0))
    assert.deepEqual(page.attempts, [true, ...Array(failures).fill(false)])
  }
})

test('recovery is bounded and adds no delay to healthy or unsupported browsers', async () => {
  for (const context of [healthy, null]) {
    const page = display(context)
    const result = await openMachineDisplay(page.original, Renderer, () => assert.fail('unexpected delay'))
    assert.equal(result.canvas, page.original)
    assert.equal(result.context, context)
  }
  const page = display(invalid, invalid, invalid, invalid)
  const delays = []
  const result = await openMachineDisplay(page.original, Renderer, ms => delays.push(ms))
  assert.equal(result.canvas, page.visible())
  assert.equal(result.context, null)
  assert.equal(result.renderer, null)
  assert.equal(delays.length, 2)
  assert.ok(delays[0] < delays[1] && delays[0] + delays[1] < 2000)
  assert.deepEqual(page.attempts, [true, false, false, false])
})
