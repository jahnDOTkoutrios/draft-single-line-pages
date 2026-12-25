import * as T from './vendor.js?v=6'
import { materialInk } from './ink-color.js'
import { doublePen, machines, nibOffset, secondInk } from './machines.js?v=36'

// Each section ends at a landmark on the tool, measured from the contact
// point in thousandths of a scene unit. Corresponding rings share a height
// at every intermediate pose, including where two finishes meet.
const mix = (a, b, t) => a + (b - a) * t
const unit = new T.CylinderGeometry(1, 1, 1, 48)
const circle = unit.attributes.position
const spacing = Math.hypot(nibOffset.x, nibOffset.z)
const axis = { x: nibOffset.x / spacing, z: nibOffset.z / spacing }

function sectionMesh(parent) {
  const mesh = new T.Mesh(unit.clone(), new T.MeshStandardMaterial())
  mesh.name = 'Tool profile'
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

// A round, polygonal or flat section uses the same vertex ordering.
// For a paired nib, split the single solid along its diameter, then
// round the two inner faces. The two halves never pass through each other.
function ring(section, top, side, pair, out, lower) {
  const radius = section[top ? 2 : 1]
  const shape = section[4]
  for (let i = 0; i < circle.count; i++) {
    if ((circle.getY(i) > 0) !== top) continue
    let x = circle.getX(i), z = circle.getZ(i)
    if (shape === 'hex') {
      const d = Math.max(Math.abs(x), Math.abs(x * 0.5 + z * 0.8660254), Math.abs(x * 0.5 - z * 0.8660254))
      const k = d ? 0.8660254 / d : 1
      x *= k
      z *= k
    } else if (shape?.flutes) {
      const angle = Math.atan2(x, z) - shape.twist * (top ? section[0] : lower)
      const phase = (angle * shape.flutes / (2 * Math.PI) + 6) % 1
      const k = 1 - 0.51 * Math.sin(Math.PI * phase ** 2) ** 2
      x *= k
      z *= k
    } else if (shape?.depth != null) {
      const d = Math.max(Math.abs(x), Math.abs(z)) || 1
      x /= d
      z = z / d * shape.depth / radius
      if (shape.blade) [x, z] = [(x + z) * Math.SQRT1_2, (z - x) * Math.SQRT1_2]
    }
    x *= radius
    z *= radius
    if (pair) {
      x = 0.42 * x + side * 1000 * nibOffset.x
      z = 0.42 * z + side * 1000 * nibOffset.z
    } else if (side) {
      const cut = side * Math.min(0, side * (x * axis.x + z * axis.z))
      x -= cut * axis.x
      z -= cut * axis.z
    }
    out[i * 2] = x
    out[i * 2 + 1] = z
  }
}

// Ring coordinates do not depend on pigment or progress. Cache just the
// finite set of cross sections, keeping user colours out of the cache.
const sections = new Map()
function profile(bands, paired, side) {
  return bands.map((band, i) => {
    const [upper, bottom, top, paint, shape] = band
    const lower = i ? bands[i - 1][0] : shape?.baseY ?? 0
    const key = JSON.stringify([lower, upper, bottom, top, shape, paired, side])
    let coords = sections.get(key)
    if (!coords) {
      coords = new Float32Array(circle.count * 2)
      ring(band, false, side, paired, coords, lower)
      ring(band, true, side, paired, coords)
      sections.set(key, coords)
    }
    return { lower, upper, surface: side > 0 && paint.right ? paint.right : paint, coords }
  })
}

function blend(mesh, a, b, t) {
  const g = mesh.geometry, pos = g.attributes.position
  const lo = mix(a.lower, b.lower, t), hi = mix(a.upper, b.upper, t)
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(i, mix(a.coords[i * 2], b.coords[i * 2], t) / 1000,
      (circle.getY(i) > 0 ? hi : lo) / 1000,
      mix(a.coords[i * 2 + 1], b.coords[i * 2 + 1], t) / 1000)
  }
  pos.needsUpdate = true
  g.computeVertexNormals()
  g.computeBoundingSphere()
  g.boundingBox = null
  const m = mesh.material
  m.color.lerpColors(a.surface.color, b.surface.color, t)
  m.metalness = mix(a.surface.metalness, b.surface.metalness, t)
  m.roughness = mix(a.surface.roughness, b.surface.roughness, t)
}

