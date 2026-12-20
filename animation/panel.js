import * as T from './vendor.js?v=6'
import { defaultGelForm, gelProfiles, gelValue } from './gel-profiles.js?v=2'

const forms = Object.keys(gelProfiles)
const material = (color, roughness = 0.4, metalness = 0.12) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })

function part(parent, geometry, finish, x, y, z = 0) {
  const mesh = new T.Mesh(geometry, finish)
  mesh.position.set(x, y, z)
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function block(parent, width, height, depth, finish, x, y) {
  return part(parent, new T.RoundedBoxGeometry(width, height, depth, 2, 0.014), finish, x, y)
}

// Printed legends sit directly on the front rail. Only the adjustable
// nozzle and the drain change their markings after the machine is built.
function legend(parent, x, gel, ticks) {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 328
  const ctx = canvas.getContext('2d')
  ctx.translate(240, 150)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 62px Draft, monospace'
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const finish = material(0xffffff, 0.52, 0)
  finish.map = map
  const front = part(parent, new T.PlaneGeometry(0.48, 0.328), finish, x, 0.014, 0.014)
  front.rotation.x = -Math.PI / 2
  let previous
  return text => {
    if (previous === text) return
    previous = text
    ctx.fillStyle = gel ? '#e5eef5' : '#303234'
    ctx.fillRect(-240, -150, 480, 328)
    ctx.fillStyle = gel ? '#1b3544' : '#faf7eb'
    for (let i = 0; i < ticks; i++) {
      ctx.save()
      ctx.rotate(3.8 * (i / (ticks - 1) - 0.5))
      ctx.fillRect(-5, -149, 10, i === (ticks - 1) / 2 ? 28 : 19)
      ctx.restore()
    }
    ctx.fillText(text, 0, 143, 414)
    map.needsUpdate = true
    canvas.version = map.version
  }
}

function encoder(parent, x, name, orange = false) {
  part(parent, new T.CylinderGeometry(0.108, 0.111, 0.013, 48), material(0x15191e), x, 0.022)
  const teeth = new T.CylinderGeometry(0.099, 0.099, 0.041, 80, 1, true)
  const pos = teeth.attributes.position
  const stride = teeth.parameters.radialSegments + 1
  for (let i = 0; i < pos.count; i++) {
    if ((i % stride) % 2) pos.setXYZ(i, pos.getX(i) * 0.955, pos.getY(i), pos.getZ(i) * 0.955)
  }
  teeth.computeVertexNormals()
  const finish = orange ? material(0xef5719, 0.41, 0.03) : material(0x242a31)
  const dial = part(parent, teeth, finish, x, 0.049)
  dial.name = name
  dial.castShadow = true
  part(dial, new T.CylinderGeometry(0.091, 0.099, 0.011, 48), finish, 0, 0.026)
  part(dial, new T.BoxGeometry(0.015, 0.003, 0.061),
    material(orange ? 0x222321 : name === 'Feed_dial' ? 0xf6f7ed : 0x68ddff), 0, 0.032, -0.057)
  return dial
}

function drainSwitch(parent, x) {
  const mark = legend(parent, x, true, 0)
  block(parent, 0.311, 0.032, 0.198, material(0x263e50), x, 0.018)
  const cap = block(parent, 0.276, 0.052, 0.165, material(0x0085bb), x, 0.058)
  cap.name = 'Drain_key'
  cap.castShadow = true
  const arrow = new T.Group()
  cap.add(arrow)
  const white = material(0xf7fbff)
  part(arrow, new T.BoxGeometry(0.013, 0.002, 0.087), white, 0, 0.027)
  for (const sign of [-1, 1]) {
    const wing = part(arrow, new T.BoxGeometry(0.013, 0.002, 0.056), white, sign * 0.018, 0.027, 0.024)
    wing.rotation.y = -sign * Math.PI / 4
  }
  return (level, drained) => {
    cap.position.y = 0.036 + 0.022 * level
    arrow.rotation.y = drained ? Math.PI : 0
    mark(drained ? 'REFILL' : 'DRAIN')
  }
}

export function machinePanel(model, bed, machine) {
  const gel = machine === 'gel'
  const panel = new T.Group()
  const width = gel ? 2.98 : 1.42
  // Leave the mill's clamps and the glass front of the bath unobstructed,
  // even when Studio uses a narrower portrait bed.
  const scale = Math.min(1, (bed.width + (gel ? 0.35 : -0.19)) / width)
  const center = gel ? 0 : Math.max(0, Math.min(0.62, (bed.width - width - 0.19) / 2))
  panel.position.set(center, gel ? 0.334 : 0.299, bed.depth / 2 + 0.232)
  panel.scale.set(scale, 1, scale)
  model.add(panel)
  const finish = material(gel ? 0xe5eef5 : 0x303234, 0.52, 0)
  const rail = block(panel, width, gel ? 0.023 : 0.052, 0.354, finish, 0, gel ? 0.0015 : -0.013)
  rail.position.z = 0.018

  const feedX = gel ? 1.17 : 0.39
  encoder(panel, feedX, 'Feed_dial')
  legend(panel, feedX, gel, 5)('SPEED')
  if (!gel) {
    const depth = encoder(panel, -0.39, 'Depth_dial', true)
    legend(panel, -0.39, false, 9)('DEPTH')
    return shot => {
      depth.rotation.y = 1.9 - 3.8 * ((shot.cutDepth ?? 1.6) - 0.3) / 2.2
    }
  }

  const selector = encoder(panel, -1.17, 'Nozzle_dial')
  legend(panel, -1.17, true, forms.length)('NOZZLE')
  const adjust = encoder(panel, -0.39, 'Amount_dial')
  const mark = legend(panel, -0.39, true, 9)
  const drain = drainSwitch(panel, 0.39)
  return shot => {
    const form = shot.gelForm ?? defaultGelForm
    const { setting } = gelProfiles[form]
    selector.rotation.y = 1.9 - 3.8 * forms.indexOf(form) / (forms.length - 1)
    adjust.userData.enabled = !!setting
    adjust.rotation.y = setting ? 1.9 - 3.8 * (gelValue(shot) - setting.min) / (setting.max - setting.min) : 0
    mark(setting ? setting.name.toUpperCase() : 'FIXED')
    drain(shot.gelLevel ?? (shot.drained ? 0 : 1), !!shot.drained)
  }
}
