import * as T from './vendor.js?v=6'

const turn = Math.PI * 2

// Batch fixed parts of a mechanism by finish. The bridge, quill and spindle
// retain independent transforms without a draw call for every socket screw.
function assembly(parent, name) {
  const part = new T.Group()
  part.name = name
  parent.add(part)
  const batches = new Map()
  let section
  function add(shape, finish, x = 0, y = 0, z = 0) {
    if (!batches.has(finish)) batches.set(finish, { pos: [], norm: [], ids: [], ranges: [] })
    const { pos, norm, ids, ranges } = batches.get(finish)
    const start = pos.length / 3
    const { position, normal } = shape.attributes
    for (let i = 0; i < position.count; i++) {
      pos.push(position.getX(i) + x, position.getY(i) + y, position.getZ(i) + z)
      norm.push(normal.getX(i), normal.getY(i), normal.getZ(i))
    }
    const indices = shape.index?.array
    for (let i = 0; i < (indices?.length || position.count); i++) ids.push(start + (indices ? indices[i] : i))
    // Preserve vertex spans for the live exploded view without splitting batches.
    if (section) ranges.push([section, start, start + position.count])
    shape.dispose()
  }
  function finish() {
    for (const [surface, { pos, norm, ids, ranges }] of batches) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geometry.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
      geometry.setIndex(ids)
      geometry.userData.refined = true
      const mesh = new T.Mesh(geometry, surface)
      if (ranges.length) mesh.userData.assemblyRanges = ranges
      mesh.castShadow = mesh.receiveShadow = true
      part.add(mesh)
    }
    batches.clear()
    return part
  }
  return { add, finish, section(name) { section = name } }
}

