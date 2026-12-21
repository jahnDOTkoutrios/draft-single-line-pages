import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from '../animation/vendor.js'
import { filament } from '../animation/filament.js'

// One uninterrupted stroke so every change falls between path samples.
function stroke(tool, changes = []) {
  const model = new Group()
  const update = filament({ model, detail: { full: true, sides: 140 } })
  const points = [{ x: 0, z: 0, time: 0 }, { x: 1, z: 0, time: 1, ink: true, layer: 0 }]
  const clip = { points, base: 1, scale: .001, shot: { tool, color: '#005fff', changes } }
  const timeline = { clips: [clip] }
  return time => {
    update({ timeline, index: 0 }, { x: time, z: 0, time, index: 0, h: 0 })
    const parts = []
    model.traverseVisible(part => { if (part.isMesh) parts.push(part) })
    return parts
  }
}

test('only the two wide round nozzles use polished silicone, keeping the filament colour and width', () => {
  for (const [tool, width, polished] of [
    ['0.2 mm', .012, false], ['0.4 mm', .024, false], ['Ribbon', .056, false],
    ['0.8 mm', .049, true], ['1.2 mm', .078, true],
  ]) {
    const [{ name, geometry, material }] = stroke(tool)(1)
    assert.equal(name, 'Filament')
    assert.equal(material.color.getHex(), 0x005fff)
    assert.equal(material.vertexColors, false)
    assert.equal(material.name === 'Polished silicone', polished, tool)
    if (polished) assert.ok(material.isMeshPhysicalMaterial && material.clearcoat > 0)
    else assert.equal(material.roughness, .38)
    geometry.computeBoundingBox()
    assert.ok(Math.abs(geometry.boundingBox.max.z - geometry.boundingBox.min.z - width) < 1e-7)
  }
})

test('a same-colour nozzle swap changes only the fresh strand and its moving tip', () => {
  const at = stroke('0.4 mm', [
    { at: .25, tool: '0.8 mm', color: '#005fff' },
    { at: .5, tool: '1.2 mm', color: '#ff8000' },
    { at: .75, tool: 'Ribbon', color: '#ff8000' },
  ])
  const materials = at(1).map(part => part.material)
  assert.deepEqual(materials.map(m => m.color.getHex()), [0x005fff, 0x005fff, 0xff8000, 0xff8000])
  assert.deepEqual(materials.map(m => m.name === 'Polished silicone'), [false, true, true, false])
  // Seek both ways. The moving tip follows the latest visible batch.
  for (const index of [1, 0, 2, 3]) {
    const parts = at((index + .5) / 4)
    assert.equal(parts.length, index + 2)
    assert.equal(parts[0].material, materials[0])
    assert.equal(parts.at(-1).material, materials[index])
  }
})
