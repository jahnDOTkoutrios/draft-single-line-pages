// Keep the native arm, live array, optical filter, selected emitter,
// dynamic beams and feed controller. Bind replacement parts to their
// corresponding chassis and tool tracks for assembly and disassembly.
export function mirrorProfile({ model, bed, components: c }, kit) {
  const { m, slab, cyl, ring, tau } = kit
  const o = c.optics,
    h = c.head
  for (const root of [model, c.base, c.turret, c.upper, c.fore, c.wrist])
    for (const part of root.children) if (part.isMesh && !part.name) part.visible = false
  for (const part of h.children)
    if (
      part.isMesh &&
      !part.material.isMeshBasicMaterial &&
      ![o.objective, o.filter, o.cradle].includes(part)
    )
      part.visible = false
  for (const part of o.drum.children) part.visible = false
  const { width: w, depth: d } = bed
  const k = linkTools(kit)
  const config = {
    model,
    c,
    w,
    d,
    X: w / 2,
    Z: d / 2,
    B: c.base.position.z,
    A: c.base.position.x,
    L: c.fore.position.z,
    nodes: [c.upper, c.fore, c.wrist],
  }
  slab(model, m.void, 0, 0.308, 0, w + 0.025, 0.021, d + 0.025, 0.011, 0.003)
  const animate = profileLoom(config, k)
  const status = m.led.clone()
  c.cuff = cyl(c.wrist, m.black, 0, -0.156, 0, 0.065, 0.157, 0.074, 48)
  c.coupling = cyl(c.wrist, m.steel, 0, -0.229, 0, 0.072, 0.026)
  c.chuck = cyl(c.wrist, m.void, 0, -0.251, 0, 0.073, 0.028)
  o.skirt = cyl(h, m.black, 0, 0.201, 0, 0.072, 0.03, 0.081)
  o.seat = cyl(h, m.void, 0, 0.239, 0, 0.09, 0.019)
  o.bezel = cyl(h, m.steel, 0, 0.172, 0, 0.064, 0.027)
  o.topRing = cyl(h, m.black, 0, 0.387, 0, 0.09, 0.023)
  o.rim = ring(h, status, 0, 0.205, 0, 0.074, 0.007)
  o.band = cyl(h, m.black, 0, 0.26, 0, 0.12, 0.025, 0.115)
  o.cradle.scale.setScalar(1.109)
  o.cradle.material = m.edge
  o.housing = slab(h, m.body, 0, 0.322, 0, 0.218, 0.113, 0.218, 0.006, 0.004)
  cyl(o.drum, m.black, 0, 0.393, 0, 0.12, 0.012)
  for (let j = 0; j < 5; j++) {
    const a = (tau * j) / 5
    cyl(
      o.drum,
      j === 0 ? m.accent : m.steel,
      0.102 * Math.sin(a),
      0.402,
      0.102 * Math.cos(a),
      j === 0 ? 0.015 : 0.007,
      0.011,
    )
  }
  return (_shot, p) => {
    animate()
    const color = p.ink && p.h < 0.007 ? o.filter.material.color : m.led.color
    status.color.copy(color)
    status.emissive.copy(color)
  }
}

// Profiles use reach and height. Local rotation about X remains the single
// source of truth for each link and for the actuator's coaxial pointer.
function linkTools(kit) {
  const { T, add, cyl } = kit
  function plate(p, m, x, thick, outer) {
    const edge = 0.003
    const shape = new T.Shape(outer.map((q) => new T.Vector2(...q)))
    const geo = new T.ExtrudeGeometry(shape, {
      steps: 1,
      depth: thick - edge * 2,
      bevelEnabled: true,
      bevelThickness: edge,
      bevelSize: edge,
      bevelSegments: 2,
    })
    const part = add(p, m, geo, x + thick * 0.5 - edge, 0, 0, 'Plate')
    part.rotation.y = -Math.PI / 2
    return part
  }
  function disk(p, m, x, r, width, segments = 64) {
    const part = cyl(p, m, x, 0, 0, r, width, r, segments)
    part.rotation.z = Math.PI / 2
    return part
  }
  return { ...kit, plate, disk }
}

