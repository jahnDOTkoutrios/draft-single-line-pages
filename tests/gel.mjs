// Run with node --test tests/gel.mjs, using Node 22.7+ for browser module detection.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile, position } from '../animation/sequence.js'
import { convert, gelParkHeight } from '../animation/machines.js'
import { crest, outlet, wetFoot } from '../animation/gel-flow.js'

function print(text, settings) {
  const shot = {
    text,
    machine: 'gel',
    tool: 'Satin silicone',
    color: '#129dd5',
    changes: [],
    x: 50,
    y: 50,
    size: 100,
    park: true,
    delay: 0,
    speed: 1,
    hold: 0,
    ...settings,
  }
  return compile({ bed: 'A4', shots: [shot] }).clips[0]
}

test('new gel shots start straight, and switching machines preserves the chosen nozzle', () => {
  const shot = { machine: 'plotter', tool: 'Pencil', changes: [] }
  convert(shot, 'gel')
  assert.equal(shot.gelForm, 'extrude')
  shot.gelForm = 'twist'
  shot.gelTwist = -45
  convert(shot, 'drill')
  convert(shot, 'gel')
  assert.equal(shot.gelForm, 'twist')
  assert.equal(shot.gelTwist, -45)
})

test('zero angle matches the straight nozzle, and its depth control preserves the face', () => {
  const straight = print('D').bodies[0].shape
  for (const settings of [
    { gelForm: 'twist', gelTwist: 0 },
    { gelForm: 'revolve', gelArc: 0 },
  ]) {
    const shape = print('D', settings).bodies[0].shape
    assert.equal(shape.extent, straight.extent)
    assert.deepEqual(
      shape.strips[0].map((p) => [p.x, p.y, p.z]),
      straight.strips[0].map((p) => [p.x, p.y, p.z]),
    )
  }
  const thick = print('D', { gelDepth: 180 }).bodies[0].shape
  assert.ok(thick.extent > straight.extent)
  assert.deepEqual(
    thick.strips[0].map((p) => p.x),
    straight.strips[0].map((p) => p.x),
  )
})

test('the nozzle clears the bead and releases it before lateral travel', () => {
  const clip = print('R', { gelForm: 'twist', gelTwist: 55 })
  const sample = t => outlet(clip, position(clip, t))
  const start = clip.points.findIndex(p => p.ink)
  const point = clip.points[start + 3]
  const flowing = sample(point.time)
  assert.ok(flowing.h > point.h && flowing.depth > flowing.radius)
  assert.ok(Math.hypot(flowing.x, flowing.z) < flowing.radius * 1.1)
  const lifted = clip.points.findIndex((p, i) => i > start && !p.ink)
  const takeoff = clip.points[lifted - 1].time
  const airborne = clip.points[lifted].time
  const release = sample(takeoff + Math.min(.055, airborne - takeoff) / 2)
  assert.ok(release.release > 0 && release.release < 1)
  assert.equal(sample((airborne + clip.points[lifted + 1].time) / 2).radius, undefined)
  assert.deepEqual(sample(clip.base), { h: gelParkHeight })
  assert.equal(outlet({ ...clip, points: clip.points.slice(0, start + 4) }, point).radius, undefined)
})

test('the wet bead is reproducible on reverse seeks and reuses its buffers', () => {
  const clip = print('O', { gelForm: 'extrude' })
  const foot = wetFoot()
  function draw(index) {
    const time = clip.bodies[0].cuts[index].time - .00001
    const tip = position(clip, time)
    foot.update(outlet(clip, tip), 'extrude')
    return foot.geometry.attributes.position.array
  }
  const initial = draw(12)
  const snapshot = initial.slice()
  assert.ok(initial.every(Number.isFinite))
  assert.ok(foot.geometry.attributes.normal.array.every(Number.isFinite))
  assert.notDeepEqual(draw(103), snapshot)
  assert.equal(draw(12), initial)
  assert.deepEqual(initial, snapshot)
  foot.geometry.dispose()
})

for (const settings of [
  { gelForm: 'extrude', gelDepth: 180 },
  { gelForm: 'twist', gelTwist: -75 },
  { gelForm: 'revolve', gelArc: 150 },
  { gelForm: 'revolve', gelArc: -150 },
])
  test(JSON.stringify(settings) + ' prints closed letters, including holes and accents', () => {
    const clip = print('Bé\nWg', settings)
    assert.equal(clip.bodies.length, 4)
    assert.equal(position(clip, clip.base).h, gelParkHeight)
    for (const { shape, cuts, elevation, height } of clip.bodies) {
      const { pos, normal, indices, strips } = shape
      const edge = crest(shape)
      assert.equal(edge.covered.length, cuts.length + 1)
      assert.equal(edge.covered[edge.foundation], 0)
      assert.ok(edge.covered.every((n, i) => n <= i && (!i || n >= edge.covered[i - 1])))
      assert.equal(edge.covered.at(-1), edge.limit)
      assert.equal(edge.indices.length, edge.limit * edge.stride)
      assert.ok(edge.pos.every(Number.isFinite) && edge.normal.every(Number.isFinite))
      assert.ok(edge.indices.every(i => i >= 0 && i < edge.pos.length / 3))
      assert.ok(pos.every(Number.isFinite) && normal.every(Number.isFinite))
      assert.ok(elevation - shape.extent * height > 0 && elevation + shape.extent * height < 0.96)
      assert.equal(cuts.at(-1).end, indices.length)
      assert.ok(cuts.every((c, i) => !i || (c.time > cuts[i - 1].time && c.end >= cuts[i - 1].end)))
      const turn = strips.at(-1)[0].roll - strips[0][0].roll
      assert.ok(Math.abs(turn - ((settings.gelTwist ?? settings.gelArc ?? 0) * Math.PI) / 180) < 1e-8)
      // Each edge of a closed mesh appears once in each direction.
      const open = new Set(),
        n = pos.length / 3
      for (let i = 0; i < indices.length; i += 3) {
        for (let j = 0; j < 3; j++) {
          const a = indices[i + j],
            b = indices[i + ((j + 1) % 3)]
          assert.ok(a < n && b < n && a !== b)
          if (!open.delete(b * n + a)) {
            assert.ok(!open.has(a * n + b))
            open.add(a * n + b)
          }
        }
      }
      assert.equal(open.size, 0)
    }
  })
