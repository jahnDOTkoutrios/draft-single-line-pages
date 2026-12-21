// Run with node --test tests/gel.mjs, using Node 22.7+ for browser module detection.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile, position } from '../animation/sequence.js'
import { convert, gelParkHeight, machines } from '../animation/machines.js'
import { deposits } from '../animation/gel.js'
import { gelMovement } from '../animation/gel-print.js'
import { gelProfiles } from '../animation/gel-profiles.js'
import { crest, outlet, solidFront, strandEnds, wetFoot } from '../animation/gel-flow.js'
import { strand } from '../animation/gel-strand.js'
import { Group, Vector3 } from '../animation/vendor.js'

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

// Supply the sampled dash directly for the profiles that use an SVG path.
function dash(shot) {
  const drawing = { scale: .001, glyphs: [{ key: '—', x: 0, z: 0 }] }
  const points = [{ x: 0, z: 0, h: 1, time: 0 }]
  const step = (p, h, dt, ink) => points.push({ ...p, h, ink, time: points.at(-1).time + dt })
  const trace = () => Array.from({ length: 141 }, (_, i) => ({ x: i * 5, y: 354 }))
  const bodies = gelMovement(drawing, step, points, shot, trace)
  return { shot, bodies, points, base: points.at(-1).time }
}

function deposited(clip, blender = false) {
  const model = new Group()
  const draw = deposits(model)
  draw({ timeline: { clips: [clip] }, index: 0, layerStart: 0, blender }, clip.points.at(-1), {})
  return model.children.filter(m => m.visible)
}

test('all gel profiles keep their pigment and use the polished Twist finish, including legacy projects', () => {
  const tools = machines.gel.tools
  for (const [i, gelForm] of Object.keys(gelProfiles).entries()) {
    const color = i % 2 ? '#ff7900' : '#005fff'
    const clip = dash({ gelForm, color, tool: tools[i % tools.length] })
    const parts = deposited(clip)
    assert.ok(parts.length, gelForm)
    for (const { material } of parts) {
      assert.equal(material.name, 'Polished silicone', gelForm)
      assert.equal(material.vertexColors, true)
      assert.equal('#' + material.color.getHexString(), color)
      assert.equal(material.roughness, .24)
      assert.equal(material.metalness, 0)
      assert.equal(material.sheen, .12)
      assert.ok(Math.abs(material.clearcoat - .8872) < 1e-6)
    }
  }
})

test('a legacy finish change leaves a round bead intact and a colour change retains the polished coat', () => {
  const change = { at: .45, tool: 'Soft rubber', color: '#129dd5' }
  const shot = { gelForm: 'round', tool: 'Satin silicone', color: change.color }
  const clip = dash({ ...shot, changes: [change] })
  const parts = deposited(clip)
  assert.equal(parts.length, 1)
  assert.ok(parts[0].roundDeposit)
  const mixed = dash({ ...shot, changes: [{ ...change, color: '#ff7900' }] })
  assert.deepEqual(deposited(mixed).map(m => m.material.color.getHex()), [0x129dd5, 0xff7900])
  for (const { geometry } of deposited(mixed, true)) {
    const finish = geometry.attributes.gelFinish
    for (const v of geometry.index.array) {
      assert.equal(finish.getX(v), Math.fround(.24))
      assert.equal(finish.getY(v), 0)
      assert.equal(finish.getZ(v), Math.fround(.8872))
    }
  }
})

test('new gel shots start on Round and switching machines preserves the chosen nozzle', () => {
  const shot = { machine: 'plotter', tool: 'Pencil', changes: [] }
  convert(shot, 'gel')
  assert.equal(shot.gelForm, 'round')
  shot.gelForm = 'twist'
  shot.gelTwist = -45
  convert(shot, 'drill')
  convert(shot, 'gel')
  assert.equal(shot.gelForm, 'twist')
  assert.equal(shot.gelTwist, -45)
})

