// The rail stays behind the bath. The stylus and its pressure line keep
// the native drive, so the tip and printed material share one trajectory.
export function gelSpan({ model, components: c }, kit) {
  const { m, mat, group, box, slab, label, cyl, ring, fit } = kit
  const z0 = c.rail.position.z
  const frame = group(model, 0, 0, 0, 'Cradle')
  const concrete = mat(0xb7b5af, 0.01, 0.87)
  const glass = mat(0xc9d4d2, 0.05, 0.14)
  Object.assign(glass, { transparent: true, opacity: 0.22, depthWrite: false })

  // Reuse the mounting points and assembly timing of the original gantry.
  for (const part of model.children) {
    if (!part.isMesh) continue
    const { x, y, z } = part.position
    if (
      (x === 0 && [0.11, 0.235, 0.319, 0.133].some((h) => Math.abs(y - h) < 0.0001)) ||
      (y === 0.369 && z === z0)
    )
      part.visible = false
  }
  const [block, cover, plug] = c.saddle.children
  for (const part of [...c.posts.flat(), ...c.motor, ...c.screws, c.rail, c.rod, block, cover, plug])
    part.visible = false
  for (const lip of c.rim.flat()) lip.material = m.edge
  const drain = model.getObjectByName('Drain_key')
  fit(drain, slab(drain, m.black, 0, 0, 0, 0.194, 0.043, 0.11, 0.012, 0.006))
  box(drain, m.hi, 0, 0.022, 0, 0.064, 0.003, 0.009)

  // A shadow gap separates the white deck and its recessed concrete base.
  box(frame, concrete, 0, 0.079, 0, 3.36, 0.151, 2.57, 0.006)
  box(frame, m.edge, 0, 0.171, 0, 3.222, 0.047, 2.486, 0.005)
  box(frame, m.soft, 0, 0.196, 0, 4.082, 0.01, 3.085)
  box(frame, m.body, 0, 0.264, 0, 4.113, 0.132, 3.113, 0.008)
  slab(frame, m.edge, 0, 0.318, 0, 3.122, 0.033, 2.251, 0.042, 0.007)
  label(frame, '013', -1.602, 0.331, 1.314, 0.223, 0.111, '#545655')

  const west = (c.posts[0][0] = group(model, -1.832, 0, z0, 'West pier'))
  const east = (c.posts[1][0] = group(model, 1.809, 0, z0, 'Glass pier'))
  box(west, concrete, 0, 1.031, 0.15, 0.183, 1.403, 0.648, 0.004)
  box(west, m.edge, 0, 0.34, 0.15, 0.19, 0.019, 0.662, 0.002)
  for (const x of [-0.047, 0.047]) {
    for (let j = 0; j < 3; j++)
      cyl(west, m.edge, x, 0.557 + 0.465 * j, 0.475, 0.008, 0.003, 0.008, 12).rotation.x = Math.PI / 2
  }
  for (const z of [-0.165, 0.175]) {
    box(east, m.body, 0, 1.031, z, 0.044, 1.402, 0.044, 0.003)
    box(east, m.edge, 0, 0.351, z, 0.056, 0.041, 0.056, 0.003)
  }
  box(east, glass, 0, 1.036, 0.005, 0.014, 1.368, 0.301)
  box(east, m.soft, 0, 0.347, 0.005, 0.062, 0.032, 0.401)
  const bridge = (c.rail = group(model, 0, 0, z0, 'Guide'))
  const rear = (c.rod = group(model, 0, 0, z0, 'Rear chord'))
  const mast = group(model, 0, 0, z0, 'Cable mast')
  c.motor = [mast]
  for (const [i, pier] of [west, east].entries()) {
    const x = pier.position.x
    const seat = (c.posts[i][1] = group(model, x, 1.749, z0, 'Bearing seat'))
    box(seat, m.body, 0, -0.009, 0, 0.23, 0.034, 0.433, 0.003)
    for (const z of [-0.139, 0.133]) {
      cyl(seat, m.edge, 0, 0.018, z, 0.037, 0.03)
      cyl(seat, m.steel, 0, 0.035, z, 0.03, 0.012)
    }
    box(bridge, m.soft, x, 1.815, 0, 0.086, 0.053, 0.257, 0.003)
  }
  suspension(kit, bridge, rear, mast)
  return carriage(kit, c, z0)
}