// Keep a bounded mesh pool per attachment. Reuse it in preview and export,
// sampling the endpoints directly on every seek, never the last frame.
function loft(parent, a, b, t, leftPair = false, rightPair = false) {
  const sides = leftPair || rightPair ? [-1, 1] : [0]
  let index = 0
  for (const side of sides) {
    const from = profile(a, leftPair, side), to = profile(b, rightPair, side)
    for (let i = 0; i < from.length; i++) {
      const mesh = parent.children[index++] ?? sectionMesh(parent)
      mesh.visible = true
      blend(mesh, from[i], to[i], t)
    }
  }
  for (; index < parent.children.length; index++) parent.children[index].visible = false
}

const finish = (color, metalness = 0.12, roughness = 0.39) => ({ color: new T.Color(color), metalness, roughness })
const dark = finish(0x202126), steel = finish(0xb6babf, 0.76, 0.26)
const band = finish(0xe5e4df), label = finish(0xf5f2e7), wood = finish(15517331), rubber = finish(15833225)
const blade = { depth: 4.5, blade: true }

// Top, lower radius, upper radius, finish and optional cross section.
// Align the point, ferrule, grip, barrel, trim and cap independently.
function penBands(pen) {
  const twin = pen.tool === doublePen
  const ink = finish(materialInk(pen.color), 0.06, 0.31)
  if (twin) ink.right = finish(materialInk(pen.color2 ?? secondInk), 0.06, 0.31)
  switch (pen.tool) {
    case 'Pencil': return [
      [25,5,10,ink], [47,10,15,ink], [110,15,36,wood], [170,36,57,wood],
      [490,57,57,ink,'hex'], [630,57,57,ink,'hex'], [770,57,57,ink,'hex'],
      [970,57,57,ink,'hex'], [1120,57,57,ink,'hex'], [1197,56,56,steel],
      [1255,52,52,rubber], [1257,52,52,rubber],
    ]
    case 'Broad nib': return [
      [35,18,29,steel,blade], [75,29,42,steel,blade], [135,42,42,steel,blade], [176,48,61,steel],
      [490,61,65,dark], [640,69,69,steel], [750,69,69,steel], [850,69,69,steel],
      [872,69,69,dark], [970,69,69,ink], [1090,69,69,ink], [1112,69,61,steel],
    ]
    case 'Marker': return [
      [30,17,21,ink], [55,21,24,ink], [115,41,64,dark], [150,64,77,dark],
      [480,77,77,dark], [540,86,86,label], [560,87,87,ink], [910,86,86,label],
      [940,85,81,dark], [990,81,81,ink], [1080,81,81,ink], [1095,81,67,ink],
    ]
    case 'Jumbo': return [
      [18,50,63.5,ink], [78,63.5,63.5,ink], [109,67,80,dark], [175,80,80,dark],
      [490,80,80,dark], [570,80,126,dark], [690,126,126,dark], [890,126,126,label],
      [950,126,126,dark], [1150,129,129,ink], [1170,129,112,ink], [1172,78,78,dark],
    ]
    default: return [
      [38,4,8,steel], [53,8,23,steel], [123,23,44,steel], [155,57,57,dark],
      [490,64,64,ink], [690,64,64,ink], [760,64,64,ink], [922,64,64,ink],
      [946,65,65,band], [1013,64,64,ink], [1066,64,64,ink], [1070,42,42,dark],
    ]
  }
}

const brass = finish(0xe4a451, 0.63, 0.24)
function printerBands(pen) {
  const ink = finish(materialInk(pen.color))
  if (pen.tool === 'Ribbon') return [
    [2,46.5,46.5,ink,{ depth: 9.5 }], [10,54.5,54.5,brass,{ depth: 21 }],
    [65,54.5,54.5,brass,{ depth: 21 }],
  ]
  const r = { '0.2 mm': 7, '0.4 mm': 12, '0.8 mm': 21, '1.2 mm': 29 }[pen.tool]
  return [[2,r*.81,r*.81,ink], [10,r,r,brass], [65,r,50,brass]]
}

function millBands({ tool }) {
  const [r, length, neck, flutes, twist] = {
    'End mill': [16,103,16,3,0.58], 'Fine mill': [8,61,13,2,0.62],
    'Ball nose': [25,114,25,2,0.425], 'V-bit': [26,48,16,2,0.045],
    'Face mill': [40,39,21,4,0.08],
  }[tool]
  const grip = Math.max(16, neck)
  const bands = []
  let prev = 0
  function width(y) {
    if (tool === 'Ball nose' && y < r) return Math.max(0.02, Math.sqrt(y * (2*r - y)))
    if (tool === 'V-bit') return Math.max(0.02, Math.min(y, r))
    return r
  }
  for (let i = 1; i <= 12; i++) {
    const y = length * (i / 12) ** 1.6
    bands.push([y, width(prev), width(y), steel, { flutes, twist: twist * 2 * Math.PI / length }])
    prev = y
  }
  return [...bands, [length+3,r,r,steel], [length+12,r,neck,steel],
    [137,neck,neck,steel], [148,neck,grip,steel], [170,grip,grip,steel]]
}

