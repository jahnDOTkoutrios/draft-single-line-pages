import test from 'node:test'
import assert from 'node:assert/strict'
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

test('vertical bars, dashes and tiny marks retain usable handles and a draggable middle', () => {
  for (const [width, height] of [[0, 1], [1, 0], [0.01, 0.01]]) {
    const frame = placementFrame({ ...box, width, height }, top)
    const [x, y] = top(box.origin.x + width / 2, box.origin.z + height / 2)
    assert.equal(frame.hit(x, y, true), 'move')
    frame.corners.forEach(([u, v], i) => assert.equal(frame.hit(u, v, true), i))
    near(frame.drag(2, -50 * width, -50 * height).size, 30)
  }
})
