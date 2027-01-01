import * as T from './vendor.js?v=6'
import { defaultGelForm, gelProfiles, gelValue } from './gel-profiles.js?v=3'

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

// Print only the ink so the housing and its lighting show through.
function legend(parent, x, gel, ticks) {
  const canvas = document.createElement('canvas')
  canvas.width = 360
  canvas.height = 328
  const ctx = canvas.getContext('2d')
  ctx.translate(180, 150)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '34px Draft, monospace'
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const finish = material(0xffffff, 0.52, 0)
  finish.map = map
  finish.transparent = true
  finish.userData.panelInk = true
  const front = part(parent, new T.PlaneGeometry(0.36, 0.328), finish, x, 0.001, 0.014)
  front.rotation.x = -Math.PI / 2
  let previous
  return text => {
    if (previous === text) return
    previous = text
    ctx.clearRect(-180, -150, 360, 328)
    ctx.fillStyle = gel ? '#435666' : '#d6d6cb'
    for (let i = 0; i < ticks; i++) {
      ctx.save()
      ctx.rotate(3.8 * (i / (ticks - 1) - 0.5))
      ctx.fillRect(-3, -145, 6, i === (ticks - 1) / 2 ? 23 : 15)
      ctx.restore()
    }
    ctx.fillText(text, 0, 143, 300)
    map.needsUpdate = true
    canvas.version = map.version
  }
}

function encoder(parent, x, name, orange = false) {
  part(parent, new T.CylinderGeometry(0.100, 0.104, 0.012, 48), material(0x15191e), x, 0.006)
  const teeth = new T.CylinderGeometry(0.093, 0.093, 0.041, 80, 1, true)
  const pos = teeth.attributes.position
  const stride = teeth.parameters.radialSegments + 1
  for (let i = 0; i < pos.count; i++) {
    if ((i % stride) % 2) pos.setXYZ(i, pos.getX(i) * 0.955, pos.getY(i), pos.getZ(i) * 0.955)
  }
  teeth.computeVertexNormals()
  const finish = orange ? material(0xef5719, 0.41, 0.03) : material(0x242a31)
  const dial = part(parent, teeth, finish, x, 0.032)
  dial.name = name
  dial.castShadow = true
  part(dial, new T.CylinderGeometry(0.087, 0.093, 0.011, 48), finish, 0, 0.026)
  part(dial, new T.BoxGeometry(0.011, 0.003, 0.051),
    material(orange ? 0x222321 : name === 'Feed_dial' ? 0xf6f7ed : 0x8dd4e8), 0, 0.032, -0.057)
  return dial
}

// The compact chassis supplies its own grips. Retain the same moving
// pivots for assembly, dial rotation and the projected touch targets.
function spindle(parent, x, name) {
  const dial = new T.Group()
  dial.name = name
  dial.position.set(x, 0.032, 0)
  parent.add(dial)
  return dial
}

function drainSwitch(parent, x, compact) {
  const mark = legend(parent, x, true, 0)
  if (!compact) block(parent, 0.222, 0.022, 0.133, material(0x425060), x, 0.007)
  const cap = compact
    ? part(parent, new T.CylinderGeometry(0.076, 0.08, 0.022, 56), material(0x303539), x, 0.018)
    : block(parent, 0.192, 0.046, 0.11, material(0x227ca8), x, 0.035)
  cap.name = 'Drain_key'
  cap.castShadow = true
  const lamp = compact
    ? part(cap, new T.BoxGeometry(0.06, 0.002, 0.009), material(0x38c6ff), 0, 0.011)
    : part(parent, new T.CylinderGeometry(0.018, 0.018, 0.012, 24), material(0x38c6ff), x - 0.17, 0.007)
  return (level, drained) => {
    cap.position.y = (compact ? 0.002 : 0.019) + 0.016 * level
    lamp.material.color.setHex(level > 0.5 ? 0x38c6ff : 0x879baa)
    mark(drained ? 'REFILL' : 'DRAIN')
  }
}

export function machinePanel(model, bed, machine, compact = false) {
  const gel = machine === 'gel'
  const panel = new T.Group()
  // The gel controls sit directly on the shell. The mill needs a small
  // bridge over the T-slots, inside the two stock clamps.
  const pitch = 0.44
  const width = pitch * (gel ? 4 : 2)
  const room = gel ? bed.width : bed.width - 0.4
  const center = Math.max(0, (room - width) / 2)
  const scale = Math.min(1, room / width)
  panel.position.set(center, gel ? 0.33 : 0.302, bed.depth / 2 + 0.24)
  panel.scale.setScalar(scale)
  model.add(panel)
  if (!gel) {
    const rail = block(panel, width, 0.05, 0.346, material(0x303234, 0.52, 0), 0, -0.025)
    rail.position.z = 0.014
  }

  const feedX = (width - pitch) / 2
  const dial = compact ? spindle : encoder
  dial(panel, feedX, 'Feed_dial')
  legend(panel, feedX, gel, compact ? 0 : 5)('SPEED')
  if (!gel) {
    const depth = encoder(panel, -pitch / 2, 'Depth_dial', true)
    legend(panel, -pitch / 2, false, 9)('DEPTH')
    return shot => {
      depth.rotation.y = 1.9 - 3.8 * ((shot.cutDepth ?? 1.6) - 0.3) / 2.2
    }
  }

  const selector = dial(panel, -feedX, 'Nozzle_dial')
  legend(panel, -feedX, true, compact ? 0 : forms.length)('NOZZLE')
  const adjust = dial(panel, -pitch / 2, 'Amount_dial')
  const mark = legend(panel, -pitch / 2, true, compact ? 0 : 9)
  const drain = drainSwitch(panel, pitch / 2, compact)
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
