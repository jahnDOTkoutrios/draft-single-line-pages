import test from 'node:test'
import assert from 'node:assert/strict'
import { surfaceChange } from '../assets/clear-surface.js'
import { clearVoice, machineSound, tankVoice } from '../assets/sound.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' does not match ' + b)
const durations = { plotter: 1.32, drill: 1.36, printer: 1.2, sewing: 1.08, mirror: .92, gel: 1.92 }

function surface(machine, parked = true, ink = true) {
  const home = { x: 0, z: 0, h: .1 }
  const point = { ...home, x: parked ? 0 : .5, ink, index: 0, time: 1 }
  const shot = { machine, index: 0, timeline: { clips: [{ points: [point] }] } }
  const timeline = { clips: [{ points: [home] }] }
  const change = surfaceChange({ shot, point }, timeline)
  return { change, sample: (dt, gelLevel = 1) => change.sample(dt, { timeline, gelLevel }, home) }
}

function audio() {
  const played = []
  const param = () => ({
    setValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {},
    linearRampToValueAtTime(value) { this.target = value },
  })
  const node = () => ({ frequency: param(), Q: {}, connect(next) { return next }, start() {} })
  const ctx = {
    currentTime: 1, state: 'running', sampleRate: 8,
    createOscillator: node, createBiquadFilter: node,
    createGain: () => ({ ...node(), gain: param() }),
    createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
    decodeAudioData: async data => data,
    createBufferSource: () => ({
      playbackRate: {},
      connect(next) { this.level = next.gain; return next },
      start(at, offset, length) {
        if (!this.loop) played.push({ offset, length, rate: this.playbackRate.value, gain: this.level.target, node: this })
      },
      stop(at) { this.stopped = at },
    }),
  }
  return { ctx, played, sync: clearVoice(ctx, {}) }
}

test('each material plays one unpadded take at its own start after retraction', () => {
  for (const [slot, machine] of Object.keys(durations).entries()) {
    const { played, sync } = audio()
    const { change, sample } = surface(machine, false)
    const retract = machine === 'gel' ? .45 : .28
    sample(retract / 2)
    sync(machine, change)
    assert.equal(played.length, 0)
    sample(retract / 2)
    sync(machine, change)
    sample(.1)
    sync(machine, change)
    assert.equal(played.length, 1)
    near(played[0].offset, slot * 1.5)
    const length = machine === 'gel' ? 1.46 : durations[machine]
    near(played[0].length, length)
    near(played[0].rate, length / durations[machine])
    near(played[0].gain, .22)
    assert.equal(sample(durations[machine]), undefined)
    sync(machine, change)
    assert.ok(played[0].node.stopped)
    change.dispose()
  }
})

test('late unlock and a long frame seek to the visible pose, interruption stops playback', () => {
  const { ctx, played, sync } = audio()
  const { change, sample } = surface('mirror')
  ctx.state = 'suspended'
  sample(0)
  sync('mirror', change)
  assert.equal(played.length, 0)
  ctx.state = 'running'
  sample(.23)
  sync('mirror', change)
  near(played[0].offset, 6.23)
  near(played[0].length, .69)
  ctx.currentTime += .5
  sample(.12)
  sync('mirror', change)
  assert.ok(played[0].node.stopped)
  near(played[1].offset, 6.35)
  near(played[1].length, .57)
  sync()
  assert.ok(played[1].node.stopped)
  change.dispose()
})

test('gel drains, pauses empty, then refills on the bath clock, with no liquid in a drained tank', () => {
  const { ctx, played } = audio()
  const tank = tankVoice(ctx, {})
  for (const drained of [true, false]) {
    const { change, sample } = surface('gel')
    const draw = fraction => tank(sample(fraction * durations.gel, drained ? 0 : 1).shot.gelLevel, drained, change)
    draw(.25)
    draw(.275)
    if (!drained) {
      assert.ok(played[0].node.stopped)
      near(played[0].offset, 1.5)
      near(played[0].rate, 1 / (durations.gel * .5))
    }
    draw(.25)
    assert.equal(played.length, drained ? 0 : 2)
    if (!drained) {
      near(played[1].offset, .5)
      near(played[1].rate, 1 / (durations.gel * .45))
    }
    tank()
    change.dispose()
  }
  assert.ok(played.every(cue => cue.node.stopped))
})

test('the live viewer loads Clear lazily, retries a failed prefetch and silences hidden frames', async t => {
  const { ctx, played } = audio()
  const window = new EventTarget(), document = new EventTarget()
  window.parent = window
  window.AudioContext = class { constructor() { return ctx } }
  document.querySelector = () => ({})
  let observe, requests = 0
  const globals = {
    window, document,
    IntersectionObserver: class { constructor(callback) { observe = callback } observe() {} },
    async fetch(url) {
      if (url.href.endsWith('/clear.mp3?v=1') && ++requests === 1) throw new Error('offline')
      return { arrayBuffer: async () => ({}) }
    },
  }
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key])
    Object.defineProperty(globalThis, key, { value, configurable: true })
  }
  const sound = machineSound()
  sound.motion('plotter', {}, false, 0)
  sound.clear('plotter', surface('plotter', true, false).change)
  assert.equal(requests, 0)
  sound.motion('plotter', {}, true, 0)
  await new Promise(setImmediate)
  sound.motion('plotter', {}, true, 0)
  assert.equal(requests, 1)
  const { change, sample } = surface('plotter')
  sound.clear('plotter', change)
  await new Promise(setImmediate)
  assert.equal(played.length, 0)
  sample(.2)
  sound.clear('plotter', change)
  near(played[0].offset, .2)
  observe([{ isIntersecting: false }])
  assert.ok(played[0].node.stopped)
  sample(.1)
  sound.clear('plotter', change)
  assert.equal(played.length, 1)
  observe([{ isIntersecting: true }])
  sound.clear('plotter', change)
  near(played[1].offset, .3)
  document.hidden = true
  document.dispatchEvent(new Event('visibilitychange'))
  assert.ok(played[1].node.stopped)
  sound.clear('plotter', change)
  assert.equal(played.length, 2)
  assert.equal(requests, 2)
  sound.clear()
  change.dispose()
})
