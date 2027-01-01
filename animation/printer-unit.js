import { machines } from './machines.js?v=36'

// The Unit chassis uses the printer's existing motors, filament, tool dies
// and encoder. All dimensions use the rig's 100 mm units.
export function printerUnit({ model, bed, components: c }, kit) {
  const { T, m, add, mark, group, box, slab, cyl, rod, ring, label, removeMeshes, tau } = kit
  const { fixed, portal, bridge, shoe, panel, encoder, rotor, spool, housing, head } = c
  // Change the die metal only. Filament inserts keep their live ink material.
  const brass = c.dies[0].children[0].material
  const silver = kit.mat(0xd4dae0, 0.72, 0.24)
  silver.name = 'Satin silver nozzle'
  for (const die of c.dies) {
    for (const piece of die.children) if (piece.material === brass) piece.material = silver
  }
  const sides = [-1, 1],
    q = Math.PI / 2
  const dark = '#202327',
    light = '#eef1ed'
  const filament = spool.children.filter((o) => !o.userData.assemblyKey && !o.userData.assemblyRanges)
  for (const part of [fixed, portal, bridge, panel, housing, shoe, spool]) removeMeshes(part)
  spool.add(...filament)
  const section = (parent, key, create) => {
    const n = parent.children.length
    create()
    for (const part of parent.children.slice(n)) mark(part, key)
  }
  function disk(g, material, x, y, z, r, d, n = 48) {
    const mesh = cyl(g, material, x, y, z, r, d, r, n)
    mesh.rotation.x = q
    return mesh
  }
  function rim(g, material, x, y, z, r, t) {
    const mesh = ring(g, material, x, y, z, r, t)
    mesh.rotation.x = 0
    return mesh
  }
  function face(g, material, x, y, z, w, h, d, r) {
    const mesh = slab(g, material, x, y, z, w, d, h, r, Math.min(0.009, d * 0.29))
    mesh.rotation.x = q
    return mesh
  }
  // Extruded profiles, including actual through-cuts for the sheet parts.
  function sheet(g, material, z, depth, outline, cutouts = [], bevel = 0.004) {
    const shape = (points) => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    const path = shape(outline)
    path.holes = cutouts.map(shape)
    const geo = new T.ExtrudeGeometry(path, {
      depth: depth - 2 * bevel,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      bevelEnabled: bevel > 0,
    })
    return add(g, material, geo, 0, 0, z - depth * 0.5 + bevel, 'Profile')
  }
  function circle(x, y, r, n) {
    return Array.from({ length: n }, (_, i) => [
      x + r * Math.cos((i * tau) / n),
      y + r * Math.sin((i * tau) / n),
    ])
  }
  // Small service perforations are punched as a single draw call.
  function drill(g, material, x, y, z, w, h, nx, ny, r) {
    const holes = []
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const px = x + w * ((i + 0.5) / nx - 0.5),
          py = y + h * ((j + 0.5) / ny - 0.5)
        holes.push(circle(px, py, r, 10))
      }
    return sheet(
      g,
      material,
      z,
      0.012,
      [
        [x - w / 2, y - h / 2],
        [x + w / 2, y - h / 2],
        [x + w / 2, y + h / 2],
        [x - w / 2, y + h / 2],
      ],
      holes,
      0,
    )
  }
  function pin(g, x, y, z, r) {
    disk(g, m.steel, x, y, z, r, 0.011, 20)
    disk(g, m.void, x, y, z + 0.006, r * 0.51, 0.003, 6)
  }
  function skate(x, side, z, w, d) {
    section(portal, 'foot' + side, () => {
      slab(portal, m.void, x, 0.301, z, w, 0.081, d, 0.018, 0.005)
      slab(portal, m.edge, x, 0.355, z, w + 0.029, 0.048, d + 0.023, 0.019, 0.006)
    })
  }

  // Reuse the clickable encoder. The display sits on its own assembly track.
  function instrument() {
    const offset = 0.343
    panel.position.set(0.898, 0.181, 1.288)
    panel.rotation.x = -0.964
    encoder.position.x = offset + 0.256
    face(panel, m.body, 0, 0, -0.011, 1.534, 0.306, 0.149, 0.019)
    section(panel, 'display', () => {
      face(panel, m.void, offset - 0.115, 0, 0.065, 0.463, 0.17, 0.013, 0.024)
      const cv = document.createElement('canvas')
      cv.width = 500
      cv.height = 128
      const ctx = cv.getContext('2d')
      const map = new T.CanvasTexture(cv)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      const paint = new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.01, depthWrite: false })
      add(panel, paint, new T.PlaneGeometry(0.401, 0.103), offset - 0.115, 0, 0.073, 'Nozzle and speed')
      let prev = ''
      readout = (shot) => {
        const tool = shot.tool === 'Ribbon' ? 'RIB' : String(shot.tool ?? '0.4').replace(' mm', '')
        const speed = (shot.speed ?? 1) + '×'
        if (prev === tool + speed) return
        prev = tool + speed
        ctx.clearRect(0, 0, 500, 128)
        ctx.fillStyle = light
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.font = '86px Draft, monospace'
        ctx.fillText(tool, 8, 66, 193)
        ctx.textAlign = 'right'
        ctx.fillText(speed, 493, 66, 248)
        ctx.fillStyle = '#' + m.led.color.getHexString()
        ctx.fillRect(220, 27, 6, 74)
        map.needsUpdate = true
      }
    })
  }

  // The source feed exits a left-hand drum. Mirror both endpoints and the
  // resulting tube, including the independent offsets during assembly.
  function reverseFeed() {
    const line = model.children.find((o) => o.isMesh && filament.some((f) => f.material === o.material))
    if (!line) return
    const route = c.connectFeed
    line.scale.x = -1
    spool.rotation.y = Math.PI
    c.connectFeed = () => {
      const a = spool.position.x,
        b = head.position.x
      spool.position.x = -a - 2 * portal.position.x
      head.position.x = -b
      try {
        route()
      } finally {
        spool.position.x = a
        head.position.x = b
      }
    }
  }

  function axle(x, y) {
    spool.position.set(x, y, -0.345)
    reverseFeed()
    disk(portal, m.steel, x, y, -0.382, 0.052, 0.474)
    section(portal, 'endcap', () => {
      disk(portal, m.black, x, y, -0.147, 0.088, 0.04)
      disk(portal, m.accent, x, y, -0.123, 0.062, 0.015)
    })
  }

  let readout
  const follow = []
  bench()
  slab(fixed, m.black, 0, 0.29, 0, bed.width + 0.109, 0.042, bed.depth + 0.113, 0.028, 0.005)
  slab(fixed, m.steel, 0, 0.317, 0, bed.width + 0.048, 0.015, bed.depth + 0.053, 0.019, 0.003)
  hotEnd()
  return (shot, point) => {
    c.connectFeed()
    for (const move of follow) move(shot, point)
    readout(shot)
  }

  function bench() {
    const x = 1.91
    slab(fixed, m.body, 0, 0.248, 0, 3.17, 0.059, 2.273, 0.038, 0.007)
    for (const s of sides) {
      const u = s * x
      for (const k of sides) {
        section(fixed, 'corner' + s + (k < 0 ? 'back' : 'front'), () => {
          cyl(fixed, m.black, u, 0.04, k * 1.3, 0.12, 0.08)
          box(fixed, m.soft, u, 0.173, k * 1.3, 0.293, 0.203, 0.216, 0.012)
          disk(fixed, m.void, u, 0.167, k * 1.3 + 0.109, 0.052, 0.013)
          pin(fixed, u, 0.167, k * 1.3 + 0.12, 0.033)
          rod(fixed, m.body, [u, 0.188, k * 1.3], [s * 1.29, 0.245, k * 0.984], 0.059)
        })
      }
      viewRail(u, s)
      skate(u, s, -0.382, 0.312, 0.503)
      section(portal, 'post' + s, () => {
        for (const off of [-0.123, 0.123]) cyl(portal, m.steel, u + off, 0.869, -0.357, 0.031, 1.093)
        box(portal, m.edge, u, 0.863, -0.519, 0.216, 1.035, 0.077, 0.009)
      })
      section(bridge, 'bearing' + s, () => {
        face(bridge, m.body, u, 1.023, -0.287, 0.383, 0.348, 0.217, 0.031)
        disk(bridge, m.edge, u, 1.023, -0.164, 0.119, 0.042)
        const motor = group(bridge, u, 1.023, -0.131, 'Drive pulley')
        disk(motor, m.soft, 0, 0, 0, 0.089, 0.028)
        pin(motor, 0, 0, 0.019, 0.03)
        for (let i = 0; i < 3; i++) {
          const theta = (tau * i) / 3
          disk(
            motor,
            i ? m.edge : m.accent,
            0.059 * Math.cos(theta),
            0.059 * Math.sin(theta),
            0.017,
            0.013,
            0.008,
          )
        }
        follow.push(() => {
          motor.rotation.z = -shoe.position.x / 0.051
        })
      })
      section(portal, 'cap' + s, () => {
        box(portal, m.body, u, 1.379, -0.416, 0.368, 0.077, 0.379, 0.009)
        box(portal, m.edge, u, 1.419, -0.416, 0.111, 0.009, 0.176, 0.004)
        for (const dx of [-0.123, 0.123]) cyl(portal, m.edge, u + dx, 1.42, -0.355, 0.029, 0.01)
      })
      section(portal, 'motor' + s, () => {
        const key = group(portal, u, 1.433, -0.414, 'Z limit')
        box(key, m.accent, 0, 0, 0, 0.083, 0.036, 0.131, 0.007)
        box(key, m.void, 0, 0.019, -0.029, 0.041, 0.002, 0.009)
        follow.push(() => {
          key.position.z = -0.414 + 0.236 * bridge.position.y
        })
      })
      section(bridge, s < 0 ? 'lower' : 'upper', () => {
        rod(bridge, m.steel, [-x, 1.028 + s * 0.103, -0.242], [x, 1.028 + s * 0.103, -0.242], 0.036)
        box(bridge, m.void, 0, 1.028 + s * 0.051, -0.295, 3.624, 0.013, 0.061, 0.003)
      })
    }
    function viewRail(u, s) {
      section(fixed, 'guide' + s, () => {
        box(fixed, m.body, u, 0.177, -0.167, 0.242, 0.132, 2.929, 0.008)
        box(fixed, m.edge, u, 0.242, -0.194, 0.178, 0.028, 2.874, 0.003)
        rod(fixed, m.steel, [u, 0.259, -1.601], [u, 0.259, 1.19], 0.024)
      })
    }
    // The right cabinet displays the selected nozzle slot.
    face(portal, m.body, -x, 0.643, -0.365, 0.332, 0.534, 0.284, 0.013)
    box(portal, m.black, -x, 0.643, -0.221, 0.311, 0.502, 0.008)
    drill(portal, m.body, -x, 0.643, -0.209, 0.322, 0.521, 6, 10, 0.0154)
    face(portal, m.edge, x, 0.664, -0.334, 0.289, 0.484, 0.204, 0.012)
    label(portal, 'FDM', x, 0.725, -0.228, 0.228, 0.086, light, 'front')
    const dies = machines.printer.tools
    const cells = dies.map((_, i) =>
      label(portal, '0' + (i + 1), x, 0.587, -0.228, 0.231, 0.189, light, 'front'),
    )
    follow.push((shot) => {
      const id = Math.max(0, dies.indexOf(shot.tool))
      for (let n = 0; n < cells.length; n++) cells[n].visible = n === id
    })
    face(shoe, m.soft, 0, 1.064, -0.196, 0.443, 0.38, 0.132, 0.023)
    for (const s of sides)
      for (const h of [0.925, 1.131]) {
        const bush = rod(shoe, m.body, [s * 0.189, h, -0.242], [s * 0.263, h, -0.242], 0.053)
        bush.name = 'Linear bushing'
        rod(shoe, m.edge, [s * 0.248, h, -0.242], [s * 0.256, h, -0.242], 0.055)
      }
    // Perforated wheel and rear tab bracket share a square motor housing.
    axle(1.519, 1.746)
    sheet(portal, m.body, -0.582, 0.081, [
      [1.398, 1.88],
      [1.398, 1.647],
      [1.806, 1.313],
      [2.028, 1.338],
      [1.738, 1.88],
    ])
    const vents = []
    for (const [r, n] of [
      [0.183, 8],
      [0.277, 12],
    ])
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n
        vents.push(circle(r * Math.sin(a), r * Math.cos(a), 0.04, 15))
      }
    for (const s of sides)
      section(spool, 'flange' + s, () => {
        sheet(spool, m.body, 0.134 * s, 0.027, circle(0, 0, 0.35, 72), vents, 0)
        rim(spool, m.steel, 0, 0, s * 0.137, 0.345, 0.015)
        disk(spool, m.edge, 0, 0, 0.16 * s, 0.117, 0.024)
        box(spool, m.accent, 0, 0.131, s * 0.151, 0.016, 0.047, 0.008, 0.001)
        box(spool, m.accent, 0, 0.329, s * 0.152, 0.016, 0.029, 0.008, 0.001)
      })
    instrument()
    // The two small dials echo actual gantry coordinates. A spring-loaded
    // central telltale seats when the extruder makes contact with the bed.
    section(panel, 'display', () => {
      for (const s of sides) {
        const x = -0.455 + s * 0.193
        disk(panel, m.edge, x, 0.017, 0.07, 0.081, 0.019)
        disk(panel, m.void, x, 0.017, 0.081, 0.072, 0.01)
        const pointer = group(panel, x, 0.017, 0.088, 'Axis pointer')
        box(pointer, m.hi, 0, 0.027, 0, 0.009, 0.06, 0.005, 0.002)
        disk(pointer, m.steel, 0, 0, 0.002, 0.012, 0.006)
        label(panel, s < 0 ? 'X' : 'Y', x, -0.09, 0.065, 0.06, 0.053, dark, 'front')
        follow.push(() => {
          pointer.rotation.z = s < 0 ? -head.position.x * 1.49 : -head.position.z * 2.12
        })
      }
      disk(panel, m.void, -0.455, 0.017, 0.072, 0.077, 0.018)
      const feed = group(panel, -0.455, 0.017, 0.091, 'Feed indicator')
      disk(feed, m.accent, 0, 0, 0, 0.065, 0.038)
      disk(feed, m.led, 0, 0, 0.02, 0.023, 0.005)
      follow.push((_, point) => {
        feed.position.z = 0.082 + Math.min(1, Math.max(0, (point?.h ?? 0) / 0.05)) * 0.016
      })
      label(panel, 'E', -0.455, -0.09, 0.065, 0.06, 0.053, dark, 'front')
    })
    label(panel, 'XY-010', -0.08, 0.113, 0.065, 0.261, 0.05, dark, 'front')
    box(fixed, m.soft, 0.936, 0.206, 1.137, 1.16, 0.146, 0.183, 0.008)
  }

  function hotEnd() {
    for (const o of rotor.children) if (o.isMesh) o.material = m.edge
    face(housing, m.soft, 0, 0.63, 0.011, 0.434, 0.434, 0.25, 0.016)
    box(housing, m.accent, 0.14, 0.857, 0, 0.104, 0.023, 0.161, 0.005)
    for (const s of sides) for (const k of sides) pin(housing, s * 0.177, 0.628 + k * 0.176, 0.14, 0.018)
    section(housing, 'fan', () => {
      disk(housing, m.void, 0, 0.628, 0.139, 0.167, 0.014)
      rim(housing, m.steel, 0, 0.628, 0.156, 0.164, 0.012)
      disk(housing, m.black, 0, 0.628, 0.174, 0.061, 0.027)
      disk(housing, m.body, 0, 0.628, 0.191, 0.036, 0.014)
    })
    cyl(housing, m.steel, 0, 0.858, 0, 0.063, 0.105)
    cyl(housing, m.steel, 0, 0.91, 0, 0.043, 0.038)
    section(housing, 'heater', () => {
      cyl(housing, m.black, 0, 0.298, 0, 0.061, 0.281, 0.096)
      for (let i = 0; i < 5; i++) cyl(housing, m.steel, 0, 0.238 + i * 0.031, 0, 0.101, 0.014)
      slab(housing, m.steel, 0, 0.16, 0, 0.179, 0.089, 0.149, 0.017, 0.006)
      cyl(housing, m.black, 0, 0.105, 0, 0.062, 0.029)
      // Keep the octagon's corners inside the retaining sleeve.
      cyl(housing, m.steel, 0, 0.081, 0, 0.053, 0.039, 0.06, 8)
    })
  }
}
