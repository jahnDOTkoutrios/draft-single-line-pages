// The original dial remains the moving part. Each stationary index lives
// one level higher, so its calibration survives speed changes and scrubbing.
export function knobs({ machine, model }, kit) {
  const { m, group, cyl, box, ring, fit, removeMeshes } = kit
  const gel = machine === 'gel',
    panel = machine === 'printer'
  const dials = gel ? ['Feed_dial', 'Nozzle_dial', 'Amount_dial'] : ['Feed_dial']
  let refresh
  for (const id of dials) {
    const dial = model.getObjectByName(id)
    if (!dial) continue
    const r = gel ? 0.091 : panel ? 0.099 : 0.112
    const base = gel ? -0.021 : panel ? -0.02 : -0.033
    const ref = group(dial.parent, ...dial.position.toArray(), 'Bezel')
    if (panel) ref.rotation.x = Math.PI / 2
    const scale = group(ref, 0, base, 0, 'Graduation')
    removeMeshes(dial)
    if (dial.isMesh) {
      dial.rotation.set(0, 0, 0)
      fit(dial, cyl(dial, m.black, 0, base + 0.011, 0, r * 0.83, 0.021))
    }
    const knob = group(dial, 0, 0, 0, 'Encoder')
    if (panel) knob.rotation.x = Math.PI / 2
    cyl(scale, m.void, 0, 0.003, 0, r + 0.012, 0.011)
    ring(scale, m.steel, 0, 0.009, 0, r + 0.007, 0.003)
    if (!gel) {
      const stops = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4]
      for (const rate of stops) {
        const angle = Math.log2(rate) * 0.95 * (panel ? -1 : 1)
        const at = r + 0.026
        const p = box(
          scale,
          m.black,
          Math.sin(angle) * at,
          0.003,
          -Math.cos(angle) * at,
          rate === 1 ? 0.009 : 0.005,
          0.003,
          rate === 1 ? 0.024 : 0.013,
        )
        p.rotation.y = -angle
      }
    }

    const h = gel ? 0.066 : panel ? 0.065 : 0.084
    const rotor = group(knob, 0, base + 0.012, 0, 'Grip')
    const amount = id === 'Amount_dial'
    const accent = amount ? m.edge.clone() : m.accent
    if (amount) refresh = () => accent.color.setHex(dial.userData.enabled ? m.edge.color.getHex() : 0x77808a)
    encoder(rotor, accent, r, h, kit)
  }
  return refresh
}

// Zero points to -Z. The finger grip turns with the spindle.
function encoder(p, a, r, h, { m, key, add, T, cyl, slab, ring, group, box, mat, tau }) {
  const disc = (mat, y, radius, height, top = radius, n = 72) =>
    cyl(p, mat, 0, h * y, 0, r * radius, h * height, r * top, n)
  const pin = (mat, y, z, radius, height) => cyl(p, mat, 0, h * y, r * z, r * radius, h * height)
  const spec = (mat, y, z, w, d, thick = 0.025) => box(p, mat, 0, y * h, r * z, r * w, h * thick, r * d, 0.0009)
  const turn = (mat, line, n = 80) =>
    add(
      p,
      mat,
      new T.LatheGeometry(
        line.map(([x, y]) => new T.Vector2(r * x, h * y)),
        n,
      ),
    )
  const brushed = key !== 'span' ? mat(0xd5d9da, 0.66, 0.32) : null
  disc(m.black, 0.057, 0.928, 0.126)
  if (key === 'unit') {
    disc(m.soft, 0.183, 0.959, 0.167)
    disc(m.ink, 0.48, 0.95, 0.489)
    const geo = new T.CylinderGeometry(0.972 * r, 0.972 * r, 0.494 * h, 114, 1, true)
    const pos = geo.attributes.position
    for (let j = 0; j <= 1; j++)
      for (let i = 1; i < 114; i += 2) {
        const k = i + 115 * j
        pos.setXYZ(k, pos.getX(k) * 0.944, pos.getY(k), pos.getZ(k) * 0.944)
      }
    geo.computeVertexNormals()
    add(p, brushed, geo, 0, 0.487 * h, 0)
    disc(brushed, 0.765, 0.969, 0.094, 0.89)
    disc(m.body, 0.82, 0.884, 0.038)
    spec(m.ink, 0.849, -0.507, 0.061, 0.693)
    pin(a, 0.859, 0, 0.226, 0.059)
  } else if (key === 'span') {
    // Flush negative finger cup. Its shadow rotates with the aluminium disc.
    const disk = new T.Shape()
    disk.absarc(0, 0, 0.975 * r, 0, tau, false)
    const cup = new T.Shape()
    cup.absarc(0, 0.533 * r, 0.247 * r, 0, tau, true)
    disk.holes.push(cup)
    const geo = new T.ExtrudeGeometry(disk, {
      depth: h * 0.366,
      bevelSize: 0.001,
      bevelThickness: 0.001,
      curveSegments: 48,
    })
    add(p, m.body, geo, 0, h * 0.121, 0).rotation.x = -Math.PI / 2
    pin(a, 0.137, -0.533, 0.254, 0.063)
    spec(m.edge, 0.501, 0.816, 0.012, 0.296)
  } else if (key === 'profile') {
    disc(m.soft, 0.192, 0.957, 0.127)
    disc(m.edge, 0.259, 0.795, 0.078)
    disc(brushed, 0.416, 0.285, 0.401, 0.251)
    turn(brushed, [
      [0.747, 0.362],
      [0.891, 0.362],
      [0.957, 0.395],
      [0.987, 0.456],
      [0.987, 0.651],
      [0.924, 0.708],
      [0.741, 0.708],
      [0.704, 0.662],
      [0.704, 0.414],
      [0.747, 0.362],
    ])
    for (let i = 0; i < 3; i++) {
      const spoke = group(p)
      spoke.rotation.y = (i * tau) / 3
      slab(spoke, brushed, 0, 0.536 * h, -0.467 * r, 0.16 * r, 0.141 * h, 0.58 * r, 0.026 * r, 0.002)
    }
    disc(m.ink, 0.632, 0.131, 0.057, 0.13, 6)
    pin(m.steel, 0.856, -0.844, 0.092, 0.382)
    pin(a, 1.011, -0.844, 0.116, 0.239)
    pin(brushed, 1.136, -0.844, 0.089, 0.018)
  }
}