const shell = finish(0xf5f9ff), aqua = finish(0x43bce2)
function gelBands(pen) {
  const form = pen.printingForm ?? pen.gelForm
  const ink = finish(materialInk(pen.color))
  if (form === 'extrude') return {
    drive: [[12,26,44,steel,{ baseY:-12 }], [55,65.5,65.5,shell,{ depth:53 }]],
    die: [[2,11,11,ink,{ depth:3 }], [23,15.5,15.5,steel,{ depth:8.5 }]],
  }
  if (form === 'twist' || form === 'twistAll') return {
    drive: [[13,24,76,steel,{ baseY:-10.5 }], [53,79,79,dark]], die: [[3,6,8,ink], [22.5,12,12,steel]],
  }
  if (form === 'revolve' || form === 'revolveAll') return {
    drive: [[-7,29,38,steel,{ baseY:-14 }], [55,50,50,shell,{ depth:52 }]], die: [[2,5,5,ink], [24,7,12,steel]],
  }
  return { drive: [[10,25,34,dark,{ baseY:-10.5 }], [52.5,35,59,aqua]], die: [[2,4,4,ink], [22,4,9,steel]] }
}

// Sample both toe styles from the front right. Open the front seam of
// the closed loop progressively so adjacent samples stay on the same toe.
function footPath(mesh) {
  const { path, radius } = mesh.geometry.parameters
  const closed = path.points.length === 29
  const points = []
  for (let i = 0; i <= 32; i++) {
    const u = i / 32
    points.push(path.getPointAt(closed ? (0.75 + u) % 1 : u))
  }
  return { points, radius }
}

function reshapeFoot(layer, feet, from, to, t) {
  const a = footPath(feet[from].children[0]), b = footPath(feet[to].children[0])
  const path = new T.CatmullRomCurve3(a.points.map((p, i) => p.lerp(b.points[i], t)))
  const geometry = new T.TubeGeometry(path, 36, mix(a.radius, b.radius, t), 8)
  if (!layer.children.length) {
    const foot = new T.Mesh(geometry, feet[to].children[0].material)
    foot.castShadow = foot.receiveShadow = true
    layer.add(foot)
  } else {
    const g = layer.children[0].geometry
    for (const key of ['position', 'normal']) {
      g.attributes[key].copyArray(geometry.attributes[key].array)
      g.attributes[key].needsUpdate = true
    }
    g.computeBoundingSphere()
    geometry.dispose()
  }
}

export function morphTool(parts, shot) {
  const { sourceTool: from, exchange: t } = shot
  const changed = []
  function layer(parent, originals) {
    const group = parent.children.find(c => c.name === 'Tool morph') ?? new T.Group()
    if (!group.parent) {
      group.name = 'Tool morph'
      group.visible = false
      parent.add(group)
    }
    for (const piece of originals) {
      if (piece !== group && piece.visible) {
        changed.push(piece)
        piece.visible = false
      }
    }
    changed.push(group)
    group.visible = true
    return group
  }

  if (parts.pen) {
    const group = layer(parts.pen, parts.pen.children)
    loft(group, penBands(from), penBands(shot), t, from.tool === doublePen, shot.tool === doublePen)
  } else if (parts.spindle) {
    loft(layer(parts.spindle, parts.cutters), millBands(from), millBands(shot), t)
  } else if (parts.dies) {
    loft(layer(parts.head, parts.dies), printerBands(from), printerBands(shot), t)
  } else if (parts.feet) {
    const rack = machines.sewing.tools
    const a = rack.indexOf(from.tool), b = rack.indexOf(shot.tool)
    reshapeFoot(layer(parts.presser, parts.feet), parts.feet, a, b, t)
    parts.selector.rotation.z = (2 - mix(a, b, t)) * 0.59
  } else if (parts.nozzles) {
    const a = gelBands(from), b = gelBands(shot)
    for (const key of ['drive','die']) {
      const pieces = parts.nozzles.map(n => n[key])
      const group = layer(pieces[0].parent, pieces)
      group.position.copy(pieces[0].position)
      loft(group, a[key], b[key], t)
    }
  }

  return () => {
    for (const item of changed) item.visible = !item.visible
    if (parts.feet) parts.selector.rotation.z = (2 - machines.sewing.tools.indexOf(shot.tool)) * 0.59
  }
}
