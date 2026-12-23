import test from 'node:test'
import assert from 'node:assert/strict'
import { machineEntrance, machineExit } from '../assets/assembly.js'
import { assemblyVoice } from '../assets/sound.js'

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
