import { materialInk } from './ink-color.js'
import * as T from './vendor.js?v=6'

const turn = Math.PI * 2
const nozzles = {
  '0.2 mm': 0.007,
  '0.4 mm': 0.012,
  '0.8 mm': 0.021,
  '1.2 mm': 0.029,
}

// Keep the fine ridges and hardware, but submit all rigid pieces that share
// one finish together. These parts are deliberately untextured.
function weld(parent) {
  const finishes = new Map()
  for (const mesh of parent.children) {
    if (!mesh.isMesh) continue
    if (!finishes.has(mesh.material)) finishes.set(mesh.material, [])
    finishes.get(mesh.material).push(mesh)
  }
  for (const [material, pieces] of finishes) {
    if (pieces.length === 1 && pieces[0].geometry.index) continue
    const points = [],
      normals = [],
      triangles = [],
      ranges = []
    for (const mesh of pieces) {
      mesh.updateMatrix()
      const geom = mesh.geometry
      geom.applyMatrix4(mesh.matrix)
      const { position, normal } = geom.attributes
      const first = points.length / 3
      // Rounded boxes emit six vertices per face cell. Retain the distinct
      // edge normals but share all identical vertices within each section.
      const unique = geom.index ? null : new Map()
      for (let i = 0; i < position.count; i++) {
        if (unique) {
          const key = [
            position.getX(i),
            position.getY(i),
            position.getZ(i),
            normal.getX(i),
            normal.getY(i),
            normal.getZ(i),
          ].join(',')
          const existing = unique.get(key)
          if (existing !== undefined) {
            triangles.push(existing)
            continue
          }
          unique.set(key, points.length / 3)
          triangles.push(points.length / 3)
        }
        points.push(position.getX(i), position.getY(i), position.getZ(i))
        normals.push(normal.getX(i), normal.getY(i), normal.getZ(i))
      }
      if (geom.index) for (const index of geom.index.array) triangles.push(first + index)
      const key = mesh.userData.assemblyKey
      if (key) ranges.push([key, first, points.length / 3])
      parent.remove(mesh)
      geom.dispose()
    }
    const merged = new T.BufferGeometry()
    merged.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    merged.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    merged.setIndex(triangles)
    merged.userData.refined = true
    const mesh = new T.Mesh(merged, material)
    mesh.castShadow = mesh.receiveShadow = true
    if (ranges.length) mesh.userData.assemblyRanges = ranges
    parent.add(mesh)
  }
}

// Mark sections before welding so the assembly can move each section
// independently without changing mesh order or the baked lightmap.
function mark(parent, first, key) {
  for (const node of parent.children.slice(first)) if (node.isMesh) node.userData.assemblyKey = key
}

// Keep rotation deterministic when jumping between clips or exporting an
// arbitrary range. Travel moves, nozzle swaps and holds consume no filament.
function spoolFeed() {
  const distances = new WeakMap()
  return ({ timeline, layerStart = 0, index }, point) => {
    if (!timeline || point.index === undefined) return 0
    let offset = 0
    for (let i = layerStart; i <= index; i++) {
      const { points } = timeline.clips[i]
      let total = distances.get(points)
      if (!total) {
        total = new Float64Array(points.length)
        for (let j = 1; j < points.length; j++) {
          const a = points[j - 1],
            b = points[j]
          total[j] = total[j - 1] + (b.ink ? Math.hypot(b.x - a.x, b.z - a.z) : 0)
        }
        distances.set(points, total)
      }
      if (i < index) offset += total.at(-1)
      else {
        const n = point.index,
          a = points[n]
        offset += total[n]
        if (points[n + 1]?.ink) offset += Math.hypot(point.x - a.x, point.z - a.z)
      }
    }
    return offset
  }
}

