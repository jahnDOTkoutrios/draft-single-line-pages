import { materialInk } from './ink-color.js'
import * as T from './vendor.js?v=6'
import { machines } from './machines.js'

// The fabric stays tensioned in the frame. The column rolls fore and aft
// while the needle carriage travels along the horizontal arm.
export function sewing({ model, bed, group, detail, plaque, components }) {
  const side = Math.max(16, Math.min(detail.full ? 60 : 18, Math.round(detail.sides / 2)))
  const finish = (color, metalness = 0.08, roughness = 0.36) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  // Powder-coated casings and dark anodised controls keep the active
  // spool, thread and stitch indicator as the only chromatic parts.
  const enamel = finish(0xd0d2d3, 0.07, 0.54)
  const edges = finish(0xa6a9ac, 0.28, 0.42)
  const black = finish(0x1b1e23, 0.21, 0.42)
  const graphite = finish(0x34363a, 0.35, 0.3)
  const nickel = finish(0xc5c8ca, 0.7, 0.21)
  const chrome = finish(0xe2e4e6, 0.78, 0.2)
  const thread = finish(0x005fff, 0.02, 0.58)

  function assembly(parent, x = 0, y = 0, z = 0) {
    const body = new T.Group()
    body.position.set(x, y, z)
    parent.add(body)
    return body
  }
  function part(parent, geometry, material, x = 0, y = 0, z = 0) {
    const piece = new T.Mesh(geometry, material)
    geometry.userData.refined = true
    piece.position.set(x, y, z)
    piece.castShadow = piece.receiveShadow = true
    parent.add(piece)
    return piece
  }

  // Pack rigid parts by finish. Each moving assembly remains independent,
  // while all the little rings, screws and vents take only a few draw calls.
  function mark(parent, first, key) {
    for (const node of parent.children.slice(first)) if (node.isMesh) node.userData.assemblyKey = key
  }
  function pack(parent) {
    const materials = new Map()
    for (const mesh of parent.children) {
      if (!mesh.isMesh) continue
      if (!materials.has(mesh.material))
        materials.set(mesh.material, { coords: [], normals: [], indices: [], ranges: [] })
      const { coords, normals, indices, ranges } = materials.get(mesh.material)
      const g = mesh.geometry
      mesh.updateMatrix()
      g.applyMatrix4(mesh.matrix)
      const { position, normal } = g.attributes
      const start = coords.length / 3
      // Share vertices along rolled edges. Averaging the incident faces
      // keeps the enamel continuous across the long front and corner radii.
      const seen = g.index ? null : new Map()
      const rolled = g.type === 'ExtrudeGeometry' && g.parameters.options.bevelSegments > 1
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i)
        const nx = normal.getX(i),
          ny = normal.getY(i),
          nz = normal.getZ(i)
        if (seen) {
          const key = (rolled ? [x, y, z] : [x, y, z, nx, ny, nz]).join(',')
          const index = seen.get(key)
          if (index !== undefined) {
            if (rolled) {
              normals[index * 3] += nx
              normals[index * 3 + 1] += ny
              normals[index * 3 + 2] += nz
            }
            indices.push(index)
            continue
          }
          seen.set(key, coords.length / 3)
          indices.push(coords.length / 3)
        }
        coords.push(x, y, z)
        normals.push(nx, ny, nz)
      }
      if (g.index) for (const n of g.index.array) indices.push(n + start)
      const key = mesh.userData.assemblyKey
      if (key) ranges.push([key, start, coords.length / 3])
      g.dispose()
    }
    for (const child of [...parent.children]) if (child.isMesh) parent.remove(child)
    for (const [paint, { coords, normals, indices, ranges }] of materials) {
      const shape = new T.BufferGeometry()
      shape.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
      shape.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
      shape.normalizeNormals()
      shape.setIndex(indices)
      const mesh = part(parent, shape, paint)
      if (ranges.length) mesh.userData.assemblyRanges = ranges
    }
  }
  const box = (root, paint, x, y, z, w, h, d, r = 0) =>
    part(root, r ? new T.RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), paint, x, y, z)
  function pin(root, paint, x, y, z, r, h, axis = 'y', sides = side, small = r) {
    const piece = part(root, new T.CylinderGeometry(r, small, h, sides), paint, x, y, z)
    if (axis === 'x') piece.rotation.z = -Math.PI / 2
    if (axis === 'z') piece.rotation.x = Math.PI / 2
    return piece
  }
  const ring = (root, paint, x, y, z, r, b) => part(root, new T.TorusGeometry(r, b, 6, side), paint, x, y, z)
  const cable = (root, paint, points, r, n = 18) =>
    part(
      root,
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), n, r, 6, false),
      paint,
    )

  const half = bed.width * 0.5
  const depth = bed.depth * 0.5
  const right = half + 0.35
  const steel = finish(0x969a9e, 0.61, 0.31)
  const slate = finish(0x50545a, 0.54, 0.34)
  const spareDark = finish(0x28292b, 0.02, 0.64)
  const spareLight = finish(0x96989a, 0.02, 0.64)
  const base = assembly(model)
  const curves = detail.full ? 14 : 9
  function casting(root, paint, outline, x, y, z, d, r, horizontal = false, segments = curves) {
    const geometry = new T.ExtrudeGeometry(outline, {
      depth: d,
      curveSegments: segments,
      bevelThickness: r,
      bevelSize: r,
      bevelSegments: r > 0.025 ? (detail.full ? 6 : 4) : detail.full ? 3 : 1,
      bevelEnabled: r > 0,
    })
    const cast = part(root, geometry, paint, x, y, z)
    if (horizontal) cast.rotation.x = -Math.PI / 2
    return cast
  }
  function outline(x, z, r) {
    const s = new T.Shape()
    s.moveTo(-x + r, -z)
    s.lineTo(x - r, -z)
    s.absarc(x - r, -z + r, r, -Math.PI / 2, 0, false)
    s.lineTo(x, z - r)
    s.absarc(x - r, z - r, r, 0, Math.PI / 2, false)
    s.lineTo(-x + r, z)
    s.absarc(-x + r, z - r, r, Math.PI / 2, Math.PI, false)
    s.lineTo(-x, -z + r)
    s.absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5, false)
    s.closePath()
    return s
  }
  // The drive is on the right, with a low tray for spare bobbins opposite.
  // A graphite reveal runs all the way around the two halves of the plinth.
  const skirt = (a) => outline(half + 0.615 - a, depth + 0.45 - a, 0.39 - a)
  casting(base, black, skirt(0.13), 0, 0.024, 0, 0.056, 0.015, true)
  casting(base, graphite, skirt(0.058), 0, 0.095, 0, 0.024, 0.019, true)
  casting(base, enamel, skirt(0.053), 0, 0.175, 0, 0.089, 0.053, true)
  for (const s of [-1, 1])
    for (const q of [-1, 1]) pin(base, graphite, s * (half + 0.26), 0.017, q * (depth + 0.15), 0.085, 0.034)
  const track = bed.depth + 0.29
  const plate = base.children.length
  box(base, edges, right, 0.312, -0.14, 0.36, 0.025, track, 0.012)
  mark(base, plate, 'plate')
  for (const sign of [-1, 1]) {
    const x = right + sign * 0.102
    const runner = base.children.length
    box(base, graphite, x, 0.322, -0.14, 0.063, 0.016, track - 0.055)
    pin(base, nickel, x, 0.33, -0.14, 0.019, track - 0.11, 'z')
    for (const z of [-depth - 0.245, depth - 0.035]) box(base, graphite, x, 0.337, z, 0.065, 0.037, 0.063, 0.01)
    mark(base, runner, 'runner' + sign)
  }
  // Nested steel tension rings sit in a shallow seat.
  const frame = assembly(base, 0, 0.317, 0)
  const border = (m) => outline(half + m, depth + m, 0.18 + m)
  function hoop(paint, a, b, h, r) {
    const path = border(b)
    path.holes.push(border(a))
    casting(frame, paint, path, 0, 0, 0, h, r, true, 4)
  }
  hoop(black, -0.016, 0.134, 0.045, 0.003)
  const inner = frame.children.length
  hoop(steel, -0.009, 0.066, 0.059, 0.006)
  mark(frame, inner, 'inner')
  const outer = frame.children.length
  hoop(slate, 0.084, 0.124, 0.057, 0.006)
  mark(frame, outer, 'outer')
  const lock = -half - 0.158
  const clamp = frame.children.length
  for (const z of [-0.092, 0.092]) {
    box(frame, nickel, lock, 0.038, z, 0.14, 0.054, 0.047, 0.009)
    pin(frame, graphite, lock + 0.035, 0.066, z, 0.012, 0.006)
  }
  pin(frame, nickel, lock - 0.025, 0.037, 0, 0.013, 0.31, 'z')
  pin(frame, nickel, lock - 0.025, 0.037, 0.155, 0.037, 0.063, 'z')
  pin(frame, black, lock - 0.025, 0.037, 0.188, 0.021, 0.005, 'z')
  mark(frame, clamp, 'clamp')
  pack(frame)
  // Two recessed buttons and a needle-up indicator on the front lip.
  const buttons = base.children.length
  for (const [x, r, paint] of [
    [half + 0.195, 0.07, graphite],
    [half - 0.004, 0.048, enamel],
  ]) {
    pin(base, edges, x, 0.318, depth + 0.267, r + 0.011, 0.012)
    pin(base, paint, x, 0.332, depth + 0.267, r, 0.026)
  }
  box(base, chrome, half + 0.195, 0.347, depth + 0.267, 0.007, 0.004, 0.06)
  pin(base, black, half - 0.16, 0.32, depth + 0.267, 0.022, 0.012)
  mark(base, buttons, 'buttons')
  pack(base)
  plaque?.({
    parent: base,
    x: -half + 0.23,
    y: 0.211,
    z: depth + 0.451,
    width: 0.75,
    height: 0.104,
    machine: 'sewing',
    dark: false,
  })

  // Long-arm casting. The column rides on two short slide bearings. Its
  // open left end leaves the other side of the hoop completely accessible.
  const arm = assembly(model)
  const bearing = arm.children.length
  box(arm, black, right, 0.368, 0, 0.404, 0.058, 0.462, 0.02)
  box(arm, graphite, right, 0.405, 0, 0.425, 0.046, 0.483, 0.021)
  mark(arm, bearing, 'bearing')
  const cap = half + 0.481,
    tip = -half - 0.104
  const curve = new T.Shape()
  curve.moveTo(tip + 0.116, 0.953)
  curve.lineTo(half - 0.11, 0.953)
  curve.bezierCurveTo(half + 0.236, 0.953, half + 0.224, 0.667, half + 0.216, 0.537)
  curve.quadraticCurveTo(half + 0.216, 0.463, half + 0.264, 0.463)
  curve.lineTo(cap - 0.038, 0.463)
  curve.quadraticCurveTo(cap + 0.006, 0.463, cap + 0.006, 0.513)
  curve.lineTo(cap + 0.013, 0.968)
  curve.bezierCurveTo(cap + 0.013, 1.22, cap - 0.045, 1.276, half + 0.14, 1.276)
  curve.lineTo(tip + 0.139, 1.276)
  curve.bezierCurveTo(tip + 0.036, 1.276, tip, 1.222, tip, 1.111)
  curve.quadraticCurveTo(tip, 0.953, tip + 0.116, 0.953)
  curve.closePath()
  casting(arm, enamel, curve, 0, 0, -0.132, 0.264, 0.063)
  // The inset belt sits just behind the front linear guide.
  const belt = arm.children.length
  box(arm, edges, 0.02, 1.056, 0.196, bed.width + 0.094, 0.082, 0.01, 0.005)
  box(arm, black, 0.02, 1.061, 0.203, bed.width + 0.08, 0.043, 0.007)
  mark(arm, belt, 'belt')
  const guide = arm.children.length
  pin(arm, nickel, 0.02, 1.056, 0.217, 0.015, bed.width + 0.081, 'x')
  for (const x of [-half + 0.009, half + 0.031]) {
    box(arm, graphite, x, 1.056, 0.21, 0.046, 0.073, 0.042, 0.01)
    pin(arm, black, x, 1.056, 0.234, 0.008, 0.005, 'z')
  }
  mark(arm, guide, 'guide')
  // Decorative stitch index and a five-position mechanical selector.
  const selector = assembly(arm, right, 1.081, 0.202)
  pin(selector, black, 0, 0, 0.009, 0.121, 0.023, 'z')
  pin(selector, graphite, 0, 0, 0.042, 0.112, 0.053, 'z')
  pin(selector, nickel, 0, 0, 0.072, 0.088, 0.012, 'z')
  box(selector, black, 0, 0.059, 0.08, 0.011, 0.042, 0.006)
  pin(selector, thread, 0, 0, 0.08, 0.021, 0.005, 'z')
  pack(selector)
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.59
    const tick = box(
      arm,
      black,
      right + Math.sin(a) * 0.144,
      1.081 + Math.cos(a) * 0.144,
      0.196,
      0.009,
      0.024,
      0.005,
    )
    tick.rotation.z = -a
  }
  for (let i = 0; i < 8; i++) {
    const mark = box(arm, black, right - 0.109 + i * 0.031, 0.813, 0.196, 0.045, 0.009, 0.006)
    mark.rotation.z = i % 2 ? -0.83 : 0.83
  }
  for (let i = 0; i < 5; i++) box(arm, edges, right - 0.069 + i * 0.035, 0.612, 0.196, 0.012, 0.126, 0.005)
  const wheel = assembly(arm, half + 0.556, 1.039, 0)
  pin(wheel, black, 0, 0, 0, 0.169, 0.034, 'x')
  pin(wheel, graphite, 0.022, 0, 0, 0.161, 0.044, 'x')
  const hub = wheel.children.length
  pin(wheel, steel, 0.047, 0, 0, 0.127, 0.013, 'x')
  pin(wheel, nickel, 0.055, 0, 0, 0.036, 0.006, 'x')
  box(wheel, black, 0.055, 0.094, 0, 0.005, 0.041, 0.013)
  mark(wheel, hub, 'hub')
  pack(wheel)
  pack(arm)

  // A separate slim shuttle hugs the front of the cantilever. Its curved
  // cover conceals the slide, leaving the presser and needle fully exposed.
  const body = assembly(model)
  const shuttle = body.children.length
  box(body, graphite, 0, 0.76, -0.157, 0.327, 0.201, 0.102, 0.018)
  box(body, graphite, 0, 0.836, -0.127, 0.356, 0.303, 0.115, 0.019)
  mark(body, shuttle, 'shuttle')
  const shell = new T.Shape()
  shell.moveTo(-0.074, 0.304)
  shell.quadraticCurveTo(-0.118, 0.304, -0.118, 0.367)
  shell.lineTo(-0.15, 0.84)
  shell.bezierCurveTo(-0.154, 0.955, -0.13, 0.984, -0.033, 0.984)
  shell.lineTo(0.058, 0.984)
  shell.bezierCurveTo(0.138, 0.984, 0.15, 0.944, 0.15, 0.858)
  shell.lineTo(0.104, 0.387)
  shell.quadraticCurveTo(0.096, 0.304, 0.062, 0.304)
  shell.closePath()
  casting(body, enamel, shell, 0, 0, -0.096, 0.163, 0.039)
  box(body, graphite, -0.011, 0.272, -0.012, 0.209, 0.03, 0.173, 0.013)
  pin(body, black, 0, 0.25, 0, 0.045, 0.035)
  pin(body, nickel, 0, 0.232, 0, 0.04, 0.01)
  pin(body, black, 0, 0.227, 0, 0.022, 0.005)
  box(body, black, -0.079, 0.61, 0.108, 0.029, 0.242, 0.007, 0.003)
  pin(body, graphite, 0.039, 0.439, 0.118, 0.053, 0.031, 'z')
  pin(body, nickel, 0.039, 0.439, 0.137, 0.063, 0.009, 'z')
  pin(body, black, 0.039, 0.439, 0.154, 0.052, 0.027, 'z')
  pin(body, nickel, 0.039, 0.439, 0.17, 0.028, 0.007, 'z')
  pin(body, graphite, 0.038, 0.825, 0.11, 0.056, 0.016, 'z')
  pin(body, nickel, 0.038, 0.825, 0.12, 0.021, 0.005, 'z')
  box(body, nickel, -0.119, 1.034, 0.041, 0.018, 0.167, 0.016)
  ring(body, nickel, -0.119, 1.123, 0.041, 0.018, 0.005)

  // The active spool feeds through an eye, down to the tensioner and
  // back through the moving lever. Two ready-wound bobbins park to the left.
  function reel(parent, x, y, z, r, h, paint) {
    const reel = assembly(parent, x, y, z)
    pin(reel, black, 0, 0.011, 0, r + 0.011, 0.022)
    pin(reel, nickel, 0, h * 0.5 + 0.026, 0, 0.016, h + 0.082)
    for (const y of [0.029, h + 0.036]) pin(reel, enamel, 0, y, 0, r, 0.014)
    const profile = []
    for (let i = 0; i <= 16; i++) profile.push(new T.Vector2(r * (i % 2 ? 0.91 : 0.88), 0.032 + (h * i) / 16))
    part(reel, new T.LatheGeometry(profile, side), paint)
    pin(reel, paint, 0, h + 0.044, 0, r * 0.79, 0.004)
    pin(reel, enamel, 0, h + 0.048, 0, r * 0.39, 0.006)
    box(reel, edges, 0, h + 0.047, r * 0.57, 0.007, 0.004, r * 0.32)
    pack(reel)
    return reel
  }
  const spool = reel(body, 0.024, 1.022, -0.026, 0.108, 0.219, thread)
  const dark = reel(base, -half - 0.368, 0.317, -depth * 0.47, 0.124, 0.143, spareDark)
  const light = reel(base, -half - 0.368, 0.317, -depth * 0.47 + 0.296, 0.124, 0.143, spareLight)
  cable(
    body,
    thread,
    [
      [0.02, 1.181, 0.071],
      [-0.119, 1.123, 0.041],
      [-0.119, 1.055, 0.084],
      [-0.069, 0.992, 0.136],
      [0.09, 0.553, 0.129],
      [0.093, 0.439, 0.126],
      [0.054, 0.39, 0.126],
      [-0.008, 0.41, 0.126],
    ],
    0.0042,
    30,
  )
  const lever = assembly(body, -0.079, 0.61, 0.128)
  pin(lever, nickel, 0, 0, 0, 0.011, 0.06, 'z')
  ring(lever, chrome, 0, 0, 0.033, 0.014, 0.004)
  pin(body, nickel, -0.079, 0.277, 0.106, 0.007, 0.038, 'z')
  ring(body, chrome, -0.079, 0.268, 0.124, 0.011, 0.003).rotation.x = 0.94
  pack(lever)
  pack(body)

  // Needle and its clamp travel independently of the cast shell. An open
  // eye in the blade and a continuous strand stay visible in the macro view.
  const bar = assembly(group)
  pin(bar, nickel, 0, 0.217, 0, 0.017, 0.238)
  pin(bar, graphite, 0, 0.117, 0, 0.031, 0.044)
  pin(bar, chrome, 0, 0.094, 0, 0.022, 0.009)
  pin(bar, nickel, 0.033, 0.118, 0, 0.011, 0.041, 'x')
  pin(bar, graphite, 0.058, 0.118, 0, 0.021, 0.022, 'x')
  pin(bar, nickel, 0.07, 0.118, 0, 0.014, 0.004, 'x')
  box(bar, black, 0.073, 0.118, 0, 0.003, 0.022, 0.004)
  pin(bar, chrome, 0, 0.069, 0, 0.0068, 0.066, 'y', side, 0.005)
  pin(bar, chrome, 0, 0.011, 0, 0.005, 0.022, 'y', side, 0.00032)
  for (const sign of [-1, 1]) pin(bar, chrome, sign * 0.0036, 0.029, 0, 0.00185, 0.015, 'y', 10)
  cable(
    bar,
    thread,
    [
      [0, 0.03, 0.005],
      [0, 0.029, -0.008],
      [0.0005, 0.024, -0.009],
      [0.0005, 0.015, -0.005],
    ],
    0.0019,
    8,
  )
  ring(bar, chrome, -0.013, 0.09, 0.019, 0.008, 0.002)
  pack(bar)
  const presser = assembly(body)
  pin(presser, nickel, 0, 0.179, -0.071, 0.015, 0.29)
  box(presser, graphite, 0, 0.058, -0.068, 0.047, 0.061, 0.041, 0.009)
  pin(presser, chrome, 0, 0.061, -0.068, 0.012, 0.057, 'x')
  box(presser, nickel, 0, 0.029, -0.055, 0.026, 0.035, 0.054, 0.006)
  pack(presser)
  const feet = []
  for (const [opening, thickness, closed] of [
    [0.031, 0.006, false],
    [0.021, 0.004, true],
    [0.049, 0.006, false],
    [0.037, 0.005, true],
    [0.06, 0.009, false],
  ]) {
    const foot = assembly(presser)
    const points = []
    // Broad feet have upturned toes, leaving the new stitches visible.
    for (let i = 0; i <= 14; i++) {
      const a = (i * Math.PI) / 14
      points.push([opening * Math.cos(a), thickness + 0.004, -0.043 * Math.sin(a)])
    }
    if (closed) {
      for (let i = 1; i <= 14; i++) {
        const a = (i * Math.PI) / 14
        points.push([-opening * Math.cos(a), thickness + 0.004, 0.031 * Math.sin(a)])
      }
    } else {
      points.unshift([opening, 0.029, 0.044], [opening, thickness + 0.004, 0.026])
      points.push([-opening, thickness + 0.004, 0.026], [-opening, 0.029, 0.044])
    }
    cable(foot, chrome, points, thickness, closed ? 32 : 24)
    feet.push(foot)
  }

  // A straight run between thread guides scales along its own axis. This
  // keeps both ends attached to the moving take-up lever without reallocating.
  const axis = new T.Vector3(0, 1, 0)
  const direction = new T.Vector3()
  function run(radius) {
    const strand = pin(body, thread, 0, 0, 0, radius, 1, 'y', 8)
    return (x, y, z, u, v, w) => {
      direction.set(u - x, v - y, w - z)
      strand.position.set((x + u) / 2, (y + v) / 2, (z + w) / 2)
      strand.scale.y = direction.length()
      strand.quaternion.setFromUnitVectors(axis, direction.normalize())
    }
  }
  const fromDisc = run(0.0034),
    toGuide = run(0.0034),
    toClamp = run(0.0034),
    toEye = run(0.0021),
    tail = run(0.002)
  if (components) Object.assign(components, {
    base, frame, arm, body, selector, wheel, spool, bobbins: [dark, light], presser, feet,
  })
  let lastTool
  return (shot, point) => {
    body.position.set(point.x, 0.326, point.z)
    arm.position.z = point.z - 0.368
    const h = point.h,
      t = point.time ?? shot.seconds ?? 0
    if (lastTool !== shot.tool) {
      const index = Math.max(0, machines.sewing.tools.indexOf(shot.tool))
      lastTool = shot.tool
      selector.rotation.z = (2 - index) * 0.59
      for (let i = 0; i < feet.length; i++) feet[i].visible = i === index
    }
    thread.color.set(materialInk(shot.color))
    // The presser bears on the cloth when the needle pierces it, then
    // hops clear as the gantry advances. The wheel turns once per stitch.
    // At park the wider satin foot needs extra clearance over the hoop.
    const clearance = Math.max(0, Math.abs(point.x) - half + 0.094)
    presser.position.y = Math.min(0.062, Math.max(0, h - 0.05 + clearance) * 1.95)
    const stroke = Math.min(1, Math.max(0, (h + 0.014) / 0.089))
    const takeUp = 0.695 - 0.17 * stroke
    lever.position.y = takeUp
    wheel.rotation.x = (point.ink ? -1 : 1) * Math.acos(2 * stroke - 1)
    spool.rotation.y = -t * 1.17
    fromDisc(-0.008, 0.41, 0.126, -0.079, takeUp, 0.161)
    toGuide(-0.079, takeUp, 0.161, -0.079, 0.268, 0.124)
    toClamp(-0.079, 0.268, 0.124, -0.013, h + 0.09, 0.02)
    toEye(-0.013, h + 0.09, 0.02, 0, h + 0.03, 0.005)
    tail(0.0005, h + 0.015, -0.005, 0, Math.min(h, 0), -0.002)
  }
}
