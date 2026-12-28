import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../animation/vendor.js'
import { rotaryPen } from '../animation/rotary-pen.js'
import { doublePen, machines } from '../animation/machines.js'
import { surfaceChange } from '../assets/clear-surface.js'
import { restingNib } from '../animation/sequence.js'

const tools = machines.plotter.tools.filter(t => t !== doublePen)
const pen = { rotary: true, tool: 'Pencil', tool2: 'Marker', color: '#00896a', color2: '#ff362f' }
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' != ' + b)

function head() {
  const group = new T.Group()
  const cylinder = (top, bottom, height, sides) => new T.CylinderGeometry(top, bottom, height, sides)
  const pose = rotaryPen(group, cylinder, { bevel: 0 })
  return (nib, changes = {}, h = 0) => {
    pose({ ...pen, ...changes }, { h, nib })
    group.position.y = h
    group.updateMatrixWorld(true)
    return group
  }
}

function vertices(group, visit) {
  const point = new T.Vector3()
  group.traverseVisible(mesh => {
    if (!mesh.isMesh) return
    const positions = mesh.geometry.attributes.position
    for (let i = 0; i < positions.count; i++)
      visit(point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld), mesh)
  })
}

// Project onto the line between the two contacts. If every vertex is on
// its own side of the bisector, no part of either socket can meet the other.
function checkSocket(group, slot, tool, { x, z }, contactY) {
  const socket = group.getObjectByName('Socket ' + slot)
  for (let node = socket; node; node = node.parent) assert.ok(node.visible, node.name + ' hidden')
  const side = slot === 1 ? -1 : 1
  let clearance = Infinity, top = -Infinity, bottom = Infinity
  vertices(socket, p => {
    clearance = Math.min(clearance, side * (x*p.x + z*p.z))
    top = Math.max(top, p.y)
    bottom = Math.min(bottom, p.y)
  })
  assert.ok(clearance > 0, tool + ' crosses the centre of the slide')
  assert.ok(top < .136, tool + ' reaches the plotter bracket')
  near(bottom, contactY)
  const active = socket.children.filter(child => child.visible && tools.includes(child.name))
  assert.deepEqual(active.map(child => child.name), [tool])
  let left = Infinity, right = -Infinity, back = Infinity, front = -Infinity
  vertices(active[0], p => {
    if (Math.abs(p.y - contactY) > 1e-7) return
    left = Math.min(left, p.x)
    right = Math.max(right, p.x)
    back = Math.min(back, p.z)
    front = Math.max(front, p.z)
  })
  near((left + right)/2, side*x)
  near((back + front)/2, side*z)
}

test('every rotary tool pairing clears its neighbour and lands on the two exact ink paths', () => {
  const pose = head()
  for (const tool of tools) for (const tool2 of tools) {
    // Tiny lettering, idle spacing, reversed and oblique strokes, wide K.
    for (const [x,z] of [[.001,0], [0,.033], [-.036,0], [.009,-.011], [-.146,.176]]) {
      const nib = { x, z, solo: 0 }
      const group = pose(nib, { tool, tool2 })
      checkSocket(group, 1, tool, nib, 0)
      checkSocket(group, 2, tool2, nib, 0)
    }
  }
})

test('broad inserts hold the single pen angle while the slide opens, turns and swaps tools', () => {
  const pose = head()
  const broad = 'Broad nib'
  function check(group, slot) {
    const socket = group.getObjectByName('Socket ' + slot)
    for (const name of ['Chisel', 'Edge']) {
      const part = socket.getObjectByName(name)
      assert.ok(part.parent.visible)
      const axis = new T.Vector3(1, 0, 0).transformDirection(part.matrixWorld)
      near(axis.x, Math.SQRT1_2)
      near(axis.z, -Math.SQRT1_2)
    }
  }
  for (let i = 0; i <= 16; i++) {
    const angle = i * Math.PI / 8, span = .01 + i * .003
    const nib = { x: span * Math.cos(angle), z: span * Math.sin(angle) }
    const group = pose(nib, { tool: broad, tool2: broad })
    check(group, 1)
    check(group, 2)
  }
  for (const penSlot of [1, 2]) {
    const field = penSlot === 1 ? 'tool' : 'tool2'
    const pair = { tool: broad, tool2: broad, penSlot }
    check(pose(restingNib, { ...pair, [field]: 'Marker' }), 3 - penSlot)
    check(pose({ x: 0, z: -.033 }, { ...pair, penLift: .018 }), penSlot)
  }
})

