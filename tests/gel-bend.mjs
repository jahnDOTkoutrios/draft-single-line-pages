import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile, position } from '../animation/sequence.js'
import { work } from '../assets/work.js'
import { font } from '../animation/draft.js'

// Provide the two straight Draft paths used here in place of the browser's
// SVG length sampler. Layout, motion, geometry and time samples are real.
globalThis.document = {
  createElementNS() {
    let a, b
    return {
      setAttribute(_, d) {
        if (d === font.strokes['|'][0])
          [a, b] = [
            [315, 37],
            [315, 793],
          ]
        else if (d === font.strokes['—'][0])
          [a, b] = [
            [102, 407],
            [527, 407],
          ]
        else throw Error(d)
      },
      getTotalLength() {
        return Math.hypot(b[0] - a[0], b[1] - a[1])
      },
      getPointAtLength(distance) {
        const f = distance / this.getTotalLength()
        return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f }
      },
    }
  },
}
const shot = {
  text: '—',
  machine: 'gel',
  tool: 'Satin silicone',
  color: '#009ccc',
  changes: [],
  x: 50,
  y: 50,
  size: 40,
  gelForm: 'round',
  park: false,
  delay: 0,
  speed: 1,
  hold: 0,
}
const studio = (...items) => compile({ bed: 'A4', shots: items.map((item) => ({ ...shot, ...item })) }).clips
const middle = (body) => body.shape.strips[0][Math.floor(body.shape.strips[0].length / 2)]
const level = (body) => body.elevation + body.height * middle(body).y
const height = (body) => level(body) + body.bead

test('a later round stroke rises over a crossing and returns to its own level, with matching nozzle motion', () => {
  const [base, crossing, fresh] = studio({}, { text: '|', size: 70 }, { text: '|', size: 70, fresh: true })
  const [a] = base.bodies,
    [b] = crossing.bodies
  const strip = b.shape.strips[0]
  assert.ok(Math.abs(level(b) - b.bead - height(a)) < 0.002)
  // Within a hundredth of a millimetre at each end of the eased stroke.
  assert.ok(strip[0].y * b.height < 0.0001)
  assert.ok(strip.at(-1).y * b.height < 0.0001)
  assert.ok(strip.some((p) => p.y > 0 && p.y < middle(b).y))
  // Compare only the depositing stroke. Each starts from a different park position.
  const duration = (body) => body.cuts.at(-1).time - body.inkStart
  assert.ok(duration(b) > duration(fresh.bodies[0]))
  assert.ok(fresh.bodies[0].shape.strips[0].every((p) => p.y === 0))
  for (const [i, p] of strip.entries()) {
    const tip = position(crossing, crossing.write + b.cuts[i].time)
    assert.ok(Math.abs(tip.h - (b.elevation + p.y * b.height)) < 1e-8)
  }
  assert.deepEqual(studio({})[0].points, base.points)
})

test('retraces build on the last bead, other locations and fresh baths stay untouched', () => {
  const [a, b, away, c, fresh] = studio({}, {}, { x: 0 }, {}, { fresh: true }).map((c) => c.bodies[0])
  for (const [first, next] of [
    [a, b],
    [b, c],
  ]) {
    assert.ok(Math.abs(level(next) - next.bead - height(first)) < 0.002)
    assert.ok(next.shape.strips[0].every((p) => p.y > 0))
  }
  assert.equal(away.shape, a.shape)
  assert.equal(fresh.shape, a.shape)
})

const box = (key, x = 0, scale = 0.001) => ({
  scale,
  solidGlyphs: () => [{ key, x: x - 315 * scale, z: -410 * scale }],
})

