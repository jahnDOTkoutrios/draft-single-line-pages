import test from 'node:test'
import assert from 'node:assert/strict'
import { Float32BufferAttribute, Vector3 } from '../animation/vendor.js'
import { gelPigment, pigmentAttributes } from '../animation/gel-pigment.js'

const finish = tool => new Vector3(tool === 'matte' ? .9 : .5, 0, .1)
const point = (x, ink = true, z = 0) => ({ x, h: 0, z, ink })
function clip(path, changes) {
  const points = path.map((p, time) => ({ ...p, time }))
  const cuts = points.filter(p => p.ink).map(p => ({ time: p.time }))
  const shape = { strips: [cuts] }
  const shot = { color: '#0000ff', tool: 'satin', changes }
  return { base: points.length - 1, points, bodies: [{ bead: .4, cuts, shape }], shot }
}

test('pigment follows fresh gel across a lift, ignoring repeated colour settings', () => {
  const path = [point(0), point(2), point(3), point(20, false), point(20), point(21), point(22)]
  const job = clip(path, [
    { at: 1/6, color: '#ff0000', tool: 'matte' },
    { at: 2/6, color: '#ff0000', tool: 'matte' },
  ])
  // Two units for a full flush at this nozzle width.
  const blend = gelPigment(job, finish)
  assert.deepEqual(blend.at(6).color.toArray(), [1, 0, 0])
  assert.deepEqual(blend.at(1).color.toArray(), [0, 0, 1])
  for (const t of [2,3,4]) {
    assert.deepEqual(blend.at(t).color.toArray(), [.5, 0, .5])
    assert.equal(blend.at(t).finish.x, .7)
  }
  assert.deepEqual(blend.tip({index:4, time:4.5}).color.toArray(), [.75, 0, .25])
  assert.deepEqual(blend.at(5).color.toArray(), [1, 0, 0])
  assert.equal(gelPigment(clip(path, [{at:.5, color:'#0000ff', tool:'matte'}]), finish), null)
})

test('interrupted transitions resume from the mixture at the exact switch distance', () => {
  const job = clip([point(0), point(2), point(4), point(5)], [
    { at: .5, color:'#ff0000', tool:'matte' },
    { at: 2/3, color:'#00ff00', tool:'matte' },
  ])
  const blend = gelPigment(job, finish)
  assert.deepEqual(blend.at(2).color.toArray(), [.5, 0, .5])
  assert.deepEqual(blend.at(3).color.toArray(), [.25, .5, .25])
  assert.equal(blend.at(3).finish.x, .9)
})

test('closing a round loop feathers the incoming end back to the untouched start', () => {
  const job = clip([point(0), point(2), point(4), point(4,true,2), point(0,true,2), point(0,true,.6), point(0)],
    [{at:1/6, color:'#ff0000', tool:'matte'}])
  const blend = gelPigment(job, finish)
  assert.deepEqual(blend.at(0).color.toArray(), [0,0,1])
  assert.deepEqual(blend.at(6), blend.at(0))
  assert.equal(blend.at(4).color.r, 1)
  assert.ok(blend.at(5).color.r > 0 && blend.at(5).color.r < 1)
})

test('shared vertices keep first pigment and finish without changing cached absorption', () => {
  const job = clip([point(0),point(1),point(2),point(3)], [{at:1/3,color:'#ff0000',tool:'matte'}])
  const body = job.bodies[0]
  body.shape.indices = [0,1,2, 1,3,2, 2,3,4]
  body.cuts.forEach((cut,i) => cut.end = i*3)
  const tint = new Float32BufferAttribute(new Float32Array(20).fill(.5),4)
  const blend = gelPigment(job, finish)
  const {color, finish: surface} = pigmentAttributes(tint, body, blend)
  assert.equal(color.getZ(2), .5)
  assert.equal(color.getX(3), .25)
  assert.equal(color.getX(4), .5)
  assert.equal(surface.getX(2), .5)
  assert.equal(surface.getX(3), Math.fround(.7))
  assert.equal(surface.getX(4), Math.fround(.9))
  assert.ok(tint.array.every(v => v === .5))
})
