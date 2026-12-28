import * as T from './vendor.js?v=6'
import { doublePen, secondInk } from './machines.js?v=36'
import { materialInk } from './ink-color.js'
import { restingNib } from './sequence.js?v=27'

// Distances are measured up from the writing plane. Only the narrow stem
// travels between the two fixed collets. Both sockets stay below the bracket.
const seat = .036
const bottomClamp = .1865
const topClamp = .4255

export function rotaryPen(group, cylinder, detail) {
  function assembly(parent, name) {
    const node = new T.Group()
    node.name = name
    parent.add(node)
    return node
  }
  const rotor = assembly(group, 'Rotary head')
  const upper = assembly(rotor, 'Cartridge')
  const lower = assembly(rotor, 'Lower slide')
  const metal = new T.MeshStandardMaterial({ color: 0xc3c9cd, metalness: .69, roughness: .29 })
  const black = new T.MeshStandardMaterial({ color: 0x22242a, metalness: .29, roughness: .36 })
  const white = new T.MeshStandardMaterial({ color: 0xf7f5ee, roughness: .41 })
  const steel = new T.MeshStandardMaterial({ color: 0x666b74, metalness: .76, roughness: .31 })
  function mount(parent, name, geometry, material, y) {
    const part = new T.Mesh(geometry, material)
    part.name = name
    part.castShadow = part.receiveShadow = true
    part.position.y = y
    parent.add(part)
    return part
  }
  function ring(parent, name, bottom, top, r, material, end = r, bevel = .0009) {
    return mount(parent, name, cylinder(end, r, top - bottom, 32, detail.bevel, bevel), material, (top + bottom) / 2)
  }

  // One colour-coded split plunger per pair. The two halves have a real
  // central clearance and move independently inside the graphite cap.
  const shape = new T.Shape()
  const angle = Math.acos(.0045 / .068)
  shape.absarc(0, 0, .068, -angle, angle, false)
  shape.closePath()
  const key = new T.ExtrudeGeometry(shape, {
    depth: .107, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 3, curveSegments: 24,
  }).rotateX(-Math.PI / 2).translate(0, .003, 0)
  const shank = ring(rotor, 'Plunger shaft', 0, .1, .039, metal)
  ring(upper, 'Shoulder', .454, .485, .055, black, .079)
  ring(upper, 'Sleeve', .485, .861, .079, white, .079, .004)
  ring(upper, 'Cap band', .861, .875, .079, metal)
  ring(upper, 'Selector seat', .875, .904, .08, black, .08, .003)
  const bearing = ring(rotor, 'Bearing', .2675, .3445, .039, black)
  const spindle = ring(lower, 'Spindle', 0, .1, .031, metal)
  ring(lower, 'Thrust washer', .078, .083, .033, steel)
  const slide = assembly(lower, 'Cross slide')
  mount(slide, 'Guide', new T.RoundedBoxGeometry(2, .009, .031, 2, .001), steel, .0735)
  mount(slide, 'Rail', new T.RoundedBoxGeometry(2, .004, .026, 1, .0008), metal, .067)
  mount(slide, 'Retainer', new T.RoundedBoxGeometry(2, .004, .031, 2, .001), black, .063)

  function cartridge(slot, side) {
    const enamel = new T.MeshStandardMaterial({ roughness: .34 })
    const felt = new T.MeshStandardMaterial({ roughness: .86 })
    const button = assembly(upper, 'Selector ' + slot)
    button.position.y = .904
    button.rotation.y = side === 1 ? 0 : Math.PI
    mount(button, 'Key', key, enamel, 0)
    for (let i = 0; i < slot; i++) {
      const index = mount(button, 'Index', new T.BoxGeometry(.031, .0008, .0045), white, .1134)
      index.position.set(.037, index.position.y, (i - (slot - 1) / 2) * .012)
    }

    const socket = assembly(lower, 'Socket ' + slot)
    ring(socket, 'Receiver', seat, .052, .015, steel)
    ring(socket, 'Relief', .052, .054, .013, black)
    ring(socket, 'Stop', .054, .061, .016, steel)

    const tips = new Map()
    function build(tool) {
      const point = assembly(socket, tool)
      // A common insert fits the receiver. Only the final millimetres
      // change profile, using a clutch and exposed lead for the pencil.
      ring(point, 'Insert', .021, seat, .0125, metal)
      if (tool === 'Pencil') {
        ring(point, 'Clutch', .012, .021, .006, metal, .0125)
        ring(point, 'Lead guide', .005, .012, .005, steel)
        ring(point, 'Lead', 0, .005, .003, black)
      } else if (tool === 'Broad nib') {
        mount(point, 'Chisel', new T.BoxGeometry(.029, .016, .008), steel, .013)
        mount(point, 'Edge', new T.BoxGeometry(.029, .005, .006), felt, .0025)
      } else if (tool === 'Fineliner') {
        ring(point, 'Reducer', .017, .021, .008, metal, .0125)
        ring(point, 'Steel nib', .004, .017, .0045, metal)
        ring(point, 'Point', 0, .004, .0035, felt)
      } else {
        const r = tool === 'Jumbo' ? .021 : .012
        ring(point, 'Crimp', .010, .021, r + .001, steel, .0125)
        ring(point, 'Felt', 0, .010, r, felt, r, .0015)
      }
      tips.set(tool, point)
      return point
    }
    let previous, color
    return (tool, ink, span, gauge, lift) => {
      const selected = tips.get(tool) ?? build(tool)
      if (previous !== selected) {
        if (previous) previous.visible = false
        previous = selected
      }
      if (ink !== color) {
        enamel.color.set(materialInk(ink))
        felt.color.copy(enamel.color).multiplyScalar(.22)
        color = ink
      }
      socket.position.x = side * span
      socket.scale.x = socket.scale.z = gauge
      // Counter-rotate the insert in its round socket so the whole chisel
      // holds the single pen's 45° angle to the page as the slide turns.
      if (tool === 'Broad nib') selected.rotation.y = Math.PI / 4 - rotor.rotation.y
      // Keep the outside end of the exposed section flush with the socket.
      // Hidden tips are excluded from ray tracing and geometry exports.
      selected.visible = lift < seat
      selected.position.y = lift
      selected.scale.y = 1 - lift / seat
      button.scale.y = 1 - .51 * lift / seat
    }
  }
  const first = cartridge(1, -1), second = cartridge(2, 1)
  const shadows = { first: 0, second: 0 }
  return (pen, { nib, h = 0 }) => {
    nib ??= restingNib
    const scale = pen.penSlot ? 1 : pen.penScale ?? 1
    rotor.visible = !!pen.rotary && scale > 0
    if (!pen.rotary) return
    // Close the slide before it can rise into the carriage on a holder swap.
    const lift = pen.penSlot ? 0 : pen.penLift ?? 0
    const excess = Math.max(0, h - .048)
    const fold = Math.min(1, (lift + excess) / .028)
    const span = Math.hypot(nib.x, nib.z) * (1 - fold) + .024 * fold
    const gauge = Math.min(1, nib.gauge ?? 1, span / .024)
    rotor.rotation.y = -Math.atan2(nib.z, nib.x)
    slide.scale.x = Math.max(.033, span + .016 * gauge)

    // On a holder change the lower assembly docks beneath the collet
    // while the cartridge leaves through the top. A tip swap stays seated.
    const dock = Math.min(1, Math.max(0, lift + excess - .028) / .1)
    lower.visible = dock < 1
    lower.scale.setScalar(1 - dock)
    lower.position.y = (bottomClamp - h) * dock - excess * (1 - dock)
    spindle.scale.y = (bottomClamp - Math.min(h, .048) - .083) / .1
    spindle.position.y = .083 + spindle.scale.y * .05
    bearing.position.y = .306 - h
    bearing.visible = lift < .19
    upper.position.y = lift
    upper.scale.setScalar(scale)
    const shoulder = .454 * scale + lift
    const base = Math.max(shoulder - .18 * scale, topClamp - h)
    shank.scale.y = (shoulder - base) / .1
    shank.position.y = (shoulder + base) / 2
    shadows.first = shadows.second = dock
    if (!rotor.visible) return shadows
    const travel = pen.penLift ?? 0
    if (pen.penSlot === 1) shadows.first = travel / seat
    if (pen.penSlot === 2) shadows.second = travel / seat
    first(pen.tool === doublePen ? 'Fineliner' : pen.tool, pen.color, span, gauge, pen.penSlot === 1 ? travel : 0)
    second(pen.tool2 ?? 'Fineliner', pen.color2 ?? secondInk, span, gauge,
      Math.max((nib.solo ?? 0) * .022, pen.penSlot === 2 ? travel : 0))
    return shadows
  }
}