test('solo strokes retract only the second tip and parking resets the slide', () => {
  const pose = head()
  for (const solo of [0, .5, 1, 0]) {
    const nib = { x: -.012, z: .018, solo }
    const group = pose(nib, {}, .048)
    checkSocket(group, 1, pen.tool, nib, .048)
    checkSocket(group, 2, pen.tool2, nib, .048 + solo*.022)
  }
  for (const nib of [null, undefined]) {
    const parked = pose(nib)
    checkSocket(parked, 1, pen.tool, restingNib, 0)
    checkSocket(parked, 2, pen.tool2, restingNib, 0)
  }
})

test('one centred sleeve remains above the carriage, then clears entirely in single mode', () => {
  const pose = head()
  // A sideways pair reaches furthest towards the bracket. Check normal lift
  // and withdrawal of the entire holder starting from that orientation.
  for (const [h, penLift] of [[0,0], [.024,0], [.048,0], [.048,.014], [.048,.055], [.048,.12], [.051,0], [.09,0], [.3,0]]) {
    const group = pose({ x: 0, z: .22, solo: 0 }, { penLift }, h)
    const sleeves = []
    group.traverseVisible(part => { if (part.name === 'Sleeve') sleeves.push(part) })
    assert.equal(sleeves.length, 1)
    const centre = sleeves[0].getWorldPosition(new T.Vector3())
    near(centre.x, 0)
    near(centre.z, 0)
    // GLB coordinates relative to the paper. The bracket and carriage
    // front faces sit 0.0505 and 0.0435 behind the original nib axis.
    let gap = Infinity
    vertices(group, p => {
      if (p.y >= .136 && p.y <= .433)
        gap = Math.min(gap, p.z + (p.y >= .379 ? .0435 : .0505))
    })
    assert.ok(gap > 0, 'rotary head intersects the fixed hardware')
  }
  for (const changes of [{ rotary: false }, { penLift: 3.38, penScale: 0 }])
    vertices(pose(null, changes), () => assert.fail('rotary geometry still visible'))
})

test('the two selector keys stay apart and match their own ink during rotation and a live colour change', () => {
  const pose = head()
  for (const color of [pen.color, '#0099ff']) {
    const nib = { x: .002, z: -.004, solo: 0 }
    const group = pose(nib, { color })
    for (const [slot, expected] of [[1, color], [2, pen.color2]]) {
      const ink = new T.Color(expected)
      const side = slot === 1 ? -1 : 1
      let key = false
      vertices(group, (p, mesh) => {
        if (!mesh.material.color.equals(ink)) return
        assert.ok(side * (nib.x*p.x + nib.z*p.z) > 0)
        if (p.y > .433) key = true
      })
      assert.ok(key, 'missing ink identity for slot ' + slot)
    }
  }
})

test('each socket exchanges its insert while its neighbour stays seated', () => {
  const nib = { x: .008, z: -.006, solo: 0 }
  for (const penSlot of [1, 2]) {
    const pose = head()
    const field = penSlot === 1 ? 'tool' : 'tool2'
    const other = penSlot === 1 ? pen.tool2 : pen.tool
    for (const [tool, penLift] of [[pen[field], .018], [pen[field], .036], ['Jumbo', .036], ['Jumbo', .018], ['Jumbo', 0]]) {
      const hidden = penLift === .036
      const group = pose(nib, { [field]: tool, penSlot, penLift, penScale: hidden ? 0 : 1 })
      checkSocket(group, 3 - penSlot, other, nib, 0)
      if (hidden) {
        const socket = group.getObjectByName('Socket ' + penSlot)
        assert.ok(!socket.children.some(child => child.visible && tools.includes(child.name)))
      } else checkSocket(group, penSlot, tool, nib, penLift)
    }
  }
})

test('clearing mid-stroke lifts the head, turns it home in the air and keeps the tips apart', () => {
  const nib = { x: -.08, z: 0, solo: 1, gauge: .5 }
  const point = { x: 0, z: 0, h: 0, index: 0, time: 1, ink: true, nib }
  const home = { x: 1.425, z: -.585, h: .048 }
  const shot = { machine: 'plotter', index: 0, timeline: { clips: [{ points: [point] }] } }
  const timeline = { clips: [{ points: [home] }] }
  const change = surfaceChange({ shot, point }, timeline)
  let result
  for (let i = 0; i < 32; i++) {
    result = change.sample(.01, { timeline }, home).point
    assert.equal(result.ink, false)
    const span = Math.hypot(result.nib.x, result.nib.z)
    assert.ok(span >= restingNib.x - 1e-8)
    if (i < 9) near(result.nib.x, nib.x)
    if (i === 18) assert.ok(Math.abs(result.nib.z) > .04)
  }
  near(result.nib.x, restingNib.x)
  near(result.nib.z, 0)
  near(result.nib.solo, 0)
  near(result.nib.gauge, 1)
  change.dispose()
})