// A flexible feed path, tangent to the roll at one end and vertical at the
// push fitting. Rewrite a bounded tube in place without reallocating per frame.
function feedLine(root, material, sides) {
  const segments = 36
  const meshData = new T.BufferGeometry()
  const position = new T.Float32BufferAttribute(new Float32Array(3 * (segments + 1) * sides), 3)
  const normal = new T.Float32BufferAttribute(new Float32Array(position.array.length), 3)
  const indices = []
  const circle = []
  for (let j = 0; j < sides; j++) {
    circle.push([Math.cos((turn * j) / sides), Math.sin((turn * j) / sides)])
    for (let i = 0; i < segments; i++) {
      const a = i * sides + j
      const b = i * sides + ((j + 1) % sides)
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  }
  meshData.setAttribute('position', position)
  meshData.setAttribute('normal', normal)
  meshData.setIndex(indices)
  meshData.userData.refined = true
  const tube = new T.Mesh(meshData, material)
  tube.castShadow = true
  root.add(tube)
  const u = new T.Vector3(),
    v = new T.Vector3(),
    t = new T.Vector3()
  return function flex(ax, ay, az, bx, by, bz) {
    // Let the filament clear the spool flanges before turning towards the
    // bed. This matters when the carriage is directly in front of the roll.
    const elbow = Math.max(0.69, (bx - ax) * 0.38)
    const release = Math.max(ay + 0.26, by + 0.18)
    u.set(0, 0, 1)
    for (let i = 0; i <= segments; i++) {
      const f = i / segments,
        k = 1 - f,
        smooth = f * f * (3 - 2 * f)
      const x = ax + (bx - ax) * smooth + 3 * k * k * f * elbow
      const y = ay + (by - ay) * smooth + 3 * k * f * f * (release - by)
      const rate = 0.46 + 0.54 * f
      const advance = f / rate
      const z = az + (bz - az) * advance * advance * (3 - 2 * advance)
      t.set(
        2 * f * k * (bx - ax) + k * (1 - 3 * f) * elbow,
        2 * f * k * (by - ay) + f * (2 - 3 * f) * (release - by),
        (2 * advance * (1 - advance) * (bz - az) * 0.46) / (rate * rate),
      ).normalize()
      v.crossVectors(t, u).normalize()
      u.crossVectors(v, t)
      for (let j = 0; j < sides; j++) {
        const [c, s] = circle[j]
        const nx = c * u.x + s * v.x,
          ny = c * u.y + s * v.y,
          nz = c * u.z + s * v.z
        const n = i * sides + j
        position.setXYZ(n, x + nx * 0.011, y + ny * 0.011, z + nz * 0.011)
        normal.setXYZ(n, nx, ny, nz)
      }
    }
    position.needsUpdate = normal.needsUpdate = true
    meshData.computeBoundingSphere()
  }
}

export function printer({ model, bed, group, detail, plaque, components }) {
  const sides = Math.max(28, Math.min(80, detail.sides))
  const polish = detail.full && detail.bevel >= 3 ? 2 : 1
  const finish = (color, metalness = 0.1, roughness = 0.47) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const grey = finish(0xb9b8ad, 0.32),
    black = finish(0x20211f, 0.23),
    cavity = finish(0x07080b),
    blade = finish(0x444540, 0.26),
    steel = finish(0xc9ccd2, 0.68, 0.26),
    brass = finish(0xe4a451, 0.63, 0.24),
    copper = finish(0x955734, 0.5, 0.31),
    plastic = finish(0x005fff, 0.04, 0.32),
    thread = finish(0x005fff, 0.02, 0.36)
  const child = (root, x = 0, y = 0, z = 0) => {
    const g = new T.Group()
    g.position.set(x, y, z)
    root.add(g)
    return g
  }
  function place(root, geometry, mat, x, y, z) {
    geometry.userData.refined = true
    const part = new T.Mesh(geometry, mat)
    part.position.set(x, y, z)
    part.castShadow = part.receiveShadow = true
    root.add(part)
    return part
  }
  const box = (root, mat, x, y, z, w, h, d, r = 0) =>
    place(root, r ? new T.RoundedBoxGeometry(w, h, d, polish, r) : new T.BoxGeometry(w, h, d), mat, x, y, z)
  const round = (root, mat, x, y, z, r, h, n = sides, top = r) =>
    place(root, new T.CylinderGeometry(top, r, h, n), mat, x, y, z)
  function disk(root, mat, x, y, z, r, d, n = 24) {
    const msh = round(root, mat, x, y, z, r, d, n)
    msh.rotation.x = Math.PI / 2
    return msh
  }
  const rim = (root, mat, x, y, z, r, t, n = 48) =>
    place(root, new T.TorusGeometry(r, t, t < 0.007 ? 5 : 8, n), mat, x, y, z)
  function fastener(root, x, y, z) {
    disk(root, steel, x, y, z, 0.014, 0.006, 12)
    disk(root, cavity, x, y, z + 0.0034, 0.007, 0.001, 6)
  }

  const graphite = finish(0x414241, 0.28, 0.44),
    edge = finish(0x686961, 0.38, 0.35)
  const ivory = finish(0xdcdad0, 0.07, 0.52),
    sage = finish(0x54826b, 0.03, 0.46),
    orange = finish(0xed591c, 0.03, 0.46),
    spring = finish(0xb5a481, 0.44, 0.33)
  const fixed = child(model),
    portal = child(model),
    bridge = child(portal)
  const half = bed.width / 2,
    end = bed.depth / 2,
    rail = half + 0.422
  const fore = end + 0.226,
    aft = -end - 0.276
  const beam = -0.46,
    lifted = 0.326

  function coil(root, mat, x, y, z, height, radius, gauge, count) {
    const path = []
    for (let i = 0; i <= count * 8; i++) {
      const a = (turn * i) / 8
      path.push(new T.Vector3(radius * Math.sin(a), (i * height) / (count * 8), radius * Math.cos(a)))
    }
    place(root, new T.TubeGeometry(new T.CatmullRomCurve3(path), count * 8, gauge, 5, false), mat, x, y, z)
  }

  // An open perimeter frame carries a separate sprung aluminium hot bed.
  // Leave the corners exposed so the levelling wheels read from above.
  for (const z of [fore, aft]) {
    box(fixed, graphite, 0, 0.117, z, 2 * rail + 0.312, 0.16, 0.193, 0.018)
    box(fixed, black, 0, 0.197, z, 2 * rail + 0.226, 0.007, 0.036)
    for (const sign of [-1, 1]) {
      const x = sign * rail
      const corner = fixed.children.length
      box(fixed, black, x, 0.028, z, 0.258, 0.056, 0.177, 0.015)
      box(fixed, black, x, 0.119, z, 0.269, 0.171, 0.207, 0.013)
      for (const delta of [-0.082, 0.082]) fastener(fixed, x + delta, 0.117, z + 0.104)
      mark(fixed, corner, 'corner' + sign + (z === fore ? 'front' : 'back'))
    }
  }
  plaque?.({
    parent: model,
    x: -half + 0.25,
    y: 0.117,
    z: fore + 0.097,
    width: 0.91,
    height: 0.124,
    machine: 'printer',
    dark: true,
  })
  for (const sign of [-1, 1]) {
    const x = sign * rail,
      z = (fore + aft) / 2
    const guide = fixed.children.length
    box(fixed, graphite, x, 0.12, z, 0.312, 0.154, fore - aft, 0.008)
    box(fixed, black, x, 0.201, z, 0.169, 0.017, fore - aft)
    box(fixed, steel, x, 0.216, z, 0.076, 0.022, fore - aft)
    box(fixed, black, x + sign * 0.118, 0.203, z, 0.035, 0.012, fore - aft)
    box(fixed, cavity, x + sign * 0.157, 0.12, z, 0.006, 0.034, fore - aft)
    for (const stop of [fore, aft]) {
      box(fixed, grey, x, 0.221, stop, 0.143, 0.044, 0.066, 0.007)
      round(fixed, black, x, 0.243, stop, 0.017, 0.007, 6)
    }
    mark(fixed, guide, 'guide' + sign)
    box(fixed, graphite, sign * (half - 0.084), 0.1, z, 0.116, 0.093, fore - aft)
    for (const side of [-1, 1]) {
      const px = sign * (half - 0.047),
        pz = side * (end + 0.03)
      box(fixed, black, px, 0.142, pz, 0.221, 0.038, 0.143, 0.009)
      round(fixed, steel, px, 0.197, pz, 0.017, 0.172, 14)
      round(fixed, black, px, 0.117, pz, 0.094, 0.038, 24)
      round(fixed, grey, px, 0.104, pz, 0.095, 0.013, 24)
      coil(fixed, spring, px, 0.167, pz, 0.095, 0.04, 0.008, 4)
    }
  }
  box(fixed, black, 0, 0.269, 0, bed.width + 0.092, 0.032, bed.depth + 0.116, 0.012)
  box(fixed, grey, 0, 0.287, 0, bed.width + 0.083, 0.009, bed.depth + 0.104)
  box(fixed, steel, 0, 0.301, 0, bed.width + 0.09, 0.021, bed.depth + 0.11, 0.006)
  box(fixed, graphite, 0, 0.317, 0, bed.width + 0.106, 0.015, bed.depth + 0.117, 0.006)
  for (const sign of [-1, 1])
    for (const side of [-1, 1]) {
      round(fixed, black, sign * (half - 0.047), 0.325, side * (end + 0.032), 0.016, 0.005, 16)
      round(fixed, steel, sign * (half - 0.047), 0.328, side * (end + 0.032), 0.007, 0.003, 6)
    }

  // A tilted control pod with an inset temperature display and push encoder.
  const panel = child(model, half - 0.203, 0.24, end + 0.282)
  panel.rotation.x = -0.83
  box(panel, black, 0, 0, 0, 0.8, 0.299, 0.112, 0.026)
  const faceplate = panel.children.length
  box(panel, ivory, 0, 0, 0.055, 0.783, 0.282, 0.018, 0.009)
  const lcd = finish(0xa6b29a, 0.06, 0.45)
  box(panel, lcd, -0.114, 0, 0.064, 0.462, 0.197, 0.014, 0.006)
  for (const [j, glyph] of ['abged', 'bc', 'afgcd'].entries()) {
    const x = -0.261 + 0.081 * j
    for (const [k, id] of [...'agdbcef'].entries()) {
      if (!glyph.includes(id)) continue
      const u = k < 3 ? 0 : k < 5 ? 0.027 : -0.027
      const v = k < 3 ? (1 - k) * 0.058 : k === 3 || k === 6 ? 0.029 : -0.029
      box(panel, cavity, x + u, v, 0.072, k < 3 ? 0.05 : 0.009, k < 3 ? 0.009 : 0.047, 0.003)
    }
  }
  rim(panel, cavity, -0.041, 0.051, 0.072, 0.013, 0.004, 12)
  for (let i = 0; i < 4; i++)
    box(panel, i === 3 ? edge : sage, 0.01 + 0.022 * i, -0.023, 0.072, 0.014, 0.077, 0.003)
  mark(panel, faceplate, 'display')
  const encoder = child(panel, 0.256, 0, 0.084)
  encoder.name = 'Feed_dial'
  encoder.userData.axis = 'z'
  disk(encoder, black, 0, 0, 0, 0.093, 0.062, 32)
  disk(encoder, orange, 0, 0, 0.032, 0.081, 0.017, 32)
  box(encoder, black, 0, 0.052, 0.041, 0.01, 0.049, 0.004)

  // Both portal uprights ride the Y tracks. A pair of synchronised lead
  // screws drives the suspended X beam, independently of carriage travel.
  for (const sign of [-1, 1]) {
    const x = rail * sign,
      screw = x - sign * 0.14
    const foot = portal.children.length
    box(portal, black, x, 0.273, beam + 0.038, 0.302, 0.113, 0.415, 0.013)
    box(portal, steel, x, 0.32, beam + 0.038, 0.312, 0.028, 0.39, 0.005)
    mark(portal, foot, 'foot' + sign)
    const post = portal.children.length
    box(portal, graphite, x, 0.998, beam, 0.21, 1.35, 0.221, 0.009)
    box(portal, cavity, x, 1.01, beam + 0.111, 0.034, 1.32, 0.005)
    box(portal, cavity, x + sign * 0.106, 1.01, beam, 0.005, 1.32, 0.041)
    for (const dir of [-1, 1]) {
      box(portal, edge, x + dir * 0.083, 1.01, beam + 0.111, 0.01, 1.319, 0.004)
      box(portal, edge, x + sign * 0.106, 1.01, beam + dir * 0.086, 0.004, 1.319, 0.009)
    }
    box(portal, ivory, x, 0.356, beam, 0.253, 0.063, 0.272, 0.009)
    mark(portal, post, 'post' + sign)
    const motor = portal.children.length
    box(portal, black, screw, 0.433, beam + 0.19, 0.164, 0.203, 0.157, 0.01)
    for (const h of [0.349, 0.517]) box(portal, grey, screw, h, beam + 0.19, 0.168, 0.034, 0.161, 0.006)
    round(portal, steel, screw, 0.575, beam + 0.19, 0.043, 0.089, 20)
    round(portal, edge, screw, 1.132, beam + 0.19, 0.02, 1.074, 14)
    coil(portal, steel, screw, 0.619, beam + 0.19, 1.018, 0.02, 0.006, 29)
    mark(portal, motor, 'motor' + sign)
    const cap = portal.children.length
    box(portal, ivory, x - sign * 0.069, 1.642, beam + 0.115, 0.265, 0.083, 0.275, 0.008)
    box(portal, ivory, x, 1.713, beam, 0.227, 0.213, 0.238, 0.011)
    for (const y of [1.667, 1.77]) fastener(portal, x, y, beam + 0.12)
    mark(portal, cap, 'cap' + sign)

    const bearing = bridge.children.length
    box(bridge, black, x - sign * 0.029, 1.033, beam + 0.161, 0.244, 0.319, 0.121, 0.011)
    box(bridge, grey, x - sign * 0.066, 1.036, beam + 0.228, 0.295, 0.242, 0.055, 0.016)
    for (const y of [0.949, 1.123]) fastener(bridge, x, y, beam + 0.257)
    round(bridge, brass, screw, 1.193, beam + 0.19, 0.046, 0.048, 16)
    disk(bridge, black, x - sign * 0.097, 1.031, beam + 0.263, 0.078, 0.033, 24)
    disk(bridge, steel, x - sign * 0.097, 1.031, beam + 0.283, 0.032, 0.009, 16)
    disk(bridge, cavity, x - sign * 0.097, 1.031, beam + 0.289, 0.013, 0.005, 6)
    mark(bridge, bearing, 'bearing' + sign)
  }
  box(portal, graphite, 0, 1.729, beam, 2 * rail - 0.16, 0.189, 0.206, 0.009)
  box(portal, cavity, 0, 1.729, beam + 0.105, 2 * rail - 0.232, 0.034, 0.005)
  box(portal, cavity, 0, 1.824, beam, 2 * rail - 0.232, 0.006, 0.038)
  box(bridge, graphite, 0, 1.034, -0.284, 2 * rail - 0.249, 0.198, 0.126, 0.008)
  box(bridge, cavity, 0, 1.038, -0.213, 2 * rail - 0.182, 0.047, 0.021)
  for (const h of [0.965, 1.106]) {
    const rod = bridge.children.length
    round(bridge, steel, 0, h, -0.205, 0.019, 2 * rail - 0.263, 18).rotation.z = Math.PI / 2
    mark(bridge, rod, h > 1 ? 'upper' : 'lower')
  }

  // The filament supply travels with the portal. This keeps the free end
  // of the Bowden feed safely in front of the upper frame at every depth.
  const spoolX = -half + 0.24,
    spoolY = 2.22,
    spoolZ = -0.345
  box(portal, ivory, spoolX, 1.827, beam, 0.257, 0.069, 0.235, 0.011)
  box(portal, graphite, spoolX, 2.035, beam - 0.087, 0.136, 0.493, 0.082, 0.01)
  disk(portal, steel, spoolX, spoolY, spoolZ, 0.068, 0.381, 32)
  const endcap = portal.children.length
  disk(portal, black, spoolX, spoolY, spoolZ + 0.178, 0.076, 0.048, 36)
  disk(portal, steel, spoolX, spoolY, spoolZ + 0.204, 0.036, 0.008)
  disk(portal, cavity, spoolX, spoolY, spoolZ + 0.209, 0.016, 0.004, 6)
  mark(portal, endcap, 'endcap')
  const spool = child(portal, spoolX, spoolY, spoolZ)
  disk(spool, plastic, 0, 0, 0, 0.313, 0.232, 64)
  for (let i = -4; i <= 4; i++) rim(spool, thread, 0, 0, i * 0.025, 0.312, 0.006, 40)
  for (const sign of [-1, 1]) {
    const z = sign * 0.132
    const flange = spool.children.length
    disk(spool, black, 0, 0, z, 0.114, 0.046, 48)
    rim(spool, black, 0, 0, z, 0.35, 0.024, 64)
    rim(spool, blade, 0, 0, z + sign * 0.019, 0.349, 0.005, 64)
    for (let i = 0; i < 6; i++) {
      const a = (turn * i) / 6
      box(spool, black, 0.219 * Math.cos(a), 0.219 * Math.sin(a), z, 0.248, 0.063, 0.029).rotation.z = a
    }
    mark(spool, flange, 'flange' + sign)
  }
  // A slide bearing wraps the parallel X guides behind the hot end.
  const shoe = child(bridge)
  box(shoe, black, 0, 1.035, -0.229, 0.438, 0.23, 0.112, 0.017)
  box(shoe, steel, 0, 1.169, -0.229, 0.452, 0.053, 0.209, 0.012)
  box(shoe, graphite, 0, 1.188, -0.229, 0.327, 0.035, 0.16, 0.01)
  for (const x of [-0.16, 0.16]) {
    round(shoe, steel, x, 1.008, -0.15, 0.019, 0.466, 14)
    round(shoe, black, x, 1.23, -0.15, 0.027, 0.035, 16)
    round(shoe, cavity, x, 1.248, -0.15, 0.011, 0.003, 6)
  }
  const head = child(group)
  box(head, grey, 0, 0.633, -0.133, 0.392, 0.306, 0.079, 0.011)
  box(head, black, 0, 0.623, -0.017, 0.411, 0.403, 0.256, 0.024)
  box(head, ivory, 0, 0.629, 0.025, 0.423, 0.389, 0.24, 0.026)
  box(head, black, 0, 0.831, 0.026, 0.338, 0.028, 0.181, 0.009)
  // Vents and datum line on the top plate.
  for (let i = 0; i < 5; i++) box(head, grey, 0.088 + i * 0.014, 0.845, 0.026, 0.006, 0.003, 0.1)
  box(head, orange, -0.121, 0.846, 0.026, 0.048, 0.004, 0.115)
  round(head, steel, 0, 0.866, 0, 0.052, 0.045, 6)
  round(head, black, 0, 0.89, 0, 0.043, 0.039, 24)
  round(head, plastic, 0, 0.914, 0, 0.048, 0.018, 24)
  round(head, cavity, 0, 0.926, 0, 0.03, 0.008, 20)
  // Front fan, including its body, inlet lip, pitched rotor and centre bearing.
  const fan = head.children.length
  disk(head, black, 0, 0.628, 0.146, 0.164, 0.015, 56)
  disk(head, cavity, 0, 0.628, 0.155, 0.145, 0.007, 56)
  rim(head, blade, 0, 0.628, 0.157, 0.15, 0.007)
  const rotor = child(group, 0, 0.628, 0.165)
  for (let i = 0; i < 9; i++) {
    const a = (turn * i) / 9
    box(rotor, blade, 0.093 * Math.cos(a), 0.093 * Math.sin(a), 0, 0.098, 0.041, 0.008).rotation.set(
      0.27,
      0,
      a + 0.31,
      'ZXY',
    )
  }
  disk(head, black, 0, 0.628, 0.174, 0.063, 0.026, 40)
  disk(head, orange, 0, 0.628, 0.189, 0.034, 0.005, 32)
  mark(head, fan, 'fan')
  for (const x of [-0.166, 0.166]) for (const h of [0.481, 0.775]) fastener(head, x, h, 0.145)
  // Heater cartridge, radiating fins and the break between steel and brass.
  const heater = head.children.length
  round(head, black, 0, 0.4, 0, 0.097, 0.061, 32)
  round(head, blade, 0, 0.332, 0, 0.059, 0.172)
  for (let i = 0; i < 6; i++) round(head, steel, 0, 0.26 + i * 0.023, 0, 0.084, 0.013)
  round(head, copper, 0, 0.23, 0, 0.039, 0.041)
  box(head, steel, 0, 0.178, 0, 0.18, 0.082, 0.135, 0.008)
  box(head, black, 0, 0.177, 0, 0.185, 0.067, 0.14, 0.006)
  fastener(head, -0.056, 0.176, 0.071)
  fastener(head, 0.056, 0.176, 0.071)
  box(head, orange, 0, 0.177, 0.071, 0.047, 0.009, 0.004)
  round(head, copper, 0, 0.126, 0, 0.038, 0.027)
  round(head, brass, 0, 0.112, 0, 0.051, 0.011)
  round(head, brass, 0, 0.09, 0, 0.062, 0.035, 6)
  round(head, brass, 0, 0.069, 0, 0.052, 0.01)
  mark(head, heater, 'heater')
  // Smooth tapered circular die or the wide rectangular ribbon shoe.
  const dies = new Map()
  for (const [name, radius] of Object.entries(nozzles)) {
    const die = child(group)
    round(die, brass, 0, 0.037, 0, radius, 0.055, sides, 0.05)
    round(die, brass, 0, 0.006, 0, radius, 0.009)
    round(die, plastic, 0, 0.001, 0, radius * 0.81, 0.003)
    dies.set(name, die)
  }
  const ribbon = child(group)
  box(ribbon, brass, 0, 0.035, 0, 0.109, 0.066, 0.042, 0.006)
  box(ribbon, plastic, 0, 0.002, 0, 0.093, 0.003, 0.019)
  dies.set('Ribbon', ribbon)
  for (const unit of [fixed, panel, portal, bridge, head, rotor, shoe, spool]) weld(unit)
  const flex = feedLine(model, plastic, detail.full ? 12 : 8)
  // Route from the actual attachment points even when the spool and
  // printhead are travelling separately during assembly.
  function connectFeed() {
    flex(spool.position.x + portal.position.x, spool.position.y + portal.position.y + 0.313,
      spool.position.z + portal.position.z, group.position.x, group.position.y + 0.929, group.position.z)
  }
  if (components) Object.assign(components, {
    fixed, portal, bridge, shoe, spool, panel, encoder, housing: head, rotor, dies: [...dies.values()], connectFeed,
  })
  const feed = spoolFeed()
  let tool, color
  return (shot, point) => {
    if (color !== shot.color) {
      color = shot.color
      plastic.color.set(materialInk(color))
      thread.color.copy(plastic.color).multiplyScalar(0.77)
    }
    if (tool !== shot.tool) {
      tool = shot.tool
      const active = dies.get(tool) || dies.get('0.4 mm')
      for (const die of dies.values()) die.visible = die === active
    }
    const elapsed = shot.seconds ?? point.time
    rotor.rotation.z = -elapsed * 5.4
    spool.rotation.z = -feed(shot, point) * 0.24
    portal.position.z = point.z
    bridge.position.y = group.position.y - lifted
    shoe.position.x = point.x
    connectFeed()
  }
}
