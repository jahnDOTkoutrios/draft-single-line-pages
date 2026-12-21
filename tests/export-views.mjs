import test from 'node:test'
import assert from 'node:assert/strict'
import { dragView, shotTransition } from '../animation/keyframes.js'
import { cameraPose, interpolateView, nextView } from '../assets/view.js'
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

test('camera moves can be interrupted without cutting to a new angle or focus', () => {
  const view = id => cameraPose(id, false, false, 135)
  let pose = { ...view('angled'), follow: 0, mounted: 0 }
  for (const id of ['top', 'follow', 'attached', 'angled']) {
    const target = view(id)
    const mid = interpolateView(pose, target, 0.5)
    assert.equal(mid.tilt, (pose.tilt + target.tilt) / 2)
    assert.equal(mid.zoom, 135)
    assert.equal(mid.follow, (pose.follow + Number(id === 'follow')) / 2)
    assert.equal(mid.mounted, (pose.mounted + Number(id === 'attached')) / 2)
    assert.deepEqual(interpolateView(mid, view(nextView(id)), 0), mid)
    pose = interpolateView(pose, target, 1)
    assert.equal(pose.tilt, target.tilt)
    assert.equal(pose.yaw, target.yaw)
  }
})

test('drag pans overhead, orbits follow and limits movement on the mount', () => {
  const move = mode => dragView(cameraPose(mode, false, false, 100), 200, 100, 800, 400)
  assert.deepEqual(move('top'), { panX: -0.25, panY: 0.25 })
  assert.deepEqual(move('follow'), { yaw: -129, tilt: 90 })
  assert.deepEqual(move('attached'), { yaw: -24.5, tilt: 40 })
})

test('shot entry glides use the outgoing final key and finish before the first incoming key', () => {
  const previous = { shot: { camera: 'Studio', keys: [
    { at: 1, camera: 'Follow pen', yaw: 170, tilt: 50, zoom: 150, scene: true },
  ] } }
  const shot = { camera: 'Overhead', paper: true, yaw: -170, tilt: 90, zoom: 100,
    keys: [{ at: 0.25, camera: 'Studio', scene: true }] }
  const section = { start: 5, end: 7, shot }
  assert.equal(shotTransition(previous, section, 0), null)
  shot.transition = 1.2
  assert.equal(shotTransition(null, section, 0), null)
  assert.equal(shotTransition(previous, section, 0).follow, 1)
  const mid = shotTransition(previous, section, 0.125)
  assert.deepEqual([mid.yaw, mid.tilt, mid.zoom, mid.follow, mid.paper], [180, 70, 125, 0.5, 0.5])
  assert.equal(shotTransition(previous, section, 0.25), null)
  shot.transition = 0.3
  assert.equal(shotTransition(previous, section, 0.15), null)
})
