import test from 'node:test'
import assert from 'node:assert/strict'
import { machineDisplay } from '../animation/rig.js'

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
