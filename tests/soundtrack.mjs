import test from 'node:test'
import assert from 'node:assert/strict'
import { scheduleMotion, soundtrack } from '../animation/soundtrack.js'
import { videoFormat } from '../animation/export.js'

function clip(machine, write, speed = 1) {
  return {
    machine, write, base: 1, finish: write + 1 / speed, shot: { speed },
    points: [
      { time: 0, x: 0, z: 0, h: 0, ink: false },
      { time: 1, x: 1, z: 0, h: 0, ink: true },
    ],
  }
}
function events(clips, start, end) {
  const result = []
  scheduleMotion({
    motion(machine, point, dt, at) { result.push({ machine, point, dt, at }) },
    silence(at) { result.push({ at }) },
  }, clips, start, end)
  return result
}

test('sound follows tool speed and leaves delays, holds and gaps quiet', () => {
  const shots = [clip('plotter', 0.25, 2), clip('sewing', 2, 0.5)]
  const cues = events(shots, 0, 6)
  assert.deepEqual(cues.filter(c => !c.dt).map(c => [c.machine, c.at]), [
    ['plotter', 0.25], [undefined, 0.75], ['sewing', 2], [undefined, 4],
  ])
  assert.ok(cues.every(c => !c.dt || c.point.ink))
  assert.deepEqual(events(shots, 1, 1.8), [])
})

test('a shot export resets the sound clock and a trimmed take stops at its out point', () => {
  const clips = [clip('mirror', 0), clip('gel', 3.25)]
  const cues = events(clips, 3, 3.75)
  assert.equal(cues[0].at, 0.25)
  assert.equal(cues[0].machine, 'gel')
  assert.equal(cues.at(-2).point.x, 0.5)
  assert.deepEqual(cues.at(-1), { at: 0.75 })
  const resumed = events(clips, 3.75, 4.5)
  assert.equal(resumed[0].point.x, 0.5)
  assert.equal(resumed[0].at, 0)
  assert.equal(resumed.at(-1).at, 0.5)
})

test('cancelling before audio starts does not create any audio resources', async () => {
  const signal = AbortSignal.abort()
  await assert.rejects(soundtrack({ clips: [], offset: 0 }, 10, signal).next(), { name: 'AbortError' })
})

test('sound export requires matching codecs and never falls back to a silent video', async t => {
  const replace = (key, value) => {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key])
    Object.defineProperty(globalThis, key, { value, configurable: true })
  }
  for (const key of ['VideoFrame', 'AudioData', 'OfflineAudioContext']) replace(key, class {})
  replace('VideoEncoder', { isConfigSupported: async () => ({ supported: true }) })
  let codec = 'mp4a.40.2'
  replace('AudioEncoder', { isConfigSupported: async config => ({ supported: config.codec === codec }) })
  replace('MediaRecorder', { isTypeSupported: () => true })
  replace('HTMLCanvasElement', class { captureStream() {} })
  assert.equal(await videoFormat(1920, 1080, 30, true, true), 'MP4')
  codec = 'opus'
  assert.equal(await videoFormat(1920, 1080, 30, false, true), 'WebM')
  codec = null
  assert.equal(await videoFormat(1920, 1080, 30, false, true), null)
  assert.equal(await videoFormat(1920, 1080, 30, false, false), 'MP4')
})
