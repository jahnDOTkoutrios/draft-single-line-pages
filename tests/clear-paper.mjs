import test from 'node:test'
import assert from 'node:assert/strict'
import { surfaceChange } from '../assets/clear-surface.js'
import { paperFeed } from '../assets/clear-paper.js'
import { work } from '../assets/work.js'
import { paperRenderer } from '../animation/sequence.js'
import * as T from '../animation/vendor.js'

const line = { scale: .001, paths: () => [[{ x: -1, z: 0 }, { x: 1, z: 0 }]] }

function snapshot(job, point) {
  const timeline = job.timeline, index = timeline.clips.length - 1
  return { shot: { timeline, index, machine: job.machine, layerStart: 0, seconds: point.time }, point }
}

function clear(job, point) {
  const frozen = snapshot(job, point)
  job.clear()
  const change = surfaceChange(frozen, job.timeline)
  const sample = dt => change.sample(dt, { timeline: job.timeline, gelLevel: 1 }, job.advance(0))
  return { change, sample }
}

test('a sheet takes all previous passes with it, even during the approach to a new line', () => {
  const job = work('plotter', '#005fff')
  job.start(line)
  job.advance(0, true)
  job.start(line)
  const { change, sample } = clear(job, job.advance(.02))
  assert.equal(job.running, false)
  assert.equal(job.drawing, null)
  assert.equal(job.timeline.clips.length, 1)
  const moving = sample(.34)
  assert.equal(moving.shot.timeline.clips.length, 2)
  assert.equal(moving.point.ink, false)
  assert.equal(sample(1.6), undefined)
  change.dispose()
})

test('empty surfaces and approaches before the first mark skip the exchange', () => {
  const job = work('plotter', '#005fff')
  assert.equal(clear(job, job.advance(0)).change, null)
  job.start(line)
  assert.equal(clear(job, job.advance(.005)).change, null)
})

test('an interrupted clear cannot retain ink in a new pass or in a blank export', () => {
  for (const print of [true, false]) {
    const job = work('plotter', '#005fff')
    const ctx = new Proxy({}, { get: () => () => {} })
    const canvas = { getContext: () => ctx }
    const paint = paperRenderer(canvas, 1400)
    job.start(line)
    const point = job.advance(0,true)
    paint(job.timeline,0,point)
    const { change, sample } = clear(job, point)
    assert.ok(sample(.4))
    if (print) {
      job.start(line)
      assert.equal(sample(.03), undefined)
    }
    change.dispose()
    const version = canvas.version
    const next = job.advance(0, print)
    assert.equal(paint(job.timeline,0,next), true)
    assert.equal(canvas.version, version + 1)
    assert.equal(canvas.dirty, null)
    assert.equal(job.timeline.clips[0].dabs.length > 0, print)
    assert.equal(paint(job.timeline,0,next), false)
  }
})

test('the page curls with its own ink texture and settles flat with a fresh sheet', () => {
  const marked = new T.CanvasTexture({}), blank = new T.CanvasTexture({})
  const feed = paperFeed({ width: 2.97, depth: 2.1 }, marked, blank)
  const model = new T.Group()
  const stop = new T.Group()
  stop.name = 'Paper_stop'
  stop.position.x = 1.4
  model.add(stop)
  function frame(t) {
    const meshes = []
    let lift = 0
    feed.draw({ model, t, ramp:(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),
      attach: mesh=>meshes.push(mesh), hide() {}, shade() {}, move(node,x,y) { lift = y } })
    return { meshes, lift }
  }
  const { meshes, lift } = frame(.46)
  assert.ok(lift > .04)
  assert.deepEqual(meshes.map(m=>m.material.map), [marked,blank])
  const positions = meshes[0].geometry.attributes.position
  const y = Array.from({ length:positions.count }, (_,i)=>positions.getY(i))
  assert.ok(Math.max(...y) - Math.min(...y) > .1)
  const done = frame(1)
  assert.equal(done.lift, 0)
  assert.equal(done.meshes.length, 1)
  const sheet = done.meshes[0]
  assert.equal(sheet.material.map, blank)
  const pos = sheet.geometry.attributes.position
  assert.ok(Math.abs(pos.getZ(0)+1.05) < .0001)
  assert.ok(Math.abs(pos.getZ(pos.count-1)-1.05) < .0001)
  feed.dispose()
})

test('all six machines freeze deposition while the tool retracts, then return to the blank job', () => {
  for (const machine of ['plotter','drill','printer','sewing','mirror','gel']) {
    const job = work(machine, '#005fff')
    const point = { x: -.5, z: .1, h: 0, time: .5, index: 1, ink: true }
    job.timeline.clips[0].points.push(point)
    const { sample, change } = clear(job, point)
    const early = sample(.06)
    assert.equal(early.point.x,point.x)
    assert.ok(early.point.h > 0)
    assert.equal(early.point.ink,false)
    const mid = sample(machine === 'gel' ? 1.03 : .85)
    assert.equal(mid.point.x, job.advance(0).x)
    assert.equal(mid.shot.frozenPoint,point)
    assert.equal(mid.point.time,point.time)
    if (machine === 'gel') assert.ok(mid.shot.gelLevel < .5)
    if (machine === 'mirror') assert.ok(mid.shot.resetProgress > .4)
    assert.equal(sample(1.3),undefined)
    change.dispose()
  }
})
