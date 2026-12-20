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
