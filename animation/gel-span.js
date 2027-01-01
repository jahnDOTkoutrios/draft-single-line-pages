// The rail stays behind the bath. The stylus and its pressure line keep
// the native drive, so the tip and printed material share one trajectory.
export function gelSpan({ model, components: c }, kit) {
  const { m, mat, group, box, slab, label, cyl } = kit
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
  cyl(drain.parent, m.edge, drain.position.x, 0.003, 0, 0.083, 0.007)

  // A shadow gap separates the white deck and its recessed concrete base.
  box(frame, concrete, 0, 0.079, 0, 3.36, 0.151, 2.57, 0.006)
  box(frame, m.edge, 0, 0.171, 0, 3.222, 0.047, 2.486, 0.005)
  box(frame, m.soft, 0, 0.196, 0, 4.082, 0.01, 3.085)
  box(frame, m.body, 0, 0.264, 0, 4.113, 0.132, 3.113, 0.008)
  slab(frame, m.edge, 0, 0.318, 0, 3.122, 0.033, 2.251, 0.042, 0.007)
  label(frame, '013', -1.505, 0.331, 1.29, 0.134, 0.067, '#616766')

  const west = (c.posts[0][0] = group(model, -1.832, 0, z0, 'West pier'))
  const east = (c.posts[1][0] = group(model, 1.809, 0, z0, 'Glass pier'))
  // Two blades straddle the inset spine. The cap below the mast ties
  // both blades to the same pivot, leaving the side of the bath open.
  slab(west, m.edge, 0, 0.343, 0.026, 0.19, 0.026, 0.48, 0.016)
  slab(west, concrete, 0, 1.04, 0, 0.11, 1.365, 0.302, 0.02)
  for (const x of [-0.066, 0.066]) {
    slab(west, m.body, x, 1.039, 0.025, 0.04, 1.374, 0.445, 0.012, 0.004)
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
    slab(seat, m.body, 0, -0.009, 0, 0.208, 0.042, 0.452, 0.027)
    for (const z of [-0.139, 0.133]) {
      cyl(seat, m.edge, 0, 0.018, z, 0.037, 0.03)
      cyl(seat, m.steel, 0, 0.035, z, 0.03, 0.012)
    }
    slab(bridge, m.soft, x, 1.814, -0.003, 0.077, 0.046, 0.291, 0.011)
  }
  suspension(kit, bridge, rear, mast)
  return carriage(kit, c, z0)
}

function suspension({ T, m, rod, box, cyl, slab, add }, bridge, rear, mast) {
  // Keep the two bearings on each pier in line with the running surfaces.
  for (const [rail, z] of [[bridge, 0.133], [rear, -0.139]]) {
    slab(rail, m.body, -0.0115, 1.817, z, 3.81, 0.061, 0.063, 0.009, 0.004)
    box(rail, m.steel, 0, 1.852, z, 3.57, 0.01, 0.022, 0.002)
    for (const x of [-1.717, 1.717]) {
      slab(rail, m.edge, x, 1.858, z, 0.029, 0.023, 0.055, 0.006, 0.002)
    }
  }
  for (const x of [-1.832, 1.809]) {
    // Rounded returns close the hollow ends of the guide without a motor box.
    const end = x + Math.sign(x) * 0.109
    slab(bridge, m.body, end, 1.817, -0.003, 0.066, 0.065, 0.335, 0.02, 0.005)
    for (const z of [-0.139, 0.133]) {
      cyl(bridge, m.steel, end, 1.85, z, 0.016, 0.004, 0.014, 24)
      cyl(bridge, m.edge, end, 1.852, z, 0.007, 0.003, 0.007, 6)
    }
  }

  // The cable plane is outside the rear wheels even at the end stops.
  // Rounded pin joints let the stays meet the mast at their own angles.
  const plane = -0.221
  function joint(parent, x, y, r) {
    const pin = cyl(parent, m.edge, x, y, plane, r, 0.042, r, 36)
    pin.rotation.x = Math.PI / 2
    cyl(pin, m.steel, 0, 0.024, 0, r * 0.71, 0.009, r * 0.66, 32)
    cyl(pin, m.ink, 0, 0.029, 0, r * 0.28, 0.003, r * 0.28, 6)
  }
  const root = [-1.832, 1.813, plane]
  const tip = [-1.532, 2.241, plane]
  const cheek = new T.Shape()
  cheek.moveTo(-1.89, 1.84)
  cheek.lineTo(tip[0] - 0.032, tip[1] + 0.023)
  cheek.quadraticCurveTo(tip[0] + 0.013, tip[1] + 0.068, tip[0] + 0.036, tip[1] - 0.012)
  cheek.lineTo(-1.785, 1.78)
  cheek.quadraticCurveTo(-1.858, 1.719, -1.89, 1.84)
  const plate = new T.ExtrudeGeometry(cheek, {
    depth: 0.024, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2,
  })
  // The stays sit between the two fork plates, on a common axle.
  for (const side of [-1, 1]) add(mast, m.body, plate, 0, 0, plane - 0.012 + side * 0.032)
  rod(mast, m.steel, root, [-1.832, 1.813, -0.135], 0.034)
  for (const [x, y, z] of [root, tip]) {
    const pivot = cyl(mast, m.edge, x, y, z, 0.022, 0.1, 0.022, 32)
    pivot.rotation.x = Math.PI / 2
    cyl(pivot, m.steel, 0, 0.052, 0, 0.016, 0.008, 0.014, 26)
    cyl(pivot, m.ink, 0, 0.057, 0, 0.007, 0.002, 0.007, 6)
  }
  for (const x of [-0.786, 0.342, 1.578]) {
    const seat = [x, 1.874, plane]
    const length = Math.hypot(tip[0] - x, tip[1] - seat[1])
    const along = (d) => [x + (tip[0] - x) * d / length, seat[1] + (tip[1] - seat[1]) * d / length, plane]
    slab(rear, m.soft, x, 1.819, -0.191, 0.063, 0.041, 0.095, 0.009, 0.003)
    box(rear, m.edge, x, 1.848, plane, 0.042, 0.056, 0.035, 0.006)
    joint(rear, x, seat[1], 0.023)
    rod(mast, m.ink, tip, seat, 0.0055)
    rod(mast, m.steel, along(0.016), along(0.115), 0.011)
    rod(mast, m.edge, along(0.102), along(0.118), 0.012)
    rod(mast, m.steel, along(length - 0.085), along(length - 0.01), 0.008)
  }
}

