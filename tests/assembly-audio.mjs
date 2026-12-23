import test from 'node:test'
import assert from 'node:assert/strict'
import { machineEntrance, machineExit } from '../assets/assembly.js'
import { assemblyVoice, firstMachineAudio, tankVoice } from '../assets/sound.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' does not match ' + b)

function fixture() {
  const played = []
  const ctx = {
    state: 'running', currentTime: 2,
    createBufferSource: () => ({
      playbackRate: {}, connect(level) { return level },
      start(at, offset, length) { played.push({ at, offset, length, rate: this.playbackRate.value, node: this }) },
      stop(at) { this.stopped = at },
    }),
    createGain: () => ({ connect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} } }),
  }
  const clock = { currentTime: 0, playbackRate: 1 }
  const stage = { animate(_, options) { clock.duration = options.duration; return clock } }
  return { played, ctx, clock, stage, sync: assemblyVoice(ctx, {}) }
}

test('each machine plays its own arrival and release only once per transition', () => {
  for (const [index, machine] of ['plotter', 'drill', 'printer', 'sewing', 'mirror', 'gel'].entries()) {
    const { played, stage, sync, clock } = fixture()
    const entry = machineEntrance(), exit = machineExit()
    sync(machine, entry)
    assert.equal(played.length, 0)
    entry.play(stage)
    sync(machine, entry)
    clock.currentTime = 800
    sync(machine, entry)
    clock.currentTime = 0
    exit.play(stage)
    sync(machine, exit)
    sync(machine, exit)
    assert.equal(played.length, 2)
    near(played[0].offset, index * 3.4)
    near(played[1].offset, index * 3.4 + 2)
    near(played[0].length, 1.869)
    near(played[1].length, 1.345)
    near(played[0].length / played[0].rate, 1.870)
    near(played[1].rate, 1)
    sync()
    assert.ok(played.every(p => p.node.stopped))
  }
})

test('late audio unlock, terminal reversal and another return follow the current visual pose', () => {
  const { played, stage, sync, ctx, clock } = fixture()
  const motion = machineEntrance()
  motion.play(stage)
  ctx.state = 'suspended'
  sync('plotter', motion)
  assert.equal(played.length, 0)
  ctx.state = 'running'
  clock.currentTime = clock.duration * .4
  sync('plotter', motion)
  near(played[0].offset, 1.869 * .4)
  motion.setVisible(false)
  sync('plotter', motion)
  near(played[1].offset, 2 + 1.345 * .6)
  near(played[1].length / played[1].rate, .4 * .8)
  assert.ok(played[0].node.stopped)
  clock.currentTime = clock.duration * .2
  motion.setVisible(true)
  sync('plotter', motion)
  near(played[2].offset, 1.869 * .2)
  assert.ok(played[1].node.stopped)
  clock.currentTime = clock.duration
  sync('plotter', motion)
  assert.ok(played[2].node.stopped)
  assert.equal(played.length, 3)
})

test('the quicker terminal exit ends exactly with the 800 ms animation', () => {
  const { played, stage, sync } = fixture()
  const exit = machineExit(true)
  exit.play(stage)
  sync('plotter', exit)
  near(played[0].length / played[0].rate, .8)
})

test('a blocked iframe passes sound timing to its host only until its own audio starts', () => {
  const ctx = new EventTarget(), events = []
  ctx.state = 'suspended'
  const relay = firstMachineAudio(ctx, { postMessage: data => events.push(data) })
  const motion = machineEntrance(), { stage, clock } = fixture()
  motion.play(stage)
  clock.currentTime = clock.duration / 2
  relay.motion('plotter', {}, false, .01)
  relay.assembly('plotter', motion)
  assert.deepEqual(events[0].time, motion.audioTime())
  relay.assembly()
  relay.motion('plotter', { x: 1, z: 2, ink: true, index: 5, text: 'private' }, true, .01)
  assert.deepEqual(events[2].point, { x: 1, z: 2, ink: true, index: 5 })
  relay.motion('plotter', {}, false, .01)
  ctx.state = 'running'
  ctx.dispatchEvent(new Event('statechange'))
  relay.assembly('plotter', motion)
  relay.stop()
  assert.deepEqual(events.map(e => e.command), ['assembly', 'stop', 'motion', 'stop', 'release'])
  events.length = 0
  firstMachineAudio(ctx, { postMessage: data => events.push(data) }).assembly('plotter', motion)
  assert.deepEqual(events.map(e => e.command), ['release'])
})

test('tank foley follows the surface, stops when drained and reverses on a manual refill', () => {
  const { ctx, clock, stage, played } = fixture()
  const tank = tankVoice(ctx, {})
  const entry = machineEntrance()
  entry.play(stage)
  const pose = { yaw: 20, tilt: 40, zoom: 100, viewport: { height: 1, center: .5 } }
  const draw = fraction => {
    clock.currentTime = clock.duration * fraction
    entry.view(pose)
    tank(entry.gelLevel(), false, entry)
  }
  draw(.32)
  assert.equal(played.length, 0)
  draw(.7)
  draw(.71)
  assert.equal(played.length, 1)
  near(played[0].rate, 1 / (1.87 * .8 * .77 / 1.14))
  entry.setVisible(false)
  draw(.69)
  assert.ok(played[1].offset > 1 && played[0].node.stopped)
  draw(.15)
  assert.ok(played[1].node.stopped)
  tank(.75, true)
  tank(.5, true)
  tank(.5, false)
  tank(1, false)
  assert.equal(played.length, 4)
  near(played[2].offset, 1.25)
  near(played[3].offset, .5)
  near(played[3].rate, 1.25)
  assert.ok(played.every(p => p.node.stopped))
})
