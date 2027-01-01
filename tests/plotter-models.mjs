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
  const panel = machine === 'gel' && machinePanel(model, bed, machine, plotterModels[machine].compactPanel)
  if (machine === 'mirror') {
    const feed = new Group()
    feed.name = 'Feed_dial'
    model.add(feed)
  }
  const rig = { update }
  plotterModels[machine].mount({ machine, model, rig, components, bed })
  function move(x, options, z = x / 2) {
    const shot = { seconds: 1, speed: 1, color: '#005fff', tool: machines[machine].tools[0], ...options }
    if (panel) panel(shot)
    rig.update(shot, { x, z, h: 0.05, time: 0, roll: 0 })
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
  assert.equal(components.portal.getObjectByName('FDM'), undefined)
  for (const [i, tool] of machines.printer.tools.entries()) {
    move(i / 4, { tool })
    const visible = components.dies.filter((die) => die.visible)
    assert.equal(visible.length, 1)
    assert.equal(visible[0].children[0].material.name, 'Satin silver nozzle')
    assert.notEqual(visible[0].children.at(-1).material, visible[0].children[0].material)
    assert.equal(components.portal.getObjectByName('0' + (i + 1)), undefined)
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

test('both gel slide rails stay seated in the receiver and end inside the nozzle socket', (t) => {
  const { components: c, move } = mount(t, 'gel')
  for (const z of [-1.05, -0.585, 0, 1.05, -1.05]) {
    move(1.425, { gelForm: 'round' }, z)
    for (const rail of [c.boom, c.slide]) {
      assert.ok(Math.abs(rail.position.z - rail.scale.z / 2 - c.rail.position.z) < 1e-6)
      const inset = z - (rail.position.z + rail.scale.z / 2)
      assert.ok(inset > 0.098 && inset < 0.119)
    }
  }
})

test('the gel key depresses with its indicator and the compact controls retain their touch anchors', (t) => {
  const { model, move } = mount(t, 'gel')
  const key = model.getObjectByName('Drain_key')
  const lamp = key.children[0]
  const dial = model.getObjectByName('Nozzle_dial')
  const adjust = model.getObjectByName('Amount_dial')
  move(0, { gelForm: 'round' })
  const lit = lamp.material.color.getHex()
  const height = key.position.y
  const angle = dial.rotation.y
  for (const id of ['Nozzle_dial', 'Feed_dial', 'Amount_dial']) {
    const handle = model.getObjectByName(id)
    assert.equal(handle.parent, key.parent)
    assert.ok(handle.getObjectByName('Grip').visible)
  }
  move(0, { gelForm: 'strand', drained: true })
  assert.ok(key.position.y < height)
  assert.notEqual(lamp.material.color.getHex(), lit)
  assert.notEqual(dial.rotation.y, angle)
  assert.equal(adjust.userData.enabled, false)
  move(0, { gelForm: 'round', drained: false })
  assert.equal(key.position.y, height)
  assert.equal(lamp.material.color.getHex(), lit)
  assert.equal(adjust.userData.enabled, true)
})
