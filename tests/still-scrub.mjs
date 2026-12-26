import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lastDrawing } from '../assets/still.js'
import { work } from '../assets/work.js'
import { position } from '../animation/sequence.js'

const line = {
  scale: 0.0014,
  paths: () => [[{ x: -1, z: 0 }, { x: 1, z: 0 }]],
  solidGlyphs: () => Array.from('ABC', (key, i) => ({ key, x: -1.32 + i * 0.89, z: -0.3 })),
}

function snapshot(job) {
  const point = job.advance(0)
  const { timeline, machine, color, tool, speed } = job
  const index = timeline.clips.length - 1
  const seconds = timeline.clips[index].write + job.time
  return { point, shot: { timeline, index, machine, seconds, color, tool, speed, layerStart: 0 } }
}

test('blank sheets have no timeline, even after clearing a completed print', () => {
  const job = work('plotter', '#005fff')
  assert.equal(lastDrawing(snapshot(job)), null)
  job.start(line)
  job.advance(0, true)
  assert.ok(lastDrawing(snapshot(job)))
  job.clear()
  assert.equal(lastDrawing(snapshot(job)), null)
})

for (const machine of ['plotter', 'printer', 'sewing', 'drill', 'mirror', 'gel']) {
  test(machine + ' samples the last drawing without touching previous layers or playback', () => {
    const job = work(machine, '#005fff')
    if (machine === 'gel') job.gelForm = 'extrude'
    job.start(line)
    job.advance(0, true)
    job.change({ color: '#00896a' })
    job.start(line)
    const clip = job.timeline.clips.at(-1)
    job.time = clip.base * .4
    job.change({ color: '#f93732' })
    job.advance(0, true)
    job.speed = 2
    job.change({ color: '#171920' })
    const frozen = snapshot(job)
    const sample = lastDrawing(frozen)
    for (const at of [0, .7, .3, .1, .95]) {
      const { shot, point } = sample(at)
      assert.equal(shot.index, 1)
      assert.equal(shot.timeline, job.timeline)
      assert.equal(shot.layerStart, 0)
      assert.equal(shot.speed, 2)
      assert.equal(shot.color, at < .4 ? '#00896a' : '#f93732')
      assert.equal(shot.seconds, clip.write + clip.base * at)
      assert.deepEqual(point, position(job.timeline.clips[1], shot.seconds))
    }
    assert.equal(sample(1), frozen)
    assert.deepEqual(snapshot(job), frozen)
  })
}

test('paused and interrupted passes stop at their actual playhead', () => {
  const job = work('plotter', '#005fff')
  job.start(line)
  job.time = job.timeline.clips[0].base * .45
  job.paused = true
  for (const interrupt of [false, true]) {
    if (interrupt) job.stop()
    const original = snapshot(job)
    const sample = lastDrawing(original)
    assert.equal(sample(.5).point.time, job.time / 2)
    assert.equal(sample(1), original)
    assert.equal(job.running, !interrupt)
  }
})

test('changing the gel nozzle keeps one continuous drawing within the scrub range', () => {
  const job = work('gel', '#009ccc')
  job.gelForm = 'extrude'
  job.start(line)
  const b = job.timeline.clips[0].bodies[1]
  job.time = b.cuts[Math.floor(b.cuts.length * .48)].time
  job.gelForm = 'twist'
  job.reshape()
  job.advance(0, true)
  const original = snapshot(job)
  const sample = lastDrawing(original)
  const split = job.timeline.clips[1].write / original.shot.seconds
  assert.equal(sample(0).shot.index, 0)
  assert.equal(sample(split / 2).shot.printingForm, 'extrude')
  assert.equal(sample((1 + split) / 2).shot.printingForm, 'twist')
  assert.equal(sample(1), original)
})
