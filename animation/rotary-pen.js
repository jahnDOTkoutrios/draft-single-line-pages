import * as T from './vendor.js?v=6'
import { doublePen, secondInk } from './machines.js?v=36'
import { materialInk } from './ink-color.js'

// A bearing inside the existing collet turns two slim refill cartridges.
// Beneath it a sliding bridge lets the points follow unequal corner radii.
export function rotaryPen(group, tools, tinted, cylinder, detail) {
  const rotor = new T.Group()
  rotor.name = 'Twin carriage'
  group.add(rotor)
  const metal = new T.MeshStandardMaterial({ color: 0xbcc3ca, metalness: .7, roughness: .27 })
  const black = new T.MeshStandardMaterial({ color: 0x202126, metalness: .34, roughness: .36 })
  const wood = new T.MeshStandardMaterial({ color: 0xe9c99b, roughness: .8 })
  function mount(parent, name, geometry, material, y) {
    const part = new T.Mesh(geometry, material)
    part.name = name
    part.castShadow = part.receiveShadow = true
    part.position.y = y
    parent.add(part)
    return part
  }
  function ring(parent, name, bottom, top, r, material, end = r) {
    return mount(parent, name, cylinder(end, r, top - bottom, 32, detail.bevel, .0009), material, (top + bottom)/2)
  }
  ring(rotor, 'Chuck', .093, .156, .06, black, .067)
  ring(rotor, 'Bearing', .112, .124, .068, metal)
  ring(rotor, 'Guide', .42, .447, .065, black)
  ring(rotor, 'Guide trim', .445, .452, .063, metal)
  const bridge = mount(rotor, 'Cross slide', new T.BoxGeometry(2, .024, .034), metal, .088)
  const diameters = { Fineliner: .39, Pencil: .44, 'Broad nib': .37, Marker: .30, Jumbo: .203 }
  function cartridge(side) {
    const socket = new T.Group(), tip = new T.Group()
    socket.position.x = side * .031
    rotor.add(socket, tip)
    const enamel = new T.MeshStandardMaterial({ roughness: .36 })
    const felt = new T.MeshStandardMaterial({ roughness: .86 })
    const collar = ring(tip, 'Nib clamp', .052, .101, .021, black)
    ring(tip, 'Ink band', .057, .065, .022, enamel)
    ring(tip, 'Ferrule', .036, .052, .014, metal, .02)
    ring(socket, 'Cartridge seat', .14, .18, .029, metal)
    const barrels = new Map()
    function build(tool) {
      const barrel = new T.Group(), point = new T.Group()
      socket.add(barrel)
      tip.add(point)
      barrel.scale.x = barrel.scale.z = diameters[tool]
      for (const part of tools[tool]) {
        if (part.position.y < .134 || part.name.endsWith('blade')) continue
        const piece = part.clone(false)
        piece.visible = true
        if (tinted.includes(part)) piece.material = enamel
        barrel.add(piece)
      }
      if (tool === 'Pencil') {
        ring(point, 'Wood', .012, .04, .006, wood, .015)
        ring(point, 'Lead', 0, .012, .004, felt, .006)
      } else if (tool === 'Broad nib') {
        mount(point, 'Chisel', new T.BoxGeometry(.029, .039, .008), metal, .0195)
      } else if (tool === 'Fineliner') {
        ring(point, 'Steel nib', .006, .038, .005, metal, .015)
        ring(point, 'Point', 0, .009, .0035, black)
      } else {
        ring(point, 'Felt', 0, .038, tool === 'Jumbo' ? .022 : .013, felt, .016)
      }
      const pair = { barrel, point }
      barrels.set(tool, pair)
      return pair
    }
    let previous, color
    return (tool, ink, span, lift, exchange) => {
      const selected = barrels.get(tool) ?? build(tool)
      if (previous !== selected) {
        if (previous) previous.barrel.visible = previous.point.visible = false
        selected.barrel.visible = selected.point.visible = true
        previous = selected
      }
      if (ink !== color) {
        enamel.color.set(materialInk(ink))
        felt.color.copy(enamel.color).multiplyScalar(.55)
        color = ink
      }
      selected.barrel.position.y = exchange?.penLift ?? 0
      selected.barrel.scale.setScalar(exchange?.penScale ?? 1)
      selected.barrel.visible = exchange?.penScale !== 0
      selected.point.position.y = Math.min(.052, exchange?.penLift ?? 0)
      selected.point.visible = selected.point.position.y < .05
      tip.position.set(side * span, lift, 0)
      tip.scale.x = tip.scale.z = Math.min(1, span / .023)
      collar.scale.y = 1 - lift / .049
      collar.position.y = .0765 - lift / 2
    }
  }
  const first = cartridge(-1), second = cartridge(1)
  return (pen, nib) => {
    rotor.visible = !!pen.rotary
    if (!rotor.visible) return
    const span = nib ? Math.hypot(nib.x, nib.z) : .033
    rotor.rotation.y = nib ? -Math.atan2(nib.z, nib.x) : 0
    bridge.scale.x = span
    first(pen.tool === doublePen ? 'Fineliner' : pen.tool, pen.color, span, 0, pen.penSlot === 1 ? pen : null)
    second(pen.tool2 ?? 'Fineliner', pen.color2 ?? secondInk, span, (nib?.solo ?? 0) * .022, pen.penSlot === 2 ? pen : null)
  }
}
