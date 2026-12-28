import test from 'node:test'
import assert from 'node:assert/strict'
import { doublePen, machines } from '../animation/machines.js'
import { penExchange } from '../assets/pen-exchange.js'

const pair = (tool, tool2) => ({ machine: 'plotter', rotary: true, tool, tool2, color: '#005fff', color2: '#fb362d' })
const tools = machines.plotter.tools.filter(t => t !== doublePen)
const pairs = tools.flatMap(a => tools.map(b => pair(a,b)))
const advance = (target, state, dt) => penExchange(target, target, state, dt)

test('every rotary change only replaces the requested tips, one at a time at full retraction', () => {
  for (const from of pairs) for (const to of pairs) {
    let state = penExchange(from, to, null, 0)
    const changes = []
    for (let frame = 0; state && frame < 60; frame++) {
      const { slot, pen, lift, scale } = state
      assert.ok(slot === 1 || slot === 2)
      assert.ok(lift >= 0 && lift <= .036)
      assert.equal(scale, lift === .036 ? 0 : 1)
      const next = advance(to, state, 1/60)
      const mounted = next?.pen ?? to
      for (const [side, field] of [[1, 'tool'], [2, 'tool2']]) {
        if (mounted[field] === pen[field]) continue
        assert.equal(side, slot)
        assert.equal(next.scale, 0)
        assert.equal(next.lift, .036)
        changes.push(field)
      }
      state = next
    }
    assert.equal(state, undefined)
    assert.deepEqual(changes, ['tool','tool2'].filter(key => from[key] !== to[key]))
  }
})

test('withdrawal reverses without a jump and a hidden tip can be redirected without restarting the hold', () => {
  const a = pair('Pencil', 'Marker'), b = pair('Pencil', 'Fineliner'), c = pair('Pencil', 'Jumbo')
  const start = penExchange(a, b, null, 0)
  const out = advance(b, start, .085)
  assert.ok(Math.abs(out.lift - .018) < 1e-10)
  const back = penExchange(b, a, out, .025)
  assert.ok(back.lift < out.lift && back.lift > 0)
  assert.equal(back.pen.tool2, 'Marker')
  assert.equal(advance(a, back, .06), undefined)
  const hidden = advance(b, out, .1)
  const redirected = penExchange(b, c, hidden, .05)
  assert.equal(redirected.pen.tool2, 'Jumbo')
  assert.equal(redirected.scale, 0)
  assert.equal(advance(c, redirected, .03).scale, 1)
  assert.equal(advance(c, redirected, .185), undefined)
})

test('opposite slot requests wait for seating while ink and live print changes remain immediate', () => {
  const a = pair('Pencil', 'Marker'), b = pair('Pencil', 'Jumbo')
  const c = { ...pair('Broad nib', 'Jumbo'), color: '#ff8800', color2: '#008866' }
  const pending = advance(b, penExchange(a,b,null,0), .12)
  const out = penExchange(b,c,pending,.03)
  assert.equal(out.slot, 2)
  assert.equal(out.pen.tool, 'Pencil')
  assert.equal(out.pen.color, c.color)
  assert.equal(out.pen.color2, c.color2)
  assert.equal(advance({ ...c, running: true }, out, 0), undefined)
  const queued = advance(c, out, .27)
  assert.equal(queued.slot, 1)
  assert.equal(queued.lift, 0)
  assert.equal(queued.pen.tool2, 'Jumbo')
  assert.equal(advance(c, queued, .42), undefined)
  assert.equal(penExchange(a, { ...a, color: '#ff8800' }, null, 0), undefined)
  assert.equal(penExchange(pair(doublePen, 'Jumbo'), pair('Fineliner', 'Jumbo'), null, 0), undefined)
})

test('a late style or tool change finishes seating the active part before moving another', () => {
  const a = pair('Pencil', 'Marker'), b = pair('Fineliner', 'Marker')
  const single = { ...a, rotary: false }
  const tip = advance(b, penExchange(a,b,null,0), .06)
  const leaving = penExchange(b, single, tip, .06)
  assert.equal(leaving.slot, undefined)
  assert.equal(leaving.lift, 0)
  assert.equal(leaving.pen.rotary, true)
  const removed = advance(a, penExchange(single,a,null,0), .25)
  const entering = advance(a, removed, .2)
  const retarget = penExchange(a, b, entering, .09)
  assert.ok(retarget.lift < entering.lift)
  assert.equal(retarget.pen.tool, 'Pencil')
  const seated = advance(b, retarget, .11)
  assert.equal(seated.slot, 1)
  assert.equal(seated.lift, 0)
})