function suspension({ T, m, rod, box, cyl, add }, bridge, rear, mast) {
  function beam(parent, outline, depth, z) {
    const section = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
    const geo = new T.ExtrudeGeometry(section, {
      depth,
      bevelThickness: 0.0025,
      bevelSize: 0.0025,
      bevelSegments: 2,
    })
    add(parent, m.body, geo, 0, 0, z - depth / 2)
  }
  const chord = [
    [-2.085, 1.793],
    [-1.84, 1.787],
    [1.816, 1.787],
    [2.091, 1.826],
    [2.091, 1.849],
    [-2.085, 1.849],
  ]
  beam(bridge, chord, 0.046, 0.133)
  beam(rear, chord, 0.046, -0.139)
  for (const [beam, z] of [
    [bridge, 0.133],
    [rear, -0.139],
  ]) {
    box(beam, m.steel, 0, 1.854, z, 3.57, 0.006, 0.018)
    for (const x of [-1.757, 1.757]) box(beam, m.edge, x, 1.864, z, 0.023, 0.032, 0.044, 0.004)
  }

  // Put the stays behind the rear rail so the carriage can travel under
  // every anchor. Each cable ends in a steel ferrule on a projecting cleat.
  beam(
    mast,
    [
      [-1.924, 1.763],
      [-1.816, 1.763],
      [-1.443, 2.388],
      [-1.487, 2.388],
    ],
    0.064,
    -0.208,
  )
  rod(mast, m.edge, [-1.85, 1.815, -0.216], [-1.85, 1.815, -0.086], 0.025)
  cyl(mast, m.edge, -1.466, 2.365, -0.208, 0.022, 0.076).rotation.x = Math.PI / 2
  for (const x of [-0.782, 0.295, 1.588]) {
    const a = [-1.466, 2.365, -0.208],
      b = [x, 1.89, -0.208]
    const t = 0.091 / Math.hypot(a[0] - x, a[1] - b[1])
    rod(mast, m.edge, a, b, 0.006)
    rod(mast, m.steel, b, [x + t * (a[0] - x), b[1] + t * (a[1] - b[1]), b[2]], 0.011)
    box(rear, m.edge, x, 1.831, -0.188, 0.052, 0.034, 0.064, 0.004)
    box(rear, m.edge, x, 1.866, -0.208, 0.043, 0.065, 0.029, 0.004)
  }
}

function carriage({ m, group, box, slab, cyl, ring, fit }, c, z0) {
  const truck = group(c.saddle, 0, 1.836, z0, 'Suspended shoe')
  slab(truck, m.soft, 0, 0, 0, 0.154, 0.119, 0.205, 0.017, 0.004)
  const wheels = []
  for (const x of [-0.064, 0.064]) {
    for (const z of [-0.139, 0.133]) {
      const wheel = cyl(truck, m.edge, x, 0.044, z, 0.023, 0.039, 0.023, 26)
      wheel.rotation.x = Math.PI / 2
      cyl(wheel, m.steel, 0, 0, 0, 0.011, 0.077, 0.011, 16)
      cyl(wheel, m.black, 0, 0.039, 0.006, 0.0025, 0.002, 0.0025, 8)
      wheels.push(wheel)
    }
  }
  // Recess the extensible slide between two cheeks. The hose plugs into
  // the port at x = -.08 and flexes with the native guide and nozzle.
  for (const x of [-0.08, 0.08]) slab(truck, m.body, x, 0.079, 0, 0.058, 0.034, 0.335, 0.009, 0.004)
  cyl(truck, m.edge, -0.08, 0.104, 0, 0.024, 0.018)
  cyl(truck, m.steel, -0.08, 0.118, 0, 0.021, 0.019)
  c.hoseMesh.material = m.steel
  c.boom.position.y = 1.882
  fit(c.boom, box(c.boom, m.body, 0, 0, 0, 0.081, 0.039, 1, 0.005))
  c.slide.position.y = 1.906
  c.slide.material = m.soft

  const head = c.syringe[0].parent
  const [pod, socket, signal] = head.children
  fit(pod, slab(pod, m.body, 0, 0, 0, 0.175, 0.176, 0.211, 0.021, 0.006))
  fit(socket, cyl(socket, m.edge, 0, -0.003, 0, 0.086, 0.024, 0.094))
  ring(pod, m.edge, 0, 0.091, 0, 0.06, 0.003)
  box(head, m.soft, 0, 1.872, -0.112, 0.105, 0.091, 0.044, 0.005)
  box(head, m.edge, 0, 1.853, -0.136, 0.079, 0.014, 0.017, 0.003)
  box(pod, m.black, 0, 0, 0.106, 0.101, 0.023, 0.004, 0.002)
  signal.position.z = 0.109
  signal.material.color.copy(m.black.color)
  return (_, point) => {
    for (const wheel of wheels) wheel.rotation.y = -point.x / 0.023
    signal.material.emissive.copy(c.syringe[0].material.color)
  }
}
