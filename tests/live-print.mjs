import { test } from 'node:test'
import assert from 'node:assert/strict'
import { work } from '../assets/work.js'
import { penAt, position } from '../animation/sequence.js'
import { changeBead, gelMovement, gelShape } from '../animation/gel-print.js?v=9'

const letters = {
  scale: 0.0014,
  solidGlyphs: () => Array.from('ABC', (key, i) => ({ key, x: -1.32 + i * 0.89, z: -0.3 })),
}

test('new gel jobs start on Round and clearing keeps the selected nozzle and depth', () => {
  const job = work('gel', '#009ccc')
  assert.equal(job.gelForm, 'round')
  assert.equal(job.timeline.clips[0].shot.gelForm, 'round')
  job.gelForm = 'extrude'
  job.gelDepth = 145
  job.clear()
  const { shot } = job.timeline.clips[0]
  assert.equal(shot.gelForm, 'extrude')
  assert.equal(shot.gelDepth, 145)
})

test('preparing letters shares the live print cache without locking in size or nozzle', () => {
  const job = work('gel', '#009ccc')
  job.gelForm = 'extrude'
  const warm = gelShape('A', letters.scale, job)
  assert.equal(job.running, false)
  job.start(letters)
  assert.equal(job.timeline.clips[0].bodies[0].shape, warm)
  assert.notEqual(gelShape('A', 0.0007, job), warm)
  assert.notEqual(gelShape('A', letters.scale, { ...job, gelDepth: 160 }), warm)
  assert.notEqual(gelShape('A', letters.scale, { gelForm: 'twist' }), warm)
  assert.equal(gelShape('A', letters.scale, { ...job, color: '#ff8000' }), warm)
})

function printingB() {
  const job = work('gel', '#009ccc')
  job.gelForm = 'extrude'
  job.start(letters)
  const clip = job.timeline.clips[0]
  const [a, b] = clip.bodies
  job.time = b.cuts[Math.floor(b.cuts.length * 0.48)].time
  return { job, clip, a, b }
}

test('gel travels visibly without printing between letters, including every shared layer', () => {
  const box = {
    scale: 0.00035,
    solidGlyphs: () => Array.from('DraftSingleLine', (key, i) => ({
      key, x: -1 + (i % 5) * 0.28, z: -0.6 + Math.floor(i / 5) * 0.45,
    })),
  }
  for (const form of ['solid', 'extrude', 'twist', 'revolve', 'twistAll', 'revolveAll']) {
    const job = work('gel', '#009ccc')
    job.gelForm = form
    job.start(box)
    const { points, bodies } = job.timeline.clips[0]
    const frames = new Map()
    for (let frame = 0; frame < 3600 && job.running; frame++) {
      const tip = job.advance(1 / 30)
      if (!tip.ink) frames.set(tip.index, (frames.get(tip.index) ?? 0) + 1)
    }
    assert.equal(job.running, false, form)
    for (const body of bodies) {
      const visits = form.endsWith('All') ? body.layers : [body.start + 1]
      for (let i of visits) {
        if (i === 1) continue
        const from = points[i - 1]
        while (points[i].x === from.x && points[i].z === from.z) i++
        assert.ok(frames.get(i - 1) >= 4, `${form} skipped the trip to ${body.glyph.key} at point ${i}`)
      }
    }
  }
})

test('shared axes stay fixed after the first mark, while ink can still change mid-layer', () => {
  const job = work('gel', '#009ccc')
  job.gelForm = 'twistAll'
  job.start(letters)
  const clip = job.timeline.clips[0]
  job.time = clip.bodies[1].cuts[2].time
  job.gelTwistAll = -60
  assert.equal(job.reshape(() => letters), 'next print')
  assert.equal(job.timeline.clips[0], clip)
  job.change({ color: '#ff8000' })
  const live = job.timeline.clips[0]
  assert.equal(live.bodies, clip.bodies)
  assert.equal(penAt(live, clip.bodies[0].cuts[0].time).color, '#009ccc')
  assert.equal(penAt(live, clip.bodies[2].cuts[0].time).color, '#ff8000')
  job.advance(0, true)
  job.start(letters)
  assert.equal(job.timeline.clips.at(-1).shot.gelTwistAll, -60)
})

