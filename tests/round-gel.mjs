import { test } from 'node:test'
import assert from 'node:assert/strict'
import { changeBead, gelMovement } from '../animation/gel-print.js'
import { roundTip } from '../animation/gel-round.js'
import { gelBath } from '../animation/gel-bend.js'

// The dot on a Draft i has a 46-unit radius. Its entire loop fits in what
// used to be a single reveal batch, including the unprinted return path.
function dot() {
  return Array.from({ length: 59 }, (_, i) => {
    const a = i * Math.PI / 29
    return { x: 46 * Math.cos(a), y: 46 * Math.sin(a) }
  })
}
function print(trace, width, key = 'o', bath) {
  const drawing = { scale: 0.0007, glyphs: [{ key, x: 0, z: 0 }] }
  const points = [{ x: 0, z: 0, h: 1, time: 0 }]
  const step = (p, h, dt) => points.push({ ...p, h, time: points.at(-1).time + dt })
  return gelMovement(drawing, step, points, { gelForm: 'round', gelThickness: width }, trace, bath)[0]
}

// Every open edge of the current print must meet an opposite-facing edge
// of the rounded end. A complete stroke should have no exposed edges.
function checkCuts({ cuts, shape }) {
  const { indices, pos, tips } = shape
  const edges = new Set()
  const key = (a, b) => a * (pos.length / 3) + b
  let cursor = 0
  for (const [i, { end }] of cuts.entries()) {
    for (; cursor < end; cursor += 3) {
      for (let j = 0; j < 3; j++) {
        const a = indices[cursor + j], b = indices[cursor + (j + 1) % 3]
        if (!edges.delete(key(b, a))) edges.add(key(a, b))
      }
    }
    const tip = tips[i]
    if (!tip) {
      assert.equal(edges.size, 0)
      continue
    }
    const cap = roundTip(tip)
    const coords = (p, i) => Array.from(p.slice(3*i, 3*i+3), Math.fround).join(',')
    const border = new Set()
    function add(a, b) {
      if (!border.delete(b + '/' + a)) border.add(a + '/' + b)
    }
    for (const edge of edges) add(coords(pos, Math.floor(edge / (pos.length / 3))), coords(pos, edge % (pos.length / 3)))
    assert.equal(border.size, 32)
    const vertices = Array.from({length: cap.pos.length / 3}, (_, j) => coords(cap.pos, j))
    for (let k = 0; k < cap.indices.length; k += 3)
      for (let j = 0; j < 3; j++)
        add(vertices[cap.indices[k + j]], vertices[cap.indices[k + (j + 1) % 3]])
    assert.equal(border.size, 0, 'Unsealed bead at sample ' + i)
  }
  assert.equal(edges.size, 0)
}

test('Round seals every partially printed loop, even when the bead is wider than the loop', () => {
  for (const width of [60, 100, 140]) checkCuts(print(dot, width))
})

test('a rising and falling bead stays closed at every cut along a bend', () => {
  const bath = gelBath({ width: 2.97, depth: 2.1 })
  const across = () => Array.from({ length: 141 }, (_, i) => ({ x: i * 5 - 350, y: 0 }))
  const along = () => across().map(p => ({ x: 0, y: p.x }))
  const first = print(across, 90, '—')
  bath.add({ bodies: [first], points: [first.cuts.at(-1)] })
  const body = print(along, 90, '|', bath)
  assert.ok(body.shape.tips.some(t => t?.ty > .1))
  assert.ok(body.shape.tips.some(t => t?.ty < -.1))
  checkCuts(body)
})

test('changing width partway through a loop preserves the deposited section and its timing', () => {
  const body = print(dot, 100)
  const cut = body.cuts[20]
  const wide = changeBead(body, cut.time, 140, dot)
  assert.deepEqual(wide.cuts.map(c => c.time), body.cuts.map(c => c.time))
  assert.deepEqual(wide.cuts[20], cut)
  const prefix = body.shape.indices.slice(0, cut.end)
  assert.deepEqual(wide.shape.indices.slice(0, cut.end), prefix)
  const length = (Math.max(...prefix) + 1) * 3
  for (const key of ['pos', 'normal'])
    assert.deepEqual(wide.shape[key].slice(0, length), body.shape[key].slice(0, length))
  checkCuts(wide)
})

test('Round closes abrupt corners and stops between paths without joining separate strokes', () => {
  const trace = () => [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 5 }, { x: 0, y: 5 }]
  checkCuts(print(trace, 140, '+'))
})