// A continuous flexible loom over the elbow. Both end ferrules
// attach to actual slot nuts. Only the bend changes as the elbow travels.
function serviceLoop({ c, L }, k) {
  const { m, T, add, tau, group, box, rod } = k
  const bend = group(c.upper, 0, 0, L, 'Elbow service loop')
  const ribs = 38,
    sides = 10
  const path = new T.CatmullRomCurve3(Array.from({ length: 9 }, () => new T.Vector3()))
  const geometry = new T.BufferGeometry(),
    triangles = []
  const attr = () => new T.Float32BufferAttribute(new Float32Array((ribs + 1) * sides * 3), 3)
  const vertices = attr(),
    normals = attr(),
    uv = []
  for (let i = 0; i <= ribs; i++)
    for (let j = 0; j < sides; j++) {
      uv.push(i / ribs, j / sides)
      if (i === ribs) continue
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      triangles.push(a, b, a + sides, b, b + sides, a + sides)
    }
  geometry.setIndex(triangles)
  geometry.setAttribute('position', vertices)
  geometry.setAttribute('normal', normals)
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const cable = add(bend, m.void, geometry, 0, 0, 0, 'Sleeve')
  cable.frustumCulled = false
  c.links[0].wire = bend
  for (const s of [-1, 1]) {
    const node = s > 0 ? c.fore : c.upper
    const z = s > 0 ? 0.444 : L - 0.444
    const clamp = group(node, 0, 0.078, z, 'Cable gland')
    c.links[s > 0 ? 1 : 0].clamps[s > 0 ? 0 : 1].seal = clamp
    box(clamp, m.soft, s > 0 ? -0.214 : -0.082, 0, 0, s > 0 ? 0.15 : 0.401, 0.051, 0.071, 0.004)
    rod(clamp, m.edge, [-0.248, 0.014, 0], [-0.248, 0.082, -s * 0.017], 0.031)
    rod(clamp, m.steel, [-0.248, 0.041, -s * 0.006], [-0.248, 0.064, -s * 0.01], 0.036)
  }
  let previous
  const p = new T.Vector3(),
    d = new T.Vector3()
  const update = () => {
    const theta = c.fore.rotation.x
    if (previous === theta) return
    previous = theta
    const r = 0.467 - 0.083 * theta
    function at(i, a, y, z) {
      const cos = Math.cos(a),
        sin = Math.sin(a)
      path.points[i].set(-0.248, cos * y - sin * z, cos * z + sin * y)
    }
    at(0, 0, 0.12, -0.439)
    at(1, 0, 0.23, -0.386)
    at(2, 0, r * 0.904, -0.233)
    at(3, 0, r, 0)
    at(4, theta / 2, r, 0)
    at(5, theta, r, 0)
    at(6, theta, r * 0.904, 0.233)
    at(7, theta, 0.23, 0.386)
    at(8, theta, 0.12, 0.439)
    for (let j = 0; j <= ribs; j++) {
      path.getPoint(j / ribs, p)
      path.getTangent(j / ribs, d)
      for (let t = 0; t < sides; t++) {
        const v = j * sides + t,
          a = (t * tau) / sides
        const x = Math.cos(a),
          y = Math.sin(a) * d.z,
          z = -Math.sin(a) * d.y
        normals.setXYZ(v, x, y, z)
        vertices.setXYZ(v, p.x + x * 0.019, p.y + y * 0.019, p.z + z * 0.019)
      }
    }
    vertices.needsUpdate = normals.needsUpdate = true
    geometry.computeBoundingSphere()
  }
  update()
  return update
}

// A three-section damper joins two slot blocks inside the elbow. Both
// moving tubes slide into the cylinder at constant length. The end pins
// and clevises sit on the actual links, including in the exploded pose.
function elbowDamper({ c, L }, k) {
  const { m, group, disk, box, cyl, plate } = k
  const D = 0.283,
    a = 0.844,
    b = 0.339,
    y = -0.139
  for (let j = 0; j < 2; j++) {
    const p = j ? c.fore : c.upper,
      x = j ? -0.087 : 0.087
    const clevis = group(p, 0, y, j ? b : L - a, 'Clevis')
    c.links[j].clamps[j ? 1 : 0].seal = clevis
    const width = x + D
    box(clevis, m.soft, x, 0.052, 0, 0.128, 0.048, 0.176, 0.004)
    disk(clevis, m.body, (x - D) * 0.5, 0.034, width + 0.025)
    for (const side of [-1, 1]) {
      const tab = plate(clevis, m.body, x + side * 0.041, 0.018, [
        [-0.089, 0.064],
        [0.089, 0.064],
        [0.042, -0.042],
        [-0.042, -0.042],
      ])
      box(tab, m.edge, 0.051, 0.065, 0, 0.022, 0.006, 0.018)
    }
    disk(clevis, m.edge, -D - 0.034, 0.039, 0.023)
    disk(clevis, m.steel, -D - 0.048, 0.024, 0.011, 6)
  }
  const axis = group(c.upper, -D, y, L - a, 'Telescoping damper')
  const middle = group(axis, 0, 0, 0, 'First stage'),
    tip = group(axis, 0, 0, 0, 'Second stage')
  c.links[0].marks = [axis]
  const tube = (p, material, z, r, length, n = 36) => {
    const part = cyl(p, material, 0, 0, z, r, length, r, n)
    part.rotation.x = Math.PI / 2
    return part
  }
  disk(axis, m.soft, 0, 0.049, 0.055)
  tube(axis, m.edge, 0.219, 0.048, 0.362)
  tube(axis, m.body, 0.229, 0.049, 0.271)
  tube(axis, m.edge, 0.114, 0.051, 0.038)
  tube(axis, m.body, 0.401, 0.055, 0.046, 12)
  tube(axis, m.black, 0.427, 0.046, 0.011)
  tube(middle, m.steel, 0.216, 0.034, 0.377)
  tube(middle, m.soft, 0.396, 0.038, 0.041)
  tube(middle, m.black, 0.417, 0.036, 0.006)
  tube(tip, m.steel, -0.229, 0.02, 0.41)
  tube(tip, m.edge, -0.056, 0.032, 0.065, 8)
  disk(tip, m.soft, 0, 0.049, 0.055)
  return () => {
    const theta = c.fore.rotation.x
    const rise = y * (Math.cos(theta) - 1) - b * Math.sin(theta)
    const reach = a + b * Math.cos(theta) + y * Math.sin(theta)
    axis.rotation.x = -Math.atan2(rise, reach)
    const d = Math.hypot(reach, rise)
    middle.position.z = (d - 0.456) * 0.5
    tip.position.z = d
  }
}

