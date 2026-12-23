import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from '../animation/vendor.js'
import { machineEntrance, machineExit } from '../assets/assembly.js'

const target = { yaw: 20, tilt: 45, zoom: 100, viewport: { height: .8, center: .5 } }

function sequence(leaving = false) {
  const motion = leaving ? machineExit() : machineEntrance()
  const clock = { currentTime: 0, finished: Promise.resolve() }
  let duration
  motion.play({ animate(_, options) { duration = options.duration; return clock } })
  return {
    duration,
    draw: motion.draw,
    at(fraction, view = target) {
      clock.currentTime = fraction * duration
      return motion.view(view)
    },
  }
}

test('plotter rails seat first, then the carriage and finally the pen, without moving the paper', () => {
  const model = new Group()
  const track = new Group(), carriage = new Group(), pen = new Group(), paper = new Group()
  track.name = 'Track'
  track.position.x = -2
  model.add(track, carriage, pen, paper)
  const parts = { moving: [{ part: carriage, head: true }], pen }
  const entrance = sequence()
  function pose(t) {
    entrance.at(t)
    let heights
    entrance.draw('plotter', model, parts, () => {
      assert.equal(paper.position.length(), 0)
      heights = [track, carriage, pen].map(part => part.position.y)
    })
    assert.equal(track.position.x, -2)
    assert.equal(pen.position.y, 0)
    return heights.map(y => y > 0)
  }
  assert.deepEqual(pose(0), [true, true, true])
  assert.deepEqual(pose(.55), [false, true, true])
  assert.deepEqual(pose(.8), [false, false, true])
  assert.deepEqual(pose(1), [false, false, false])
})

test('disassembly retraces the parts and camera movement on a faster clock', () => {
  const model = new Group()
  const track = new Group(), carriage = new Group(), pen = new Group()
  track.name = 'Track'
  track.position.x = -2
  model.add(track, carriage, pen)
  const parts = { moving: [{ part: carriage, head: true }], pen }
  const enter = sequence(), leave = sequence(true)
  assert.ok(leave.duration < enter.duration)
  function sample(motion, t) {
    const view = motion.at(t, { ...target, mounted: 1 })
    let positions
    motion.draw('plotter', model, parts, () => {
      positions = model.children.map(node => node.position.toArray())
    })
    return { view, positions }
  }
  for (const t of [0, .125, .25, .5, .75, .875, 1]) {
    assert.deepEqual(sample(leave, t), sample(enter, 1 - t))
  }
})

test('the printer feed follows the temporary pose and resets even if rendering fails', () => {
  const model = new Group()
  const parts = { panel: new Group(), portal: new Group(), bridge: new Group(),
    shoe: new Group(), spool: new Group(), head: new Group() }
  const feed = []
  parts.connectFeed = () => feed.push(parts.head.position.y)
  const entrance = sequence()
  entrance.at(.4)
  parts.head.position.y = 2
  assert.throws(() => entrance.draw('printer', model, parts, () => {
    assert.ok(feed[0] > 2)
    throw Error('draw interrupted')
  }), /draw interrupted/)
  assert.equal(parts.head.position.y, 2)
  assert.equal(feed.at(-1), 2)
  parts.head.position.y = 3
  entrance.draw('printer', model, parts, () => {})
  assert.equal(feed.at(-1), 3)
})

test('a close-up starts wide and returns to the exact live camera, even mid-transition', () => {
  const entrance = sequence()
  for (const [follow, mounted] of [[1, 0], [0, 1], [.25, .75]]) {
    const camera = { ...target, follow, mounted, zoom: 152 }
    const wide = entrance.at(.5, camera)
    assert.ok(wide.zoom < 100)
    assert.equal(wide.follow + wide.mounted, 0)
    const end = entrance.at(1, camera)
    for (const key of Object.keys(camera)) assert.equal(end[key], camera[key])
  }
})
