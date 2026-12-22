import test from 'node:test'
import assert from 'node:assert/strict'
import { traceStill } from '../animation/pathtrace.js'

test('a failed 4K readback retires the device before retrying the same frozen gel shot', async () => {
  const calls = []
  const shot = { userData: { machine: 'gel' } }
  const camera = {}
  const result = await traceStill(shot, {}, camera, 4096, 2896, 20, new AbortController().signal,
    value => calls.push(value), false, compact => ({
      async frame(source, model, lens, w, h, samples) {
        assert.equal(source, shot)
        assert.equal(lens, camera)
        assert.deepEqual([w,h,samples], [4096,2896,20])
        calls.push(compact)
        if (!compact) throw new Error('The graphics device could not read the rendered image.')
        return 'pixels'
      },
      async dispose() { calls.push('disposed') },
    }))
  assert.equal(result,'pixels')
  assert.deepEqual(calls,[false,'disposed',0,true,'disposed'])
})

test('cancelled, persistent and unrelated failures never loop', async () => {
  for (const [cancel, message, expected] of [[true,'Context lost',1],[false,'Context lost',2],[false,'Invalid mesh',1]]) {
    const job = new AbortController()
    let count = 0
    await assert.rejects(traceStill({}, {}, {}, 4096, 2896, 20, job.signal, undefined, true, () => ({
      async frame() {
        if (cancel) job.abort()
        throw new Error(message)
      },
      async dispose() { count++ },
    })))
    assert.equal(count,expected)
  }
})

test('the preferred still renderer finishes without opening WebGL', async () => {
  const preferred = () => {}
  const calls = []
  const result = await traceStill({}, {}, {}, 4096, 2922, 16, undefined, undefined, false,
    (compact, render) => {
      assert.equal(render, preferred)
      return {
        frame: () => { calls.push('frame'); return 'png' },
        dispose: () => calls.push('dispose'),
      }
    }, async (width, height) => {
      assert.deepEqual([width, height], [4096, 2922])
      return preferred
    })
  assert.equal(result, 'png')
  assert.deepEqual(calls, ['frame', 'dispose'])
})

test('a failed WebGPU export releases its resources before retrying the frozen still in WebGL', async () => {
  const calls = []
  const signal = new AbortController().signal
  const args = [{}, {}, {}, 4096, 3116, 16, signal, (p, retry) => calls.push([p, retry]), true]
  const result = await traceStill(...args, (compact, render) => {
    const name = render ? 'webgpu' : 'webgl'
    assert.equal(compact, false)
    return {
      async frame(...frame) {
        calls.push(name)
        frame.forEach((value, i) => assert.equal(value, args[i]))
        if (render) throw new Error('Device lost')
        return 'png'
      },
      dispose() { calls.push('released ' + name) },
    }
  }, async () => () => {})
  assert.equal(result, 'png')
  assert.deepEqual(calls, ['webgpu', 'released webgpu', [0, 'webgl'], 'webgl', 'released webgl'])
})

test('cancelling WebGPU never starts a fallback export', async () => {
  const job = new AbortController()
  let disposed = false
  await assert.rejects(traceStill({}, {}, {}, 100, 100, 16, job.signal, undefined, false,
    (_, render) => {
      assert.ok(render)
      return {
        frame() { job.abort(); throw new Error('Interrupted') },
        dispose() { disposed = true },
      }
    }, async () => () => {}), { name: 'AbortError' })
  assert.ok(disposed)
})