function profileLoom(config, k) {
  const { model, c, w, d, X, Z, A, B, L, nodes } = config
  const { m, box, rod, group, cyl, ring, disk, extrusion, slab, T, add } = k
  function conduit(p, points, r = 0.016) {
    const spline = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)))
    return add(p, m.black, new T.TubeGeometry(spline, 36, r, 10), 0, 0, 0, 'Harness')
  }
  function cap(g, x, y, z) {
    cyl(g, m.steel, x, y, z, 0.032, 0.01)
    cyl(g, m.accent, x, y + 0.006, z, 0.017, 0.007, 0.017, 6)
  }
  box(model, m.edge, 0, 0.177, -0.083, w + 0.166, 0.073, d + 0.353, 0.005)
  box(model, m.soft, 0, 0.239, 0, w + 0.13, 0.077, d + 0.141, 0.003)
  box(model, m.body, 0, 0.283, 0, w + 0.095, 0.031, d + 0.083, 0.003)
  for (const r of c.sides) {
    const s = r.side,
      x = s * (X + 0.239)
    r.body = extrusion(model, x, 0.122, -0.344, d + 1.032, 0.189, 'z')
    r.cover = extrusion(model, x - s * 0.113, 0.205, -0.334, d + 1.038, 0.154, 'z')
    r.rods = [-1, 1].map((t) =>
      rod(model, m.edge, [x + t * 0.062, 0.25, -Z - 0.381], [x + t * 0.062, 0.25, Z + 0.098], 0.024),
    )
    r.edge = extrusion(model, 0, 0.173, s * (Z + 0.153), w + 0.251, 0.184)
    r.trim = extrusion(model, 0, 0.176, s * (Z + 0.282), w + 0.648, 0.08)
    r.strip = group(model, x, 0, 0, 'Corner plates')
    for (const a of [-1, 1]) {
      const z = a * (Z + 0.027)
      slab(r.strip, m.body, 0, 0.296, z, 0.351, 0.057, 0.434, 0.023, 0.006, true)
      for (const b of [-1, 1]) {
        cap(r.strip, b * 0.119, 0.327, z + 0.149)
        cap(r.strip, b * 0.119, 0.327, z - 0.149)
      }
      const foot = cyl(r.strip, m.accent, 0, 0.025, z, 0.074, 0.043)
      cyl(foot, m.steel, 0, 0.017, 0, 0.071, 0.022)
    }
    if (s > 0) {
      cyl(r.strip, m.soft, 0.029, 0.342, Z - 0.12, 0.147, 0.046)
    } else {
      for (const s of [-1, 1]) {
        const offset = 0.019 * s
        conduit(
          r.strip,
          [
            [-0.016 + offset, 0.242, -0.985],
            [-0.017 + offset, 0.303, -0.56],
            [-0.045 + offset, 0.36, 0.106],
            [-0.017 + offset, 0.303, 0.56],
            [-0.016 + offset, 0.242, 0.985],
          ],
          s < 0 ? 0.015 : 0.012,
        )
        const clamp = group(r.strip, -0.016, 0.298, s * 0.56, 'Cable saddle')
        box(clamp, m.soft, 0, 0, 0, 0.116, 0.066, 0.051, 0.005)
        box(clamp, m.edge, 0, 0.029, 0, 0.09, 0.016, 0.036, 0.003)
      }
    }
  }
  c.backbone = extrusion(model, 0, 0.119, B, w + 0.329, 0.186)
  c.lid = extrusion(model, 0, 0.297, B, w + 0.652, 0.156)
  for (const b of c.buses) {
    const x0 = A + b.side * 0.241,
      x1 = b.side * (X + 0.223)
    b.bar = group(model, (x0 + x1) * 0.5, 0.171, B, 'Rear feed')
    const span = Math.abs(x1 - x0)
    extrusion(b.bar, 0, 0, -0.158, span, 0.115)
    conduit(b.bar, [
      [-span * 0.49, 0.131, 0.094],
      [-span * 0.298, 0.072, 0.146],
      [span * 0.15, 0.081, 0.199],
      [span * 0.48, 0.136, 0.111],
    ])
    b.cap = box(model, m.body, x1, 0.391, B, 0.24, 0.031, 0.227, 0.002)
    for (const s of [-1, 1]) cap(b.cap, 0.066 * s, 0.021, 0)
  }
  c.sleeve = box(c.base, m.soft, 0, 0.405, 0, 0.65, 0.061, 0.415, 0.008)
  for (const x of [-0.279, 0.279]) for (const z of [-0.158, 0.158]) cap(c.sleeve, x, 0.034, z)
  c.flange = cyl(c.base, m.edge, 0, 0.447, 0, 0.217, 0.026)
  c.hub = cyl(c.base, m.body, 0, 0.466, 0, 0.197, 0.041)
  c.gasket = ring(c.base, m.black, 0, 0.471, 0, 0.191, 0.007)
  c.collar = box(c.turret, m.body, 0, -0.364, 0, 0.604, 0.051, 0.295, 0.004)
  for (const f of c.forks) {
    const x = f.side * 0.234
    f.bracket = extrusion(c.turret, x, -0.169, 0, 0.343, 0.119, 'y')
    f.cover = box(
      c.turret,
      f.side === 1 ? m.soft : m.body,
      x + f.side * 0.071,
      -0.176,
      0,
      0.027,
      0.31,
      0.212,
      0.005,
    )
  }
  nodes.forEach((node, i) => {
    const d = [0.314, 0.163, 0.131][i],
      r = [0.153, 0.136, 0.102][i]
    disk(node, m.edge, 0, r, d * 2)
    for (const s of [-1, 1]) {
      const b = c.bearings[2 * i + (s + 1) / 2],
        x = d * s
      b.race = disk(node, m.edge, x, r, 0.024)
      b.hub = disk(node, m.body, x + s * 0.021, r * 0.894, 0.038)
      b.pin = disk(node, m.steel, x + s * 0.045, r * 0.361, 0.024, 6)
      b.cover = disk(node, m.accent, x + s * 0.057, r * 0.186, 0.012, 6)
      b.bolts = []
      for (const sign of [-1, 1]) {
        const bolt = disk(node, m.accent, x + s * 0.043, 0.014, 0.011, 6)
        bolt.position.z = sign * r * 0.642
        b.bolts.push(bolt)
      }
    }
  })
  c.links.forEach((l, i) => {
    const p = nodes[i],
      x = 0.087 * l.sign
    l.shroud = extrusion(p, x, 0, L / 2, L - 0.086, 0.147, 'z')
    for (const [j, clamp] of l.clamps.entries()) {
      const a = j === 0 ? 1 : -1,
        z = j === 0 ? 0.127 : L - 0.127
      clamp.clip = group(p, x + l.sign * 0.082, 0, z, 'Splice plate')
      box(clamp.clip, m.soft, 0, 0, 0, 0.024, 0.176, 0.317, 0.004)
      for (const t of [-1, 1]) {
        const bolt = disk(clamp.clip, m.accent, l.sign * 0.016, 0.021, 0.013, 6)
        bolt.position.z = a * (0.079 + 0.047 * t)
        cyl(bolt, m.steel, 0, 0, 0, 0.009, 0.018, 0.009, 6)
      }
    }
    l.fibre = conduit(
      p,
      [
        [x, -0.077, 0.115],
        [x, -0.113, 0.306],
        [x, -0.127, 0.616],
        [x, -0.089, L - 0.442],
        [x, -0.076, L - 0.082],
      ],
      0.014,
    )
    for (const z of [0.315, L - 0.325]) box(p, m.edge, x, -0.103, z, 0.052, 0.076, 0.035, 0.003)
  })
  const loop = serviceLoop(config, k),
    damper = elbowDamper(config, k)
  return () => {
    loop()
    damper()
  }
}