test('switching a new overprint to a common pivot during travel keeps the head and previous pass in place', () => {
  const job = work('gel', '#009ccc')
  job.gelForm = 'extrude'
  job.start(letters)
  job.advance(0, true)
  const previous = job.timeline.clips[0]
  job.start(letters)
  const head = job.advance(0.03)
  job.gelForm = 'revolveAll'
  job.reshape(() => letters)
  assert.equal(job.timeline.clips[0], previous)
  const next = job.timeline.clips[1]
  assert.equal(next.shot.gelForm, 'revolveAll')
  assert.equal(next.write, previous.base)
  const tip = job.advance(0)
  for (const axis of ['x', 'z', 'h']) assert.equal(tip[axis], head[axis])
})

test('a different nozzle waits for C and preserves the colour change partway through B', () => {
  const { job, clip, a, b } = printingB()
  job.paused = true
  const head = job.advance(0)
  job.gelForm = 'twist'
  assert.equal(job.reshape(), 'next letter')
  job.gelTwist = -60
  job.reshape()
  job.change({ color: '#ff8000' })
  assert.deepEqual(job.advance(0.5), head)
  assert.equal(job.timeline.clips.length, 1)
  job.paused = false
  job.advance(0, true)
  const [previous, next] = job.timeline.clips
  assert.equal(previous.bodies[0], a)
  assert.equal(previous.bodies[1], b)
  assert.equal(previous.bodies.length, 2)
  assert.equal(previous.base, clip.base)
  assert.equal(penAt(previous, a.cuts.at(-1).time).color, '#009ccc')
  assert.equal(penAt(previous, b.cuts.at(-1).time).color, '#ff8000')
  assert.equal(next.shot.color, '#ff8000')
  assert.equal(next.shot.gelForm, 'twist')
  assert.equal(next.shot.gelTwist, -60)
  assert.deepEqual(next.bodies.map(body => body.glyph.key), ['C'])
  assert.equal(next.write, previous.points.at(-1).time)
  for (const axis of ['x', 'z', 'h']) assert.equal(next.points[0][axis], previous.points.at(-1)[axis])
})

test('depth changes leave all started layers intact, even during the first segment', () => {
  const { job, clip, a, b } = printingB()
  const first = clip.points.findIndex((p, i) => i >= b.layers[1] && p.ink)
  job.time = (clip.points[first - 1].time + clip.points[first].time) / 2
  const head = job.advance(0)
  const old = b.shape.pos.slice()
  job.gelDepth = 180
  job.reshape()
  const revised = job.timeline.clips[0]
  const updated = revised.bodies[1]
  assert.deepEqual(head, job.advance(0))
  assert.equal(revised.bodies[0], a)
  assert.deepEqual(b.shape.pos, old)
  assert.notEqual(updated.shape, b.shape)
  assert.ok(updated.shape.extent > b.shape.extent)
  const perLayer = b.shape.strips.length / (b.shape.courses + 1)
  assert.deepEqual(updated.shape.strips.slice(0, 2 * perLayer), b.shape.strips.slice(0, 2 * perLayer))
  for (const [k, start] of b.layers.entries()) {
    const next = revised.points.slice(start).find(p => p.ink)
    const target = updated.elevation + updated.height * updated.shape.strips[k * perLayer][0].y
    assert.ok(Math.abs(next.h - target) < 1e-7)
    if (k > 0) assert.ok(Math.abs(revised.points[start].h - target - 0.02) < 1e-7)
  }
  job.advance(0, true)
  assert.equal(job.timeline.clips[1].shot.gelDepth, 180)
})

test('changing the nozzle during travel starts it on the next untouched letter', () => {
  const { job, clip, a, b } = printingB()
  job.time = (a.cuts.at(-1).time + b.inkStart) / 2
  const head = position(clip, job.time)
  job.gelForm = 'revolve'
  job.reshape()
  const [previous, next] = job.timeline.clips
  assert.equal(previous.bodies.length, 1)
  assert.equal(previous.bodies[0], a)
  assert.deepEqual(next.bodies.map(body => body.glyph.key), ['B', 'C'])
  const tip = job.advance(0)
  for (const axis of ['x', 'z', 'h']) assert.equal(tip[axis], head[axis])
})