test('zero angle matches the straight nozzle, and its depth control preserves the face', () => {
  const straight = print('D', { gelForm: 'extrude' }).bodies[0].shape
  for (const settings of [
    { gelForm: 'twist', gelTwist: 0 },
    { gelForm: 'revolve', gelArc: 0 },
    { gelForm: 'twistAll', gelTwistAll: 0 },
    { gelForm: 'revolveAll', gelArcAll: 0 },
  ]) {
    const shape = print('D', settings).bodies[0].shape
    assert.equal(shape.extent, straight.extent)
    assert.deepEqual(
      shape.strips[0].map((p) => [p.x, p.y, p.z]),
      straight.strips[0].map((p) => [p.x, p.y, p.z]),
    )
  }
  const thick = print('D', { gelForm: 'extrude', gelDepth: 180 }).bodies[0].shape
  assert.ok(thick.extent > straight.extent)
  assert.deepEqual(
    thick.strips[0].map((p) => p.x),
    straight.strips[0].map((p) => p.x),
  )
})

test('Twist all rotates the spacing between repeated letters and between lines about one centre', () => {
  const [a, b, c] = print('A A\nA A', { gelForm: 'twistAll', gelTwistAll: 60 }).bodies
  const base = body => {
    const p = body.shape.strips[0][0]
    return [body.glyph.x + body.scale * p.x, body.glyph.z + body.scale * p.z]
  }
  const [x, z] = base(a)
  for (const other of [b, c]) {
    const dx = other.glyph.x - a.glyph.x, dz = other.glyph.z - a.glyph.z
    const [u, v] = base(other)
    assert.ok(Math.abs(u - x - (dx - Math.sqrt(3) * dz) / 2) < 1e-6)
    assert.ok(Math.abs(v - z - (Math.sqrt(3) * dx + dz) / 2) < 1e-6)
  }
})

test('Revolve all sweeps repeated letters about the same axle, reversing the pivot with the arc', () => {
  for (const sign of [-1, 1]) {
    const [a, b] = print('AA', { gelForm: 'revolveAll', gelArcAll: sign * 120 }).bodies
    const p = a.shape.strips[0][0], q = b.shape.strips[0][0]
    const spacing = (b.glyph.x - a.glyph.x) / a.scale
    assert.ok(Math.abs(spacing + q.x - p.x - spacing / 2) < 0.001)
    assert.ok(Math.abs(q.y - p.y - sign * spacing * Math.sqrt(3) / 2) < 0.001)
    assert.equal(a.height, b.height)
  }
})

