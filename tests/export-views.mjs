import test from 'node:test'
import assert from 'node:assert/strict'
import { cameraPose, nextView } from '../assets/view.js'
import { cameras } from '../animation/rig.js'

test('the machine and its export preview cycle through the same four views in both directions', () => {
  const cycle = ['angled', 'top', 'follow', 'attached', 'angled']
  for (let i = 1; i < cycle.length; i++) {
    assert.equal(nextView(cycle[i - 1]), cycle[i])
    assert.equal(nextView(cycle[i], -1), cycle[i - 1])
  }
})

test('camera stops keep zoom and use the correct overhead and tool angles', () => {
  for (const [view, name] of [['top', 'Overhead'], ['follow', 'Follow pen'], ['attached', 'Pen mount']]) {
    const [yaw, tilt] = cameras[name]
    const pose = cameraPose(view, false, false, 135)
    assert.deepEqual([pose.yaw, pose.tilt, pose.zoom], [yaw, tilt, 135])
    assert.equal(pose.camera, name)
    assert.deepEqual(cameraPose(view, true, true, 135), pose)
  }
})

test('3D framing respects the portrait layout and the taller gel machine', () => {
  assert.deepEqual(cameraPose('angled', false, false, 100), {yaw:20, tilt:45, zoom:100})
  assert.deepEqual(cameraPose('angled', true, false, 100), {yaw:15, tilt:52, zoom:100})
  for (const portrait of [true, false])
    assert.deepEqual(cameraPose('angled', portrait, true, 95), {yaw:13, tilt:55, zoom:95})
})