test('even a slow frame at maximum speed shows Round and Strand crossing a short gap', () => {
  for (const form of ['round', 'strand']) {
    const job = work('gel', '#009ccc')
    job.gelForm = form
    job.speed = 4
    job.start({
      scale: 0.001,
      solidGlyphs: () => [-0.32, 0.32].flatMap(x => box('—', x).solidGlyphs()),
    })
    const { points, bodies } = job.timeline.clips[0]
    const start = points[bodies[1].start]
    const end = points.find(p => p.time > start.time && p.x !== start.x)
    job.time = start.time
    const first = job.advance(0.12)
    const second = job.advance(0.12)
    assert.ok(!first.ink && !second.ink)
    assert.ok(start.x < first.x && first.x < second.x && second.x < end.x, form)
    job.advance(0, true)
    assert.equal(job.running, false)
  }
})

test('an interrupted pass supports only what was already printed and Clear removes it', () => {
  const job = work('gel', '#009ccc')
  job.start(box('—'))
  const first = job.timeline.clips[0]
  job.time = first.bodies[0].cuts[20].time
  job.stop()
  job.start(box('|', 0.16))
  const empty = job.timeline.clips.at(-1).bodies[0]
  assert.equal(middle(empty).y, 0)
  job.advance(0, true)
  job.start(box('|', -0.16))
  assert.ok(middle(job.timeline.clips.at(-1).bodies[0]).y > 0)
  job.clear()
  job.start(box('|', -0.16))
  assert.equal(middle(job.timeline.clips[0].bodies[0]).y, 0)
})

test('a full bath keeps earlier work, allows a pass elsewhere and reports the skipped shot in Studio', () => {
  const job = work('gel', '#009ccc')
  job.start(box('—', 0, 0.0033))
  job.advance(0, true)
  const before = job.timeline
  assert.equal(job.start(box('—', 0, 0.0033)), false)
  assert.equal(job.timeline, before)
  assert.equal(job.timeline.clips.length, 1)
  assert.equal(job.running, false)
  job.start(box('|', 1.1))
  assert.equal(job.timeline.clips.length, 2)
  assert.equal(middle(job.timeline.clips[1].bodies[0]).y, 0)
  const [, blocked, fresh] = studio({ size: 100 }, { size: 100 }, { size: 100, fresh: true })
  assert.equal(blocked.bathFull, true)
  assert.equal(blocked.bodies.length, 0)
  assert.equal(fresh.bathFull, false)
  assert.equal(fresh.bodies.length, 1)
})

test('Round clears the crown of a previous solid extrusion and leaves open space alone', () => {
  const [base, stroke] = studio({ text: 'O', gelForm: 'extrude', size: 80 }, { text: '|', size: 100 })
  const [b] = stroke.bodies
  const strip = b.shape.strips[0]
  const crest = Math.max(...strip.map((p) => p.y))
  const lower = base.bodies[0]
  const crown = lower.elevation + lower.height * lower.shape.extent
  assert.ok(Math.abs(b.elevation + crest * b.height - b.bead - crown) < 0.005)
  // The eased shoulders extend slightly into the middle of the opening.
  assert.ok(middle(b).y < 0.1 * crest)
  const lateral = stroke.points.find((p) => p.x !== stroke.points[0].x)
  assert.ok(!lateral.ink && lateral.h > crown)
})

test('changing width preserves a bend in progress and can still adjust an unrelated stroke live', () => {
  const job = work('gel', '#009ccc')
  job.start(box('—'))
  job.advance(0, true)
  job.start(box('|'))
  const bent = job.timeline.clips.at(-1)
  job.time = bent.bodies[0].cuts[50].time
  const tip = job.advance(0)
  job.gelThickness = 120
  assert.equal(job.reshape(), 'next print')
  assert.equal(job.timeline.clips.at(-1), bent)
  assert.deepEqual(job.advance(0), tip)
  job.advance(0, true)
  job.start(box('|', 1))
  const clear = job.timeline.clips.at(-1)
  job.time = clear.bodies[0].cuts[12].time
  job.gelThickness = 140
  assert.equal(job.reshape(), undefined)
  assert.equal(job.timeline.clips.at(-1).bodies[0].radii.at(-1), 78.4)
})
