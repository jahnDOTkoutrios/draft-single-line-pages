import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from '../animation/vendor.js'
import { machines } from '../animation/machines.js'
import { gelProfiles } from '../animation/gel-profiles.js'
import { printer } from '../animation/printer.js'
import { mirror } from '../animation/mirror.js'
import { gel } from '../animation/gel.js'
import { machinePanel } from '../animation/panel.js'
import { plotterModels } from '../animation/plotter-models.js'

// Exercise the production motors and meshes. Only the printed legends need a DOM.
function mount(t, machine) {
  const ctx = {}
  for (const name of ['fillRect', 'clearRect', 'save', 'restore', 'rotate', 'translate', 'fillText', 'strokeText'])
    ctx[name] = () => {}
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => {
    delete globalThis.document
  })
  const bed = { width: 2.97, depth: 2.1 }
  const model = new Group(),
    group = new Group(),
    paper = new Group()
  paper.name = 'A4'
  model.add(paper, group)
  const components = { head: group }
  const detail = { sides: 36, bevel: 2, full: true }
  const update = { printer, mirror, gel }[machine]({ model, group, bed, components, detail, plaque() {} })
  const panel = machine === 'gel' && machinePanel(model, bed, machine)
  if (machine === 'mirror') {
    const feed = new Group()
    feed.name = 'Feed_dial'
    model.add(feed)
  }
  const rig = { update }
  plotterModels[machine].mount({ machine, model, rig, components, bed })
  function move(x, options) {
    const shot = { seconds: 1, speed: 1, color: '#005fff', tool: machines[machine].tools[0], ...options }
    if (panel) panel(shot)
    rig.update(shot, { x, z: x / 2, h: 0.05, time: 0, roll: 0 })
    model.updateMatrixWorld()
    model.traverseVisible((part) => assert.ok(part.matrixWorld.elements.every(Number.isFinite), part.name))
  }
  return { model, components, move }
}

test('the plotter keeps its original XY-008 and the printer changes silver dies with the live tool', (t) => {
  assert.equal(plotterModels.plotter, undefined)
  const { components, move } = mount(t, 'printer')
  // GLB masks the clear pixels around the readout and engraved legends.
  for (const name of ['Nozzle and speed', 'XY-010'])
    assert.ok(components.panel.getObjectByName(name).material.alphaTest > 0)
  for (const [i, tool] of machines.printer.tools.entries()) {
    move(i / 4, { tool })
    const visible = components.dies.filter((die) => die.visible)
    assert.equal(visible.length, 1)
    assert.equal(visible[0].children[0].material.name, 'Satin silver nozzle')
    assert.notEqual(visible[0].children.at(-1).material, visible[0].children[0].material)
    assert.ok(components.portal.getObjectByName('0' + (i + 1)).visible)
  }
})

test('the mirror loom keeps the arm and moving service loop connected', (t) => {
  const { model, components, move } = mount(t, 'mirror')
  const loop = model.getObjectByName('Elbow service loop')
  move(-0.9, { tool: 'Ray' })
  const first = loop.matrixWorld.clone()
  move(0.9, { tool: 'Ray' })
  assert.ok(!first.equals(loop.matrixWorld))
  assert.ok(components.optics.drum.visible)
})

test('the gel carriage tracks the print point and keeps the live nozzle, amount and drain controls', (t) => {
  const { model, components, move } = mount(t, 'gel')
  for (const [i, gelForm] of Object.keys(gelProfiles).entries()) {
    const x = -1 + i / 4
    move(x, { gelForm, drained: i % 2 === 0 })
    assert.equal(components.saddle.position.x, x)
    assert.equal(components.syringe[0].parent.position.z, x / 2)
    assert.equal(model.getObjectByName('Amount_dial').userData.enabled, !!gelProfiles[gelForm].setting)
  }
  for (const id of ['Drain_key', 'Feed_dial', 'Nozzle_dial', 'Suspended shoe'])
    assert.ok(model.getObjectByName(id).visible)
})
