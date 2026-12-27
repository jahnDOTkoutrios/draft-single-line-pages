import test from 'node:test'
import assert from 'node:assert/strict'
import { penExchange } from '../assets/pen-exchange.js'
import { machines } from '../animation/machines.js'
import { compile } from '../animation/sequence.js'

const pen = tool => ({ machine: 'plotter', tool, color: '#005fff', color2: '#ff0000' })

test('printing switches pens immediately, even if an idle exchange was in flight', () => {
  const previous = pen('Marker')
  const target = pen('Pencil')
  const started = penExchange(previous, target, null, 0)
  assert.ok(started)
  for (const paused of [false, true]) {
    const printing = { ...target, running: true, paused }
    assert.equal(penExchange(previous, printing, null, 0), undefined)
    assert.equal(penExchange(previous, printing, started, 1 / 60), undefined)
  }
})

test('only idle plotter pen changes start an exchange', () => {
  const a = pen('Marker')
  assert.equal(penExchange(null, a, null, 0), undefined)
  assert.equal(penExchange(a, { ...a, color: '#000000' }, null, 0), undefined)
  for (const [machine, { tools }] of Object.entries(machines)) {
    if (machine === 'plotter') continue
    const other = { machine, tool: tools[0] }
    assert.equal(penExchange(a, other, null, 0), undefined)
    assert.equal(penExchange(other, a, null, 0), undefined)
    for (const tool of tools) assert.equal(penExchange(other, { machine, tool }, null, 0), undefined)
  }
})

test('all pens change at zero scale, easing out and back in without overshoot', () => {
  for (const from of machines.plotter.tools) for (const to of machines.plotter.tools) {
    if (from === to) continue
    const target = pen(to)
    let state = penExchange(pen(from), target, null, 0)
    let zero = false
    assert.equal(state.scale, 1)
    for (let i = 0; i < 40 && state; i++) {
      const next = penExchange(target, target, state, i ? 1 / 60 : 0)
      if (!next) {
        assert.equal(i, 39)
        assert.ok(zero && state.scale > 0.99)
        state = next
        break
      }
      assert.ok(next.scale >= 0 && next.scale <= 1)
      assert.ok(zero ? next.scale >= state.scale : next.scale <= state.scale)
      if (next.scale === 0) zero = true
      assert.equal(next.pen.tool, zero ? to : from)
      state = next
    }
    assert.equal(state, undefined)
  }
})

test('the pen clears the holder before shrinking and returns along the same accelerating curve', () => {
  const a = pen('Pencil'), b = pen('Marker')
  const start = penExchange(a, b, null, 0)
  const step = (state, dt) => penExchange(b, b, state, dt)
  const quarter = .25 / 4
  const early = step(start, quarter)
  const raised = step(early, quarter)
  const cleared = step(raised, .035)
  const shrinking = step(raised, quarter)
  const peak = step(shrinking, quarter)
  assert.ok(early.lift > 0 && raised.lift < .426)
  assert.equal(raised.scale, 1)
  assert.ok(cleared.lift > .426)
  assert.equal(cleared.scale, 1)
  assert.ok(shrinking.lift > .754)
  assert.ok(shrinking.scale < 1 && shrinking.scale > 0)
  assert.ok(raised.lift - early.lift > 3 * early.lift)
  assert.ok(shrinking.lift - raised.lift > raised.lift - early.lift)
  assert.equal(peak.lift, 3.38)
  // The last quarter of the lift and first quarter of the return
  // each cover more than two thirds of the travel.
  assert.ok(peak.lift - shrinking.lift > peak.lift * 2 / 3)
  assert.equal(peak.scale, 0)
  let incoming = step(peak, .15)
  assert.equal(incoming.scale, 0)
  for (const out of [shrinking, raised, early]) {
    incoming = step(incoming, quarter)
    assert.equal(incoming.pen.tool, b.tool)
    assert.ok(Math.abs(incoming.lift - out.lift) < 1e-10)
    assert.ok(Math.abs(incoming.scale - out.scale) < 1e-10)
  }
  assert.equal(step(incoming, quarter), undefined)
})

test('the holder stays empty for 150 ms even if the choice changes during the pause', () => {
  const a = pen('Marker'), b = pen('Pencil'), c = pen('Jumbo')
  let state = penExchange(a, b, null, 0)
  for (const dt of [.1, .1, .08]) state = penExchange(b, b, state, dt)
  assert.equal(state.scale, 0)
  state = penExchange(b, c, state, .11)
  assert.equal(state.scale, 0)
  state = penExchange(c, c, state, .02)
  assert.equal(state.pen.tool, c.tool)
  assert.ok(Math.abs(state.amount - .01 / .25) < 1e-9)
})

test('rapid choices reverse smoothly or replace a pending pen at zero', () => {
  const a = pen('Marker'), b = pen('Pencil'), c = pen('Jumbo')
  const start = penExchange(a, b, null, 0)
  const out = penExchange(b, b, start, .19)
  const reverse = penExchange(b, a, out, .07)
  assert.equal(reverse.pen.tool, a.tool)
  assert.ok(reverse.scale > out.scale)
  const redirected = penExchange(b, c, out, .15)
  assert.equal(redirected.scale, 0)
  assert.equal(redirected.pen.tool, c.tool)
})

test('Studio ignores saved morph and reassembly settings', () => {
  const shot = tool => ({ ...pen(tool), text: '', delay: 0, hold: .1, speed: 1, changes: [] })
  function times(toolTransition) {
    const b = { ...shot('Marker'), toolTransition, changes: [{ ...pen('Pencil'), at: .5 }] }
    const c = compile({ bed: 'A4', shots: [shot('Fineliner'), b] }).clips[1]
    return [c.start, c.write, c.finish, c.end, c.points]
  }
  assert.deepEqual(times('assemble'), times('cut'))
  assert.deepEqual(times('morph'), times('cut'))
})
