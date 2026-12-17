import { machines } from './machines.js'

// One model unit is 100 mm. The exported rails and casing consist of two
// beveled ends. Move those ends apart so the bevels keep their physical size.
function extend(part, dx, dy, dz) {
  if (!dx && !dy && !dz) return
  part.traverse((mesh) => {
    if (!mesh.isMesh) return
    const geometry = mesh.geometry.clone()
    const { position, uv } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      const y = position.getY(i)
      const z = position.getZ(i)
      const newX = x + (Math.sign(x) * dx) / 2
      position.setXYZ(i, newX, y + (Math.sign(y) * dy) / 2, z + (Math.sign(z) * dz) / 2)
      // Keep the print margins in millimetres on both inset panels.
      if (mesh.name === 'Folded_aluminium_2') uv.setX(i, 0.5 + newX / (4.2 + dx))
      if (mesh.name === 'Rule_2') uv.setX(i, 0.5 + newX / (3.2 + dx))
    }
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    geometry.userData.resized = true
    mesh.geometry = geometry
  })
}

export function resizeBed(scene, width, depth) {
  const dx = width - 2.97
  const dz = depth - 2.1
  for (const part of scene.children) {
    const { name, position } = part
    if (name === 'A4') {
      part.scale.set(width / 2.97, 1, depth / 2.1)
    } else if (/^(Undertray|Folded_aluminium|Flatbed)$/.test(name)) {
      extend(part, dx, 0, dz)
    } else if (name === 'Rule') {
      extend(part, dx, 0, 0)
      position.z += dz / 2
    } else if (/^(X_guide|Y_guide)/.test(name)) {
      // The cylindrical guides run along their local Y axis.
      const railY = name.startsWith('Y_')
      extend(part, 0, railY ? dz : dx, 0)
      if (railY) position.x += (Math.sign(position.x) * dx) / 2
    } else if (/^(Crossbar|T_slot|X_timing_belt)/.test(name)) {
      extend(part, dx, 0, 0)
    } else if (/^(Track|Y_timing_belt)/.test(name)) {
      extend(part, 0, 0, dz)
      position.x += (Math.sign(position.x) * dx) / 2
    } else if (
      /^(Linear_bearing|Gantry_cheek|End_cap|Belt_cover)/.test(name) ||
      /^(Bolt|Hex)00[4-7]$/.test(name)
    ) {
      // These ride with the crossbar. Their Z offset is relative to the nib.
      position.x += (Math.sign(position.x) * dx) / 2
    } else if (
      /^(Rubber_foot|Paper_stop|Pin|Bearing_seat|Louvre)/.test(name) ||
      /^(Console|Dial_base|Feed_dial|Index|Button_well|Key|Indicator)/.test(name) ||
      /^(Bolt|Hex)(00[1-3])?$/.test(name)
    ) {
      position.x += (Math.sign(position.x) * dx) / 2
      position.z += (Math.sign(position.z) * dz) / 2
    }
  }
}

// The original front panel has the model name at the left and a printed
// barcode at the right. Expand only the unprinted part between them.
export function fasciaImage(source, width, machine = 'plotter') {
  const panel = document.createElement('canvas')
  panel.width = Math.round((source.width * (width + 1.23)) / 4.2)
  panel.height = source.height
  const ctx = panel.getContext('2d')
  ctx.drawImage(source, 400, 0, 10, panel.height, 0, 0, panel.width, panel.height)
  if (machine === 'plotter') {
    ctx.drawImage(source, 0, 0, 360, panel.height, 0, 0, 360, panel.height)
  } else {
    // Keep the original SERIE 0 imprint. Match the heavier model number
    // and the small uppercase caption on the plotter's 1480 × 82 decal.
    ctx.drawImage(source, 208, 45, 80, 20, 208, 45, 80, 20)
    const { model, label } = machines[machine]
    ctx.fillStyle = ctx.strokeStyle = '#202022'
    ctx.font = '35px Draft, monospace'
    ctx.lineWidth = 1.2
    ctx.fillText(model, 38, 52)
    ctx.strokeText(model, 38, 52)
    ctx.font = '16px Draft, monospace'
    ctx.fillText(label.toUpperCase(), 216, 40)
  }
  ctx.drawImage(source, source.width - 290, 0, 290, panel.height, panel.width - 290, 0, 290, panel.height)
  return panel
}

export function rulerImage(width) {
  const ruler = document.createElement('canvas')
  const millimetres = width * 100
  ruler.width = Math.round((millimetres + 23) * 5)
  ruler.height = 96
  const ctx = ruler.getContext('2d')
  ctx.fillStyle = '#e5e4de'
  ctx.fillRect(0, 0, ruler.width, ruler.height)
  // The rule starts 16 mm before the left edge of the paper. Minor ticks
  // are spaced every 2 mm. The numerals indicate centimetres, as in the GLB.
  ctx.fillStyle = '#202022'
  ctx.font = '18px Draft, monospace'
  ctx.textAlign = 'center'
  for (let mm = 0; mm <= Math.round(millimetres); mm += 2) {
    const x = (mm + 16) * 5
    ctx.fillRect(x - 1, 0, 2, mm % 10 === 0 ? 32 : 14)
    if (mm % 20 === 0) ctx.fillText(String(mm / 10), x, 52)
  }
  return ruler
}
