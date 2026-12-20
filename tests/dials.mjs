import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dial } from '../assets/dials.js'
import { gelProfiles } from '../animation/gel-profiles.js'

function knob() {
  const events = []
  const classes = new Set()
  const element = {
    dataset: {},
    classList: { add: name => classes.add(name), remove: name => classes.delete(name) },
    setAttribute(key, value) { this[key] = String(value) },
    setPointerCapture() {},
  }
  const sync = dial(element, { detents: n => events.push(['clicks', n]) }, n => events.push(['value', n]))
  const press = { pointerId: 1, isPrimary: true, clientX: 60, clientY: 100 }
  function drag(dx, dy) {
    element.onpointerdown(press)
    element.onpointermove({ ...press, clientX: 60 + dx, clientY: 100 + dy })
    element.onpointerup(press)
    element.onlostpointercapture()
  }
  const key = key => element.onkeydown({ key, preventDefault() {} })
  return { element, events, sync, drag, key, classes }
}

test('CNC stops stay in tenths, with one click per step and no extra tap on release', () => {
  const { element, events, sync, drag, key } = knob()
  sync({ name: 'Depth', value: 1.6, min: 0.3, max: 2.5, step: 0.1, unit: ' mm' }, 1.6)
  drag(0, -30)
  assert.deepEqual(events, [['clicks', 3], ['value', 1.9]])
  assert.equal(element.dataset.readout, 'Depth 1.9 mm')
  key('End')
  key('ArrowUp')
  assert.equal(element['aria-valuenow'], '2.5')
  drag(1, 0)
  assert.deepEqual(events.slice(-2), [['clicks', 1], ['value', 0.3]])
  key('Enter')
  assert.equal(element['aria-valuenow'], '1.6')
})

test('the same dial switches between signed angles and widths, and a cancelled press never steps', () => {
  const { element, events, sync, drag, key } = knob()
  sync(gelProfiles.twist.setting, -25)
  element.onpointerdown({ isPrimary: true, pointerId: 4 })
  element.onlostpointercapture()
  element.onpointerup({ pointerId: 4 })
  assert.deepEqual(events, [])
  key('ArrowLeft')
  assert.equal(element.dataset.readout, 'Angle -30°')
  sync(gelProfiles.round.setting, 135)
  drag(0, 0)
  assert.equal(element.dataset.readout, 'Width 140%')
  assert.equal(element['aria-valuemin'], '60')
  assert.equal(element['aria-valuemax'], '140')
})

test('menu choices and the matching dial share stops and skip repeated values', () => {
  const { element, events, sync, key } = knob()
  sync(gelProfiles.twist.setting, 35)
  sync.select(-45)
  sync.select(-45)
  sync.select(-44)
  assert.deepEqual(events, [['clicks', 1], ['value', -45]])
  key('ArrowRight')
  assert.equal(element.dataset.readout, 'Angle -40°')
})

test('changing another control retires the previous readout', () => {
  const a = knob(), b = knob()
  a.sync(gelProfiles.extrude.setting, 100)
  b.sync({ name: 'Speed', value: 1, values: [0.25, 0.5, 1, 1.25, 2, 4], unit: '×' }, 1)
  a.key('ArrowRight')
  assert.ok(a.classes.has('show'))
  b.drag(0, 0)
  assert.ok(!a.classes.has('show') && b.classes.has('show'))
  assert.equal(b.element.dataset.readout, 'Speed 1.25×')
})