function carriage({ m, group, box, slab, cyl, ring, fit }, c, z0) {
  const truck = group(c.saddle, 0, 1.836, z0, 'Suspended shoe')
  slab(truck, m.soft, 0, 0, 0, 0.178, 0.115, 0.2, 0.018, 0.005)
  const wheels = []
  for (const x of [-0.077, 0.077]) {
    for (const z of [-0.139, 0.133]) {
      const wheel = cyl(truck, m.edge, x, 0.044, z, 0.023, 0.039, 0.023, 26)
      wheel.rotation.x = Math.PI / 2
      cyl(wheel, m.steel, 0, 0, 0, 0.012, 0.081, 0.012, 16)
      cyl(wheel, m.black, 0, 0.041, 0.006, 0.0025, 0.002, 0.0025, 8)
      wheels.push(wheel)
    }
    slab(truck, m.body, x, 0.07, -0.003, 0.067, 0.045, 0.347, 0.025, 0.005)
    for (const z of [-0.139, 0.133]) {
      cyl(truck, m.steel, x, 0.093, z, 0.014, 0.004, 0.013, 20)
      cyl(truck, m.edge, x, 0.095, z, 0.006, 0.002, 0.006, 6)
    }
  }
  // A fixed receiver surrounds the telescoping rail. Keep its mouth and
  // the nozzle end fitting full size, even when the slide is retracted.
  slab(truck, m.edge, 0, 0.057, 0.012, 0.106, 0.066, 0.167, 0.01, 0.003)
  slab(truck, m.body, 0, 0.09, 0, 0.111, 0.012, 0.165, 0.011, 0.003)
  box(truck, m.ink, 0, 0.096, 0.05, 0.066, 0.003, 0.007)
  cyl(truck, m.edge, -0.08, 0.101, 0, 0.028, 0.019)
  cyl(truck, m.steel, -0.08, 0.117, 0, 0.021, 0.017)
  cyl(truck, m.black, -0.08, 0.126, 0, 0.017, 0.009)
  c.hoseMesh.material = m.accent
  c.boom.position.y = 1.882
  fit(c.boom, box(c.boom, m.body, 0, 0, 0, 0.081, 0.039, 1, 0.005))
  c.slide.position.y = 1.905
  fit(c.slide, box(c.slide, m.steel, 0, 0, 0, 0.033, 0.01, 1, 0.003))

  const head = c.syringe[0].parent
  const [pod, socket, signal] = head.children
  fit(pod, slab(pod, m.body, 0, 0, 0, 0.176, 0.172, 0.195, 0.052, 0.008))
  fit(socket, cyl(socket, m.edge, 0, -0.003, 0, 0.081, 0.024, 0.087))
  ring(pod, m.steel, 0, 0.087, 0, 0.06, 0.004)
  const socketDepth = 0.105
  slab(head, m.soft, 0, 1.878, -0.096, 0.101, 0.077, 0.047, 0.013, 0.004)
  box(head, m.edge, 0, 1.882, -0.119, 0.092, 0.061, 0.013, 0.004)
  box(pod, m.black, 0, 0, 0.098, 0.094, 0.022, 0.003, 0.001)
  signal.position.z = 0.1
  signal.material.color.copy(m.black.color)
  return (_, point) => {
    // The native slide runs centre-to-centre. End it inside the socket
    // so it can't poke through the ceramic housing at long extensions.
    const length = Math.max(0.001, point.z - z0 - socketDepth)
    for (const arm of [c.boom, c.slide]) {
      arm.position.z = z0 + length / 2
      arm.scale.z = length
    }
    for (const wheel of wheels) wheel.rotation.y = -point.x / 0.023
    signal.material.emissive.copy(c.syringe[0].material.color)
  }
}