test('a queued nozzle change starts the new route at the last printed point', () => {
  const { job, clip, b } = printingB()
  job.gelForm = 'solid'
  assert.equal(job.reshape(), 'next letter')
  const end = b.cuts.at(-1).time
  job.time = end - 0.001
  job.speed = 4
  const tip = job.advance(0.12)
  const last = position(clip, end)
  assert.equal(job.timeline.clips.at(-1).shot.gelForm, 'solid')
  for (const axis of ['x', 'z', 'h']) assert.equal(tip[axis], last[axis])
})

test('the last letter, an interrupted pass and a finished print survive later dial changes', () => {
  const { job, clip } = printingB()
  job.time = clip.bodies.at(-1).cuts[50].time
  job.gelForm = 'solid'
  assert.equal(job.reshape(), 'next print')
  job.stop()
  const stopped = job.timeline.clips[0]
  job.gelForm = 'twist'
  job.reshape()
  assert.equal(job.timeline.clips[0], stopped)
  job.start(letters)
  job.advance(0, true)
  const done = job.timeline
  job.gelTwist = 70
  job.reshape()
  assert.equal(job.timeline, done)
  assert.equal(done.clips[0], stopped)
  assert.equal(done.clips[1].shot.gelTwist, 35)
  job.start(letters)
  assert.equal(job.timeline.clips[2].shot.gelTwist, 70)
})

test('the CNC keeps its depth history through cutter changes and after completion', () => {
  const job = work('drill', '#000000')
  const box = { scale: 1, paths: () => [-1, 0, 1].map(x => [{ x, z: 0 }, { x, z: 0.5 }]) }
  job.start(box)
  const clip = job.timeline.clips[0]
  job.time = clip.points.find(p => p.x === 0 && p.ink).time + 0.15
  job.setDepth(2.4)
  job.change({ tool: 'Ball nose' })
  const live = job.timeline.clips[0]
  assert.equal(live.points.find(p => p.x === -1 && p.ink).h, -0.016)
  assert.equal(live.points.find(p => p.x === 1 && p.ink).h, -0.024)
  job.advance(0, true)
  job.setDepth(0.3)
  assert.equal(job.timeline.clips[0], live)
  assert.equal(live.shot.cutDepth, 2.4)
  job.start(box)
  assert.equal(job.timeline.clips[1].shot.cutDepth, 0.3)
})

test('a wider second stroke cannot take geometry away from an earlier crossing', () => {
  const scale = 0.0015
  const lines = [
    Array.from({ length: 141 }, (_, i) => ({ x: 100, y: 5 * i })),
    Array.from({ length: 81 }, (_, i) => ({ x: 5 * i, y: 350 })),
  ]
  const paths = new Map()
  function trace(path) {
    if (!paths.has(path)) paths.set(path, lines[paths.size])
    return paths.get(path)
  }
  const points = [{ x: 0, z: 0, h: 1, time: 0 }]
  const step = (p, h, dt) => points.push({ ...p, h, time: points.at(-1).time + dt })
  const drawing = { scale, glyphs: [{ key: 'B', x: 0, z: 0 }] }
  const [body] = gelMovement(drawing, step, points, { gelForm: 'round', gelThickness: 60 }, trace)
  const cut = body.cuts[100]
  const wide = changeBead(body, cut.time, 140, trace)
  const before = body.shape.indices.slice(0, cut.end)
  assert.deepEqual(wide.shape.indices.slice(0, wide.cuts[100].end), before)
  for (const index of new Set(before))
    for (let k = 0; k < 3; k++) assert.equal(wide.shape.pos[index * 3 + k], body.shape.pos[index * 3 + k])
  assert.equal(wide.radii[100], body.bead / scale)
  assert.equal(wide.radii.at(-1), 78.4)
  const thin = changeBead(wide, body.cuts[160].time, 80, trace)
  assert.equal(thin.radii[150], wide.radii[150])
  assert.equal(thin.radii.at(-1), 44.8)
})