test('whole-text nozzles visit all letters per layer and keep the needle and print in the bath', () => {
  for (const gelForm of ['twistAll', 'revolveAll']) {
    assert.equal(print('', { gelForm }).bodies.length, 0)
    for (const sign of [-1, 1]) {
      const clip = print('D A\nB', {
        gelForm, gelTwistAll: sign * 75, gelArcAll: sign * 150,
        x: sign > 0 ? 100 : 0, y: sign > 0 ? 100 : 0,
      })
      const { bodies, points } = clip
      let last = 0
      for (let layer = 0; layer < bodies[0].layers.length; layer++) {
        for (const body of bodies) {
          const index = body.layers[layer]
          assert.ok(index > last)
          assert.ok(!points[index].ink)
          last = index
        }
      }
      assert.ok(points.every(p => p.h <= gelParkHeight && p.h >= 0))
      for (const { shape, scale, glyph, height, elevation, cuts } of bodies) {
        assert.equal(cuts.at(-1).end, shape.indices.length)
        const pos = shape.pos
        for (let i = 0; i < pos.length; i += 3) {
          const x = glyph.x + scale * pos[i], z = glyph.z + scale * pos[i + 2]
          const h = elevation + height * pos[i + 1]
          assert.ok(Math.abs(x) < 1.485 && Math.abs(z) < 1.05 && h > 0 && h < 0.96)
        }
      }
    }
  }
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

test('a partly printed solid B is closed on both faces, even after a reverse seek', () => {
  const { shape, cuts } = print('B', { gelForm: 'solid' }).bodies[0]
  const scan = solidFront(shape)
  // The face and its underside have separate normals at their shared edge.
  const ids = new Map()
  const vertices = Array.from({ length: shape.pos.length / 3 }, (_, i) => {
    const key = shape.pos.slice(3 * i, 3 * i + 3).join()
    if (!ids.has(key)) ids.set(key, ids.size)
    return ids.get(key)
  })
  for (const fraction of [.19, .48, .92, .48, 1]) {
    const end = cuts[Math.floor((cuts.length - 1) * fraction)].end
    const walls = scan(end)
    assert.equal(walls.size === 0, fraction === 1)
    const indices = shape.indices.slice(0, end)
    for (const { faces } of walls.values()) indices.push(...faces)
    const edges = new Set()
    for (let i = 0; i < indices.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const a = vertices[indices[i + k]], b = vertices[indices[i + (k + 1) % 3]]
        if (!edges.delete(b * ids.size + a)) edges.add(a * ids.size + b)
      }
    }
    assert.equal(edges.size, 0)
  }
})

test('both ends of a growing loop match the strand, facing away from the print', () => {
  const shape = strand('O', () => Array.from({ length: 81 }, (_, i) => {
    const t = Math.PI * i / 40
    return { x: 300 + 200 * Math.cos(t), y: 300 + 250 * Math.sin(t) }
  }))
  const strip = shape.strips[0], mid = Math.floor(strip.length / 2)
  const ends = strandEnds(shape, strip[mid].end)
  assert.equal(ends.length, 2)
  for (const [j, { transform }] of ends.entries()) {
    assert.ok(transform.determinant() > 0)
    const i = j ? 0 : mid
    const { x, y, z } = strip[i], neighbour = strip[i + (j ? 1 : -1)]
    const outward = new Vector3(x - neighbour.x, y - neighbour.y, z - neighbour.z)
    assert.ok(new Vector3(0, 1, 0).transformDirection(transform).dot(outward) > 0)
    const base = j ? 0 : shape.indices[strip[mid].end - 1]
    for (let k = 0; k < 32; k++) {
      const t = (j ? -1 : 1) * Math.PI * k / 16
      const rim = new Vector3(Math.cos(t), 0, Math.sin(t)).applyMatrix4(transform)
      assert.ok(rim.distanceTo(new Vector3().fromArray(shape.pos, 3 * (base + k))) < 1e-6)
    }
  }
  assert.deepEqual(strandEnds(shape, strip.at(-1).end), [])
})

test('the fresh gel rim stays outward-facing around sharp turns and counters', () => {
  const origin = new Vector3(), u = new Vector3(), v = new Vector3()
  const normal = new Vector3(), temp = new Vector3()
  for (const settings of [
    { gelForm: 'extrude' },
    { gelForm: 'twist', gelTwist: 70 },
    { gelForm: 'revolve', gelArc: -150 },
    { gelForm: 'revolve', gelArc: 150 },
    { gelForm: 'twistAll', gelTwistAll: 75 },
    { gelForm: 'revolveAll', gelArcAll: -150 },
    { gelForm: 'revolveAll', gelArcAll: 150 },
  ]) {
    for (const { shape } of print('RAWk', settings).bodies) {
      const rim = crest(shape)
      for (let i = 0; i < rim.indices.length; i += 3) {
        const a = 3 * rim.indices[i], b = 3 * rim.indices[i + 1], c = 3 * rim.indices[i + 2]
        origin.fromArray(rim.pos, a)
        u.fromArray(rim.pos, b).sub(origin)
        v.fromArray(rim.pos, c).sub(origin)
        normal.fromArray(rim.normal, a)
        normal.add(temp.fromArray(rim.normal, b)).add(temp.fromArray(rim.normal, c))
        assert.ok(u.cross(v).dot(normal) > 0)
      }
    }
  }
})

for (const settings of [
  { gelForm: 'extrude', gelDepth: 180 },
  { gelForm: 'twist', gelTwist: -75 },
  { gelForm: 'revolve', gelArc: 150 },
  { gelForm: 'revolve', gelArc: -150 },
  { gelForm: 'twistAll', gelTwistAll: -75 },
  { gelForm: 'revolveAll', gelArcAll: 150 },
  { gelForm: 'revolveAll', gelArcAll: -150 },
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
      const degrees = settings.gelTwist ?? settings.gelArc ?? settings.gelTwistAll ?? settings.gelArcAll ?? 0
      assert.ok(Math.abs(turn - (degrees * Math.PI) / 180) < 1e-8)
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