// Each flute has a polished land, a relieved facet and a deeper chip gullet.
// Duplicate the vertices at their boundaries for sharp macro highlights.
function flute(body, lip, wall, radius, length, turns, count, steps, profile) {
  const outline = [
    [0, 1],
    [0.048, 1],
    [0.068, 0.982],
    [0.16, 0.961],
    [0.28, 0.93],
    [0.39, 0.87],
    [0.5, 0.72],
    [0.65, 0.54],
    [0.78, 0.49],
    [0.89, 0.57],
    [0.955, 0.77],
    [1, 1],
  ]
  const path = []
  for (let i = 0; i < steps; i++) path.push((i * length) / steps)
  path.push(length)
  for (const [height] of profile) if (height > 0 && height < length) path.push(height)
  path.sort((a, b) => a - b)
  const rows = [...new Set(path)]
  // Each pair of points is one section of the radius profile, from tip to shank.
  for (let blade = 0; blade < count; blade++) {
    for (const [first, last, paint] of [
      [0, 1, lip],
      [1, 5, lip],
      [5, 11, wall],
    ]) {
      const pos = [],
        ids = []
      const stride = last - first + 1
      for (const [j, y] of rows.entries()) {
        const next = profile.findIndex((p) => p[0] >= y)
        const [low, r0] = profile[Math.max(0, next - 1)]
        const [high, r1] = profile[next]
        const width = radius * (r0 + ((r1 - r0) * (y - low)) / (high - low || 1))
        const rotation = turn * (blade / count + (y / length) * turns)
        for (let i = first; i <= last; i++) {
          const [a, k] = outline[i]
          const t = rotation + (turn * a) / count
          pos.push(Math.sin(t) * width * k, y, Math.cos(t) * width * k)
          if (i < last && j < rows.length - 1) {
            const p = j * stride + i - first
            ids.push(p, p + 1, p + stride, p + 1, p + stride + 1, p + stride)
          }
        }
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      g.setIndex(ids)
      g.computeVertexNormals()
      body.add(g, paint)
    }
  }
}

export function drill({ model, bed, group, detail, plaque, components }) {
  const finish = (color, metalness = 0.1, roughness = 0.38) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const alloy = finish(0xc9ccd1, 0.53, 0.32)
  const casing = finish(0xd8d7ce, 0.2, 0.46)
  const steel = finish(0xd4d8de, 0.79, 0.24)
  const machined = finish(0x899097, 0.72, 0.26)
  const carbon = finish(0x25272b, 0.35, 0.37)
  const rubber = finish(0x101217, 0.04, 0.58)
  const collar = finish(0x1e2228, 0.57, 0.32)
  const carbide = finish(0xe4e1d7, 0.76, 0.18)
  const ground = finish(0x686f79, 0.62, 0.24)
  const sockets = detail.full ? 16 : 12
  const sides = Math.min(detail.sides, detail.full ? 64 : 36)
  const bevel = detail.bevel > 0 ? 1 : 0
  const box = (body, m, x, y, z, w, h, d, r = 0) => {
    body.add(
      r && bevel ? new T.RoundedBoxGeometry(w, h, d, bevel, r) : new T.BoxGeometry(w, h, d),
      m,
      x,
      y,
      z,
    )
  }
  const cylinder = (body, m, x, y, z, r, h, n = sides, ax = 'y', top = r) => {
    const g = new T.CylinderGeometry(top, r, h, n)
    if (ax === 'x') g.rotateZ(-Math.PI / 2)
    if (ax === 'z') g.rotateX(Math.PI / 2)
    body.add(g, m, x, y, z)
  }
  const revolve = (body, m, profile, n = sides) =>
    body.add(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        n,
      ),
      m,
    )
  const screw = (body, x, y, z, r, axis = 'y') => {
    cylinder(body, machined, x, y, z, r, 0.009, sockets, axis)
    cylinder(
      body,
      rubber,
      x,
      y + (axis === 'y' ? 0.005 : 0),
      z + (axis === 'z' ? 0.005 : 0),
      r * 0.48,
      0.003,
      6,
      axis,
    )
  }

  const graphite = finish(0x414241, 0.28, 0.44)
  const signalOrange = finish(0xed591c, 0.03, 0.46)
  const stone = finish(0xb9b8ad, 0.12, 0.5)
  const sage = finish(0x54826b, 0.03, 0.46)
  const bedParts = assembly(model, 'Fixture')
  const rail = assembly(model, 'Drill_bridge')
  const half = bed.width * 0.5
  const reach = bed.depth * 0.5
  const width = bed.width + 1.23
  const depth = bed.depth + 0.9

  // Two stepped castings, clipped on all four corners. Dimensions specify
  // the outside edge, including the small rolled edge around the perimeter.
  function casting(body, m, x, y, z, w, h, d, cut, r = 0.012) {
    const a = w / 2 - r,
      b = d / 2 - r
    const path = new T.Shape(
      [
        [-a + cut, -b],
        [a - cut, -b],
        [a, -b + cut],
        [a, b - cut],
        [a - cut, b],
        [-a + cut, b],
        [-a, b - cut],
        [-a, -b + cut],
      ].map(([u, v]) => new T.Vector2(u, v)),
    )
    const g = new T.ExtrudeGeometry(path, {
      depth: h - 2 * r,
      bevelSegments: 1,
      bevelThickness: r,
      bevelSize: r,
    })
    body.add(g.rotateX(-Math.PI / 2), m, x, y - h / 2 + r, z)
  }

  bedParts.section('skid')
  casting(bedParts, rubber, 0, 0.033, 0, width - 0.13, 0.066, depth - 0.13, 0.16)
  bedParts.section('casting')
  casting(bedParts, graphite, 0, 0.139, 0, width, 0.183, depth, 0.16, 0.022)
  casting(bedParts, carbon, 0, 0.237, 0, width - 0.045, 0.023, depth - 0.045, 0.15, 0.007)
  for (let i = 0; i < 16; i++)
    box(bedParts, rubber, half - 0.39 + i * 0.046, 0.153, depth / 2, 0.017, 0.103, 0.004)
  const nameplate = plaque({
    parent: model,
    x: -half + 0.125,
    y: 0.153,
    z: depth / 2 + 0.001,
    width: 0.96,
    height: 0.15,
    machine: 'drill',
    dark: true,
  })
  if (nameplate) nameplate.userData.assemblyKey = 'casting'

  // Longitudinal aluminium T-slots terminate just behind the front lip.
  const table = bed.width + 0.424,
    slots = Math.round(table / 0.271),
    pitch = table / slots
  bedParts.section('table')
  box(bedParts, rubber, 0, 0.251, 0, table, 0.014, bed.depth + 0.604)
  for (let i = 0; i < slots; i++) {
    const x = (i + 0.5) * pitch - table / 2
    box(bedParts, machined, x, 0.26, 0, pitch - 0.065, 0.017, bed.depth + 0.604)
    // Keep the steel wear strip just proud of the alloy to avoid coincident faces.
    box(bedParts, alloy, x, 0.26875, 0, pitch - 0.025, 0.0135, bed.depth + 0.604)
    bedParts.add(new T.PlaneGeometry(0.009, bed.depth + 0.604).rotateX(-Math.PI / 2),
      steel, x - (pitch - 0.045) / 2, 0.276, 0)
  }
  // The cut surface supplies the top face, all the way down into the
  // pockets. Cap only the underside and edges of the 5 mm aluminium blank.
  bedParts.section(null)
  bedParts.add(new T.PlaneGeometry(bed.width, bed.depth).rotateX(Math.PI / 2), machined, 0, 0.276, 0)
  for (const sign of [-1, 1]) {
    bedParts.add(
      new T.PlaneGeometry(bed.width, 0.05).rotateY(sign > 0 ? 0 : Math.PI),
      alloy,
      0,
      0.301,
      sign * reach,
    )
    bedParts.add(
      new T.PlaneGeometry(bed.depth, 0.05).rotateY((sign * Math.PI) / 2),
      alloy,
      sign * half,
      0.301,
      0,
    )
  }
  for (const side of [-1, 1]) {
    const x = (half + 0.405) * side
    // Keep the Y ways above the recessed fixture.
    bedParts.section('way' + side)
    box(bedParts, carbon, x, 0.267, -0.02, 0.368, 0.044, bed.depth + 0.78, 0.016)
    bedParts.section('table')
    box(bedParts, graphite, 0, 0.26, side * (reach + 0.358), table, 0.03, 0.112, 0.007)
    // Captured Y ways, hardened runner and adjustable end stops.
    bedParts.section('way' + side)
    box(bedParts, graphite, x, 0.331, -0.14, 0.34, 0.098, bed.depth + 0.47, 0.016)
    box(bedParts, rubber, x, 0.382, -0.14, 0.256, 0.012, bed.depth + 0.44)
    box(bedParts, machined, x, 0.406, -0.14, 0.147, 0.05, bed.depth + 0.44)
    box(bedParts, steel, x, 0.431, -0.14, 0.106, 0.019, bed.depth + 0.44)
    for (const end of [-1, 1]) {
      const stopZ = (reach + 0.167) * end - 0.14
      bedParts.section('way' + side)
      box(bedParts, carbon, x, 0.424, stopZ, 0.317, 0.103, 0.141, 0.012)
      for (const row of [-1, 1]) screw(bedParts, x + row * 0.109, 0.476, stopZ, 0.027)
      bedParts.section('clamps' + end)
      const foot = (table / 2 - pitch) * side,
        z = (reach + 0.051) * end
      box(bedParts, machined, foot, 0.301, z + end * 0.095, 0.134, 0.05, 0.073, 0.005)
      cylinder(bedParts, steel, foot, 0.301, z + end * 0.031, 0.021, 0.05, sockets)
      box(bedParts, carbon, foot, 0.349, z, 0.167, 0.047, 0.263, 0.008)
      box(bedParts, machined, foot, 0.379, z, 0.12, 0.021, 0.229, 0.005)
      box(bedParts, rubber, foot, 0.391, z, 0.036, 0.004, 0.146)
      cylinder(bedParts, steel, foot, 0.398, z + end * 0.031, 0.048, 0.018, sockets)
      cylinder(bedParts, carbon, foot, 0.423, z + end * 0.031, 0.036, 0.033, 6)
      cylinder(bedParts, rubber, foot, 0.44, z + end * 0.031, 0.016, 0.002, 6)
    }
    // Broad sled and tapered cast uprights, with paired recessed bolts.
    rail.section('cheek' + side)
    casting(rail, carbon, x, 0.482, -0.289, 0.397, 0.106, 0.674, 0.06)
    const shape = new T.Shape(
      [
        [-0.563, 0.49],
        [0.016, 0.49],
        [0.016, 0.603],
        [-0.096, 1.016],
        [-0.147, 1.067],
        [-0.544, 1.067],
        [-0.59, 1.016],
        [-0.59, 0.528],
      ].map(([z, y]) => new T.Vector2(-z, y)),
    )
    const cheek = new T.ExtrudeGeometry(shape, {
      depth: 0.345,
      bevelSegments: 1,
      bevelThickness: 0.013,
      bevelSize: 0.013,
    })
    rail.add(cheek.rotateY(Math.PI / 2), graphite, x - 0.1725, 0, 0)
    box(rail, carbon, x, 1.082, -0.345, 0.306, 0.029, 0.352, 0.008)
    for (const sign of [-1, 1]) {
      screw(rail, x, 1.097, -0.345 + sign * 0.116, 0.032)
      cylinder(rail, carbon, x + side * 0.186, 0.787, -0.289 + sign * 0.158, 0.049, 0.009, sockets, 'x')
      cylinder(rail, machined, x + side * 0.193, 0.787, -0.289 + sign * 0.158, 0.032, 0.01, 6, 'x')
    }
    box(rail, rubber, x, 0.481, 0.049, 0.172, 0.037, 0.005)
    box(rail, collar, x - side * 0.05, 0.481, 0.052, 0.045, 0.02, 0.008)
  }
  // Orange stop switch with a stone-grey bezel. Recessed feed
  // keys balance the other side of the control strip.
  const stopX = half + 0.349,
    stopZ = reach + 0.267
  bedParts.section('stop')
  cylinder(bedParts, rubber, stopX, 0.301, stopZ, 0.163, 0.032, 40)
  cylinder(bedParts, stone, stopX, 0.329, stopZ, 0.157, 0.034, 40)
  cylinder(bedParts, carbon, stopX, 0.36, stopZ, 0.078, 0.057, 32)
  cylinder(bedParts, signalOrange, stopX, 0.398, stopZ, 0.088, 0.05, 40, 'y', 0.118)
  cylinder(bedParts, signalOrange, stopX, 0.446, stopZ, 0.118, 0.053, 40)
  cylinder(bedParts, signalOrange, stopX, 0.479, stopZ, 0.118, 0.014, 40, 'y', 0.103)
  bedParts.section('keys')
  for (let i = 0; i < 2; i++) {
    const x = -half - 0.288 - i * 0.158
    cylinder(bedParts, rubber, x, 0.306, stopZ, 0.067, 0.041, 24)
    cylinder(bedParts, i ? collar : sage, x, 0.338, stopZ, 0.05, 0.03, 24)
  }
  bedParts.finish()

  // Ribbed aluminium cross member and ground steel linear guides.
  const span = bed.width + 0.49
  rail.section('beam')
  box(rail, alloy, 0, 0.792, -0.418, span, 0.433, 0.331, 0.017)
  for (const offset of [-0.09, 0.09]) {
    box(rail, machined, 0, 1.01, -0.418 + offset, span, 0.005, 0.043)
    box(rail, carbon, 0, 1.014, -0.418 + offset, span, 0.005, 0.026)
  }
  rail.section('guides')
  for (const y of [0.672, 0.884]) {
    box(rail, machined, 0, y, -0.248, span, 0.072, 0.026)
    cylinder(rail, steel, 0, y, -0.213, 0.031, span, 24, 'x')
  }
  box(rail, carbon, 0, 0.78, -0.252, span, 0.072, 0.009)
  cylinder(rail, machined, 0, 0.78, -0.221, 0.023, span, 24, 'x')
  const bridge = rail.finish()

  // X slide and vertical leadscrew stay at a fixed height as the quill plunges.
  const back = assembly(model, 'Z_slide')
  box(back, carbon, 0, 0.876, -0.207, 0.462, 0.538, 0.117, 0.013)
  box(back, alloy, 0, 0.974, -0.237, 0.461, 0.389, 0.128, 0.012)
  for (const x of [-0.176, 0.176]) {
    cylinder(back, steel, x, 0.966, -0.143, 0.019, 0.443, sockets)
    for (const y of [0.744, 1.184]) {
      box(back, casing, x, y, -0.15, 0.079, 0.046, 0.1, 0.006)
      screw(back, x, y, -0.098, 0.013, 'z')
    }
  }
  back.section('drive')
  box(back, rubber, 0, 1.24, -0.23, 0.188, 0.181, 0.17, 0.009)
  box(back, machined, 0, 1.333, -0.23, 0.188, 0.024, 0.17, 0.006)
  cylinder(back, carbon, -0.139, 1.215, -0.26, 0.025, 0.113, sockets)
  cylinder(back, carbon, 0, 1.353, -0.23, 0.062, 0.025, sockets)
  cylinder(back, steel, 0, 1.372, -0.23, 0.024, 0.022, sockets)
  const carriage = back.finish()

  // Machined nose, fin stack, cast split clamp and vented cap.
  const housing = assembly(group, 'Quill')
  revolve(housing, steel, [
    [0, 0.291],
    [0.078, 0.291],
    [0.102, 0.314],
    [0.102, 0.385],
    [0.098, 0.391],
    [0, 0.391],
  ])
  cylinder(housing, carbon, 0, 0.37, 0, 0.12, 0.077)
  cylinder(housing, machined, 0, 0.592, 0, 0.141, 0.403)
  cylinder(housing, carbon, 0, 0.419, 0, 0.149, 0.032)
  for (let i = 0; i < 3; i++) cylinder(housing, carbon, 0, 0.453 + 0.019 * i, 0, 0.146, 0.008)
  box(housing, alloy, 0, 0.57, -0.069, 0.403, 0.148, 0.156, 0.014)
  cylinder(housing, alloy, 0, 0.57, 0, 0.166, 0.148)
  for (const s of [-1, 1]) {
    box(housing, alloy, s * 0.041, 0.57, 0.157, 0.075, 0.148, 0.067, 0.007)
    box(housing, machined, s * 0.174, 0.57, -0.11, 0.071, 0.15, 0.084, 0.005)
    screw(housing, s * 0.174, 0.57, -0.067, 0.014, 'z')
  }
  cylinder(housing, carbon, 0, 0.57, 0.16, 0.015, 0.187, 14, 'x')
  cylinder(housing, steel, 0.094, 0.57, 0.16, 0.023, 0.018, 6, 'x')
  cylinder(housing, carbon, 0, 0.74, 0, 0.148, 0.172)
  cylinder(housing, collar, 0, 0.795, 0, 0.152, 0.058)
  housing.section('cap')
  revolve(housing, alloy, [
    [0, 0.823],
    [0.147, 0.823],
    [0.152, 0.831],
    [0.152, 0.906],
    [0.145, 0.92],
    [0.134, 0.925],
    [0, 0.925],
  ])
  cylinder(housing, carbon, 0, 0.926, 0, 0.115, 0.008)
  cylinder(housing, collar, 0, 0.93, 0, 0.099, 0.009)
  for (let i = -2; i <= 2; i++) box(housing, rubber, 0, 0.935, i * 0.031, 0.13 - i * i * 0.011, 0.004, 0.014)
  // Power lead bends over the rear controller. Its far end runs into the
  // vertical channel throughout the full range of the milling stroke.
  const cable = [
    [-0.095, 0.91, -0.054],
    [-0.103, 1.021, -0.077],
    [-0.122, 1.053, -0.168],
    [-0.139, 1.027, -0.241],
    [-0.139, 0.78, -0.26],
  ]
  housing.add(
    new T.TubeGeometry(new T.CatmullRomCurve3(cable.map((p) => new T.Vector3(...p))), 18, 0.013, 8, false),
    rubber,
  )
  cylinder(housing, carbon, -0.095, 0.944, -0.054, 0.024, 0.042, sockets)
  housing.finish()

  const shaft = assembly(group, 'Spindle')
  cylinder(shaft, machined, 0, 0.263, 0, 0.068, 0.071)
  cylinder(shaft, rubber, 0, 0.276, 0, 0.084, 0.018)
  cylinder(shaft, steel, 0, 0.247, 0, 0.086, 0.013)
  cylinder(shaft, carbon, 0, 0.218, 0, 0.095, 0.052, 6)
  cylinder(shaft, machined, 0, 0.189, 0, 0.075, 0.017, sides, 'y', 0.09)
  cylinder(shaft, rubber, 0, 0.177, 0, 0.048, 0.009)
  cylinder(shaft, steel, 0, 0.17, 0, 0.029, 0.012)
  box(shaft, collar, 0, 0.22, 0.082, 0.021, 0.029, 0.004)
  const spindle = shaft.finish()
  const cutters = new Map()
  const addCutter = (name, create) => {
    const body = assembly(spindle, name)
    create(body)
    cutters.set(name, body.finish())
  }
  // The working radii match the swept profiles used to machine the plate.
  // The ground edge rises into a smooth shank before entering the collet.
  const shank = (body, r, y, neck = r) => {
    const grip = Math.min(0.025, Math.max(0.016, neck))
    revolve(body, steel, [
      [0, y - 0.0001],
      [r, y - 0.0001],
      [r, y + 0.003],
      [neck, y + 0.012],
      [neck, 0.137],
      [grip, 0.148],
      [grip, 0.17],
      [0, 0.17],
    ])
    cylinder(body, machined, 0, 0.151, 0, grip + 0.00025, 0.0025)
  }
  const corner = (r, length) => [
    [0, 0.001],
    [0.00001, 1 - 0.001 / r],
    [0.0003, 1 - 0.0003 / r],
    [0.001, 1],
    [length, 1],
  ]
  for (const [name, r, length, twist, flutes] of [
    ['End mill', 0.016, 0.103, 0.58, 3],
    ['Fine mill', 0.008, 0.061, 0.62, 2],
  ]) {
    addCutter(name, (body) => {
      flute(body, carbide, ground, r, length, twist, flutes, Math.round(sides * 0.54), corner(r, length))
      shank(body, r, length, name === 'Fine mill' ? 0.013 : r)
    })
  }
  addCutter('V-bit', (body) => {
    flute(body, carbide, ground, 0.026, 0.048, 0.045, 2, 7, [
      [0, 0.002],
      [0.026, 1],
      [0.048, 1],
    ])
    shank(body, 0.026, 0.048, 0.016)
  })
  addCutter('Ball nose', (body) => {
    const r = 0.025
    const n = detail.full ? 14 : 9
    const arc = Array.from({ length: n + 1 }, (_, i) => {
      const t = (Math.PI * 0.5 * i) / n
      return [r * (1 - Math.cos(t)), Math.max(0.001, Math.sin(t))]
    })
    arc.push([0.114, 1])
    flute(body, carbide, ground, r, 0.114, 0.425, 2, Math.round(sides * 0.51), arc)
    shank(body, r, 0.114)
  })
  addCutter('Face mill', (body) => {
    // Wide, flat roughing head with four flutes and a recessed arbor.
    flute(body, carbide, ground, 0.04, 0.039, 0.08, 4, 8, corner(0.04, 0.039))
    revolve(body, machined, [
      [0, 0.0389],
      [0.04, 0.0389],
      [0.04, 0.046],
      [0.036, 0.05],
      [0, 0.05],
    ])
    cylinder(body, carbon, 0, 0.051, 0, 0.032, 0.006)
    shank(body, 0.028, 0.054, 0.021)
  })
  if (components) Object.assign(components, { spindle, cutters: [...cutters.values()] })
  return function pose(shot, point) {
    bridge.position.z = point.z
    carriage.position.set(point.x, 0, point.z)
    spindle.rotation.y = -(shot.seconds ?? point.time ?? 0) * turn * 2.35
    for (const [name, bit] of cutters) bit.visible = name === shot.tool
  }
}
