import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Color, Group } from '../animation/vendor.js'
import { expose, mirrors } from '../animation/mirror.js'

const blue = '#005fff', red = '#f93732', green = '#00896a', orange = '#ff8000'

test('a tile retains distinct recent colours and Reverse exchanges its faces without adding ink', () => {
  const hit = { row: 1, col: 3, tool: 'Ray', tint: new Color(blue) }
  let state = expose(null, hit, 0)
  state = expose(state, hit, .5, state.pass)
  assert.equal(state.shine, 0) // an intersection within a single pass
  for (const [i, color] of [red, green, orange, red].entries())
    state = expose(state, { ...hit, tint: new Color(color) }, i + 1)
  assert.deepEqual(state.palette.map(c => '#' + c.getHexString()), [red, orange, green, blue])
  const repeated = expose(state, { ...hit, tint: new Color(red) }, 5)
  assert.ok(repeated.shine > 0)
  assert.equal(repeated.palette, state.palette)
  const reverse = expose(repeated, { ...hit, tool: 'Reverse' }, 6)
  assert.equal(reverse.left, repeated.right)
  assert.equal(reverse.right, repeated.left)
  assert.equal(reverse.angle, -repeated.angle)
  assert.equal(reverse.palette, repeated.palette)
})

// A narrow horizontal stroke, small enough to check every mirror.
function loom(colors) {
  const clips = colors.map((color, i) => ({
    shot: { color, tool: 'Ray', speed: 1 }, base: 1, write: i,
    points: [{ x: -.4, z: 0, time: 0 }, { x: .4, z: 0, time: 1, ink: true }],
  }))
  const timeline = { clips, reactive: false }
  const model = new Group()
  const update = mirrors(model, { width: .96, depth: .18 })
  const { position, color } = model.children[0].geometry.attributes
  return (index, time = 1, yaw = 0, layerStart = 0) => {
    update({ timeline, index, seconds: index + time, yaw, tilt: yaw ? 25 : 90, layerStart }, { time })
    const row = []
    for (let i = 0; i < color.count; i += 4) {
      if (Math.abs(position.getZ(i) + position.getZ(i + 2)) > .001 || Math.abs(position.getX(i)) > .35) continue
      row.push([color.getX(i), color.getY(i), color.getZ(i)])
    }
    return row
  }
}

test('four passes remain distinct on both sides and overhead, and seeking reproduces the same weave', () => {
  const draw = loom([blue, red, green, orange])
  for (const yaw of [-90, 0, 90]) {
    const row = draw(3, 1, yaw)
    assert.ok(row.some(([r,g,b]) => b > r && b > g))
    assert.ok(row.some(([r,g,b]) => g > r && g > b))
    assert.ok(row.some(([r,g,b]) => r > g && r > b && g - b < .08 * (r - b)))
    assert.ok(row.some(([r,g,b]) => r > g && g - b > .12 * (r - b)))
  }
  const full = draw(3)
  const first = draw(0)
  const half = draw(1, .5)
  const middle = Math.floor(first.length / 2)
  assert.notDeepEqual(half.slice(0, middle), first.slice(0, middle))
  assert.deepEqual(half.slice(middle + 2), first.slice(middle + 2))
  assert.deepEqual(draw(3), full)
  assert.deepEqual(draw(3, 1, 0, 3), loom([orange])(0))
})

test('repeating the same colour changes the settled reflection on each pass', () => {
  const draw = loom([blue, blue, blue, blue])
  const passes = [0, 1, 2, 3].map(i => draw(i))
  assert.equal(new Set(passes.map(row => JSON.stringify(row))).size, 4)
  assert.deepEqual(draw(0), passes[0])
})
