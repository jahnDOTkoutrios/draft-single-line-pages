import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultGap, layout } from '../assets/type.js'
import { area, placementFrame, resizeBox } from '../assets/placement.js'

const box = { origin: { x: -0.5, z: -0.1 }, width: 1, height: 0.52, size: 60 }
const top = (x, z) => [200 + 100 * x, 400 + 100 * z]
const angled = (x, z) => [800 + 200 * x - 60 * z, 450 + 50 * x + 120 * z]
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' should equal ' + b)

test('all four grips scale proportionally around the opposite corner in both views', () => {
  for (const project of [top, angled]) {
    const frame = placementFrame(box, project)
    frame.corners.forEach(([x, y], i) => {
      assert.equal(frame.hit(x, y, false), i)
      assert.equal(frame.hit(x + 6, y + 8, true), i)
      const left = i === 0 || i === 3
      const [cx, cy] = project(0, 0)
      const [px, py] = project(left ? 0.5 : -0.5, i < 2 ? 0.26 : -0.26)
      const point = frame.drag(i, px - cx, py - cy)
      near(point.size, 30)
      near(point.x, left ? 0 : -0.5)
      near(point.z, i < 2 ? 0.16 : -0.1)
      const next = placementFrame({ origin: point, width: 0.5, height: 0.26, size: point.size }, project)
      const fixed = (i + 2) % 4
      next.corners[fixed].forEach((value, j) => near(value, frame.corners[fixed][j]))
    })
  }
})

test('resizing respects the sheet edges and never flips or exceeds full fit', () => {
  near(resizeBox(box, 2, -2).size, 10)
  near(resizeBox({ ...box, size: 90 }, 2, 3).size, 100)
  const edge = { ...box, origin: { x: 0.3, z: 0.3 } }
  near(resizeBox(edge, 2, 5).size, box.size * (area.left + area.width - 0.3))
  const blocked = { ...box, origin: { x: area.left, z: area.top } }
  for (const corner of [0, 1, 3]) near(resizeBox(blocked, corner, 2).size, box.size)
})

test('the middle moves text on the paper axes, snaps at centre and ignores outside taps', () => {
  const frame = placementFrame(box, angled)
  assert.equal(frame.hit(...angled(0, 0.16), true), 'move')
  assert.equal(frame.hit(...angled(-1, -0.55), true), null)
  const moved = frame.drag('move', 26, -7)
  near(moved.x, -0.4)
  near(moved.z, -0.2)
  const snapped = frame.drag('move', 2, 1)
  near(snapped.x, -0.5)
  near(snapped.z, -0.1)
})

test('Shift uses the dominant paper direction and keeps it until released', () => {
  for (const project of [top, angled]) {
    const frame = placementFrame(box, project)
    const [x, y] = project(0, 0)
    const delta = (u, v) => project(u, v).map((p, i) => p - [x, y][i])
    // In the angled view the first movement looks horizontal on screen.
    const vertical = frame.moveAxis(...delta(-0.1, 0.15))
    const horizontal = frame.moveAxis(...delta(-0.15, 0.1))
    assert.equal(vertical, 'z')
    assert.equal(horizontal, 'x')
    const end = delta(0.25, -0.1)
    const locked = frame.drag('move', ...end, vertical)
    near(locked.x, box.origin.x)
    near(locked.z, box.origin.z - 0.1)
    const across = frame.drag('move', ...end, horizontal)
    near(across.x, box.origin.x + 0.25)
    near(across.z, box.origin.z)
    assert.deepEqual(frame.drag('move', ...end), { x: across.x, z: locked.z })
    assert.deepEqual(frame.drag(2, ...end, horizontal), frame.drag(2, ...end))
  }
})

test('centre snapping only affects the moving axis during a locked drag', () => {
  const offset = { ...box, origin: { x: -0.49, z: -0.09 } }
  const frame = placementFrame(offset, top)
  near(frame.drag('move', -2, -1, 'x').x, -0.5)
  near(frame.drag('move', -2, -1, 'x').z, -0.09)
  near(frame.drag('move', 1, -2, 'z').x, -0.49)
  near(frame.drag('move', 1, -2, 'z').z, -0.1)
})

test('vertical bars, dashes and tiny marks retain usable handles and a draggable middle', () => {
  for (const [width, height] of [[0, 1], [1, 0], [0.01, 0.01]]) {
    const frame = placementFrame({ ...box, width, height }, top)
    const [x, y] = top(box.origin.x + width / 2, box.origin.z + height / 2)
    assert.equal(frame.hit(x, y, true), 'move')
    frame.corners.forEach(([u, v], i) => assert.equal(frame.hit(u, v, true), i))
    near(frame.drag(2, -50 * width, -50 * height).size, 30)
  }
})

test('automatic and manual line breaks stay stable across spacing changes', () => {
  const text = 'Draft Single Line'
  const automatic = layout(text, null, 100)
  assert.deepEqual(automatic.lines, ['Draft', 'Single', 'Line'])
  assert.deepEqual(layout('hallo george', null, 100).lines, ['hallo', 'george'])
  for (const gap of [0, defaultGap, 450]) {
    const compose = lines => layout(text, null, 100, null, null, { lines, gap })
    assert.deepEqual(compose(0).lines, automatic.lines)
    assert.deepEqual(compose(1).lines, [text])
    assert.deepEqual(compose(2).lines, ['Draft', 'Single Line'])
    assert.deepEqual(compose(10).lines, automatic.lines)
  }
})

test('single words need no controls unless automatic layout can break them', () => {
  assert.equal(layout('george', null, 100).maxLines, 1)
  const text = 'A'.repeat(40)
  const auto = layout(text, null, 100)
  assert.equal(auto.maxLines, 3)
  for (const lines of [1, 2, 3]) {
    const box = layout(text, null, 100, null, null, { lines })
    assert.equal(box.lines.length, lines)
    assert.equal(box.lines.join(''), text)
  }
})

test('line spacing moves glyphs equally in the guide and print, within the bed', () => {
  for (const form of [null, 'round', 'twistAll']) {
    let previous
    for (const gap of [0, defaultGap, 450]) {
      const options = { lines: 2, gap }
      const box = layout('A A', { x: 10, z: -10 }, 70, form, undefined, options)
      options.gap = 1000 // A prepared pass retains its own spacing.
      const [first, second] = box.solidGlyphs()
      const spacing = (second.z - first.z) / box.scale - gap
      if (previous !== undefined) near(previous, spacing)
      previous = spacing
      near(box.origin.z, area.top)
      near(box.origin.x + box.width, area.left + area.width)
      assert.ok(box.height <= area.height + 1e-8)
    }
  }
})
