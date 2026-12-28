import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../animation/vendor.js'
import { filament } from '../animation/filament.js'
import { surfaceChange } from '../assets/clear-surface.js'
import { work } from '../assets/work.js'

const stroke = (x, z, dx, dz) => [{ x, z }, { x: x + dx, z: z + dz }]

function printer(t, passes, interrupt) {
  const model = new T.Group()
  const plate = new T.Group()
  plate.name = 'A4'
  const top = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ map: new T.CanvasTexture({}) }))
  top.name = 'A4_2'
  plate.add(top)
  model.add(plate)
  const job = work('printer', '#005fff')
  const extrude = filament({ model, detail: { full: false } })
  let point
  for (const [i, { tool, paths }] of passes.entries()) {
    job.tool = tool
    job.start({ scale: .001, paths: () => paths })
    point = job.advance(0, true)
    if (interrupt && i === passes.length - 1) {
      const clip = job.timeline.clips[i]
      const end = clip.points.findIndex(p => p.ink)
      const a = clip.points[end - 1], b = clip.points[end]
      point = { ...b, index: end - 1, time: (a.time+b.time)/2, x: (a.x+b.x)/2, z: (a.z+b.z)/2 }
    }
  }
  const shot = { machine: 'printer', timeline: job.timeline, index: passes.length - 1, layerStart: 0 }
  extrude(shot, point)
  const layers = model.getObjectByName('Filament').parent
  const originals = layers.children.filter(m => m.visible)
  const source = originals.map(m => m.geometry.attributes.position.array.slice())
  job.clear()
  const change = surfaceChange({ shot, point }, job.timeline, () => ({}))
  t.after(() => change.dispose())
  let previous = 0
  function frame(time) {
    const sample = change.sample((time - previous) * 1.2 + (previous === 0 && interrupt ? .28 : 0),
      { timeline: job.timeline }, job.advance(0))
    previous = time
    const result = []
    change.draw('printer', model, {}, () => {
      assert.equal(plate.visible, false)
      assert.equal(layers.visible, false)
      const meshes = model.children.filter(m => m.name === 'Filament')
      assert.equal(meshes.length, originals.length)
      for (const [i, mesh] of meshes.entries()) {
        const { drawRange, index, attributes } = mesh.geometry
        assert.deepEqual(drawRange, originals[i].geometry.drawRange)
        assert.equal(mesh.material, originals[i].material)
        mesh.updateMatrix()
        const points = []
        const visible = index.array.subarray(0, drawRange.count)
        for (const j of new Set(visible)) {
          const v = new T.Vector3().fromBufferAttribute(attributes.position, j).applyMatrix4(mesh.matrix)
          const n = new T.Vector3().fromBufferAttribute(attributes.normal, j)
          assert.ok(Math.abs(n.length() - 1) < .00001)
          assert.ok(v.y >= 0, 'clears the table')
          points.push(v)
        }
        result.push(points)
      }
    })
    assert.equal(plate.visible, true)
    assert.equal(layers.visible, true)
    assert.equal(model.children.length, 2)
    for (const [i, m] of originals.entries()) assert.deepEqual(m.geometry.attributes.position.array, source[i])
    return { meshes: result, tip: sample.point }
  }
  return frame
}

test('snap launches distinct pieces with different momentum, preserving bonded layers', t => {
  const paths = [stroke(-.3, -.2, 0, .5), stroke(.3, -.2, 0, .5)]
  const frame = printer(t, [{ tool: '1.2 mm', paths }, { tool: '1.2 mm', paths }])
  const [flat] = frame(.02).meshes
  const [tilted] = frame(.35).meshes
  assert.ok(tilted[0].y > flat[0].y)
  assert.ok(Math.abs(tilted[0].distanceTo(tilted.at(-1)) - flat[0].distanceTo(flat.at(-1))) < .00001)
  const [a,b] = frame(.56).meshes
  assert.ok(Math.abs((a[0].z - flat[0].z) - (a.at(-1).z - flat.at(-1).z)) > .08)
  for (let i = 0; i < a.length; i++) {
    assert.ok(Math.abs(a[i].x - b[i].x) < .0001)
    assert.ok(Math.abs(a[i].distanceTo(b[i]) - .032 * .94) < .0001)
  }
  assert.ok(frame(.97).meshes.flat().every(p => p.z > 3))
})

test('only the deposited part of an interrupted ribbon leaves the plate', t => {
  const frame = printer(t, [{ tool: 'Ribbon', paths: [stroke(-1, 0, 1, 0), stroke(.4, .35, .5, 0)] }], true)
  const { meshes } = frame(.45)
  assert.equal(meshes.length, 2)
  assert.ok(meshes.flat().every(p => p.x < -.46))
})

test('filament clears the parked nozzle, control pod and floor throughout the release', t => {
  const frame = printer(t, [{ tool: '1.2 mm', paths: [
    stroke(1.38, -.55, 0, 1.42), stroke(1.07, -.55, 0, 1.42),
    stroke(-1.37, .87, .2, 0), stroke(.9, -.55, .14, 0),
  ] }])
  for (let n = 1; n < 100; n++) {
    const { meshes, tip } = frame(n / 100)
    for (const v of meshes.flat()) {
      if (Math.hypot(v.x - tip.x, v.z - tip.z) < .06) assert.ok(v.y < .326 + tip.h + .032)
      if (v.x >= .88 && v.x < 1.68 && v.z > 1.22 && v.z < 1.49) assert.ok(v.y > .402)
    }
  }
})
