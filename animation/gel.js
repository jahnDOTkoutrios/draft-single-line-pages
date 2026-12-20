import * as T from './vendor.js?v=6'
// The existing Three.js engine bundle also supplies the glTF physical material.
import { Qa as MeshPhysicalMaterial } from './engine-chunk.js'
import { penAt } from './sequence.js?v=12'

const finishes = {
  'Satin silicone': [0.34, 0],
  'Matte silicone': [0.72, 0],
  'Polished silicone': [0.16, 0],
  'Soft rubber': [0.86, 0],
  'Pearl silicone': [0.29, 0.18],
}

// A mesh's ordered triangles correspond to needle positions in the clip.
// Draw ranges support reverse seeks, interrupted passes and layered colours.
function deposits(root) {
  const buffers = new Map(),
    clips = new Map()
  function build(clip) {
    const pieces = []
    for (const body of clip.bodies || []) {
      const { shape, scale, height, glyph } = body
      if (!buffers.has(shape))
        buffers.set(shape, {
          position: new T.Float32BufferAttribute(shape.pos, 3),
          normal: new T.Float32BufferAttribute(shape.normal, 3),
        })
      const attributes = buffers.get(shape)
      let start = 0
      while (start < body.cuts.length) {
        const { color, tool } = penAt(clip, body.cuts[start].time)
        let end = start + 1
        while (end < body.cuts.length) {
          const next = penAt(clip, body.cuts[end].time)
          if (next.color !== color || next.tool !== tool) break
          end++
        }
        const offset = start ? body.cuts[start - 1].end : 0
        const geo = new T.BufferGeometry()
        geo.setAttribute('position', attributes.position)
        geo.setAttribute('normal', attributes.normal)
        geo.setIndex(shape.indices.slice(offset, body.cuts[end - 1].end))
        const [roughness, metalness] = finishes[tool] || finishes['Satin silicone']
        const mesh = new T.Mesh(
          geo,
          new MeshPhysicalMaterial({
            color,
            roughness,
            metalness,
            clearcoat: 0.22,
            clearcoatRoughness: 0.31,
          }),
        )
        mesh.position.set(glyph.x, 0.326 + body.elevation, glyph.z)
        mesh.scale.set(scale, height, scale)
        mesh.name = 'GelPrint'
        mesh.castShadow = mesh.receiveShadow = true
        root.add(mesh)
        pieces.push({ mesh, cuts: body.cuts, start, end, offset })
        start = end
      }
    }
    return pieces
  }
  return (shot, tip) => {
    if (!shot.timeline) return
    const active = new Set(shot.timeline.clips.slice(shot.layerStart, shot.index + 1))
    for (const [clip, pieces] of clips) {
      if (active.has(clip)) continue
      for (const { mesh } of pieces) {
        root.remove(mesh)
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      clips.delete(clip)
    }
    for (const clip of active) {
      if (!clips.has(clip)) clips.set(clip, build(clip))
      const time = clip === shot.timeline.clips[shot.index] ? tip.time : clip.points.at(-1).time
      for (const { mesh, cuts, start, end, offset } of clips.get(clip)) {
        let lo = start,
          hi = end
        while (lo < hi) {
          const mid = (lo + hi) >> 1
          if (cuts[mid].time <= time + 1e-8) lo = mid + 1
          else hi = mid
        }
        mesh.visible = lo > start
        mesh.geometry.setDrawRange(0, mesh.visible ? cuts[lo - 1].end - offset : 0)
      }
    }
  }
}

export function gel({ model, bed, group, plaque, detail }) {
  model.getObjectByName('A4').visible = false
  const w = bed.width,
    d = bed.depth,
    half = w / 2,
    front = d / 2,
    floor = 0.326,
    tank = 1.075
  const mat = (color, roughness = 0.45, metalness = 0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const shell = mat(0xf5f9ff, 0.24, 0.18),
    trim = mat(0x425060),
    dark = mat(0x273342)
  const steel = mat(0xd3e0ed, 0.21, 0.86),
    aqua = mat(0x43bce2),
    switchBlue = mat(0x227ca8)
  const tray = mat(0xdae6f4, 0.25, 0.18),
    seal = mat(0x9caec0)
  function piece(parent, geo, finish, x, y, z, name) {
    const mesh = new T.Mesh(geo, finish)
    mesh.position.set(x, y, z)
    mesh.castShadow = !finish.transparent
    mesh.receiveShadow = true
    if (name) mesh.name = name
    parent.add(mesh)
    return mesh
  }
  function box(parent, x, y, z, sx, sy, sz, r, finish, name) {
    const geo = r ? new T.RoundedBoxGeometry(sx, sy, sz, 2, r) : new T.BoxGeometry(sx, sy, sz)
    return piece(parent, geo, finish, x, y, z, name)
  }
  function cylinder(parent, x, y, z, top, bottom, height, finish, name) {
    return piece(parent, new T.CylinderGeometry(top, bottom, height, 32), finish, x, y, z, name)
  }
  function label(text, width, height, x, y, z) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 96
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#f5f9ff'
    ctx.fillRect(0, 0, 512, 96)
    ctx.fillStyle = '#334759'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '48px Draft, monospace'
    ctx.fillText(text, 256, 50, 495)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const tag = piece(model, new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map }), x, y, z)
    tag.rotation.x = -Math.PI / 2
  }
  box(model, 0, 0.11, 0, w + 0.86, 0.19, d + 0.83, 0.07, dark)
  box(model, 0, 0.235, 0, w + 0.95, 0.19, d + 0.88, 0.032, shell)
  box(model, 0, floor - 0.007, 0, w + 0.13, 0.037, d + 0.13, 0.018, seal)
  box(model, 0, floor + 0.008, 0, w + 0.054, 0.014, d + 0.054, 0.006, tray, 'BathTray')
  plaque({
    parent: model,
    x: -half + 0.4,
    y: 0.23,
    z: front + 0.441,
    width: 0.88,
    height: 0.104,
    machine: 'gel',
    dark: true,
  })

  // A recessed, illuminated reveal floats the upper deck over its plinth.
  const lightGuide = mat(0xbdefff, 0.2)
  lightGuide.emissive.setHex(0x4398ac)
  lightGuide.emissiveIntensity = 0.36
  box(model, 0, 0.151, front + 0.414, w + 0.52, 0.009, 0.016, 0.004, lightGuide)
  const glass = mat(0xa2c7ee, 0.14)
  Object.assign(glass, { transparent: true, opacity: 0.12, depthWrite: false, name: 'Diffuser' })
  glass.userData.opticalMedium = 'acrylic'
  for (const sign of [-1, 1]) {
    const side = box(model, sign * (half + 0.037), floor + tank / 2, 0, 0.023, tank, d + 0.102, 0.008, glass)
    const wall = box(model, 0, floor + tank / 2, sign * (front + 0.037), w + 0.054, tank, 0.023, 0.008, glass)
    side.renderOrder = wall.renderOrder = 4
    box(model, sign * (half + 0.037), floor + tank, 0, 0.013, 0.012, d + 0.083, 0.004, seal)
    box(model, 0, floor + tank, sign * (front + 0.037), w + 0.087, 0.012, 0.013, 0.004, seal)
  }
  // The intake slots sit below the lettering, near the front corner.
  const intake = cylinder(model, -half + 0.13, floor + 0.017, front - 0.13, 0.07, 0.07, 0.008, steel)
  for (let i = -1; i <= 1; i++)
    box(intake, 0, 0.0048, i * 0.022, 0.085 - 0.013 * Math.abs(i), 0.002, 0.009, 0.001, trim)

  const bath = new T.Group()
  bath.position.y = floor + 0.02
  model.add(bath)
  const fluid = detail.refract
    ? new MeshPhysicalMaterial({
        color: 0xf3faff,
        transmission: 0.95,
        ior: 1.345,
        thickness: 0.074,
        attenuationColor: 0x93c6ec,
        attenuationDistance: 0.64,
        roughness: 0.045,
      })
    : mat(0x95c6ee, 0.16)
  if (!detail.refract)
    Object.assign(fluid, { transparent: true, opacity: 0.17, depthWrite: false, name: 'Diffuser' })
  fluid.userData.opticalMedium = 'gel'
  const volume = box(bath, 0, 0.302, 0, w + 0.044, 0.604, d + 0.044, 0.009, fluid)
  volume.castShadow = false
  volume.renderOrder = 2
  // A shallow meniscus lifts the free surface at each wall.
  const surface = new T.PlaneGeometry(w + 0.04, d + 0.04, 42, 30)
  surface.rotateX(-Math.PI / 2)
  const pos = surface.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i)
    const edge = Math.max(0, Math.min(half - Math.abs(x), front - Math.abs(z)))
    pos.setY(i, 0.013 * Math.exp(-edge * 38) + 0.0025 * Math.sin(13 * x + 5 * z) * Math.cos(8 * z))
  }
  surface.computeVertexNormals()
  const skin = mat(0xb7d8ed, 0.09)
  Object.assign(skin, {
    transparent: true,
    opacity: detail.refract ? 0.075 : 0.18,
    depthWrite: false,
    name: 'Diffuser',
  })
  piece(bath, surface, skin, 0, 0.605, 0, 'GelMeniscus').renderOrder = 3
  // Sparse trapped microbubbles make the liquid level visible against the tray.
  const bubbleMat = mat(0xf2fbff, 0.17, 0.16)
  Object.assign(bubbleMat, { transparent: true, opacity: 0.36, depthWrite: false, name: 'Diffuser' })
  for (let i = 1; i <= 25; i++) {
    const fract = (x) => x - Math.floor(x)
    const x = (fract(i * 0.75487766) - 0.5) * (w - 0.06)
    const z = (fract(i * 0.56984029) - 0.5) * (d - 0.06)
    const r = 0.003 + 0.004 * fract(i * 0.417)
    const bubble = piece(
      bath,
      new T.SphereGeometry(r, 8, 6),
      bubbleMat,
      x,
      0.05 + 0.52 * fract(i * 0.41421356),
      z,
    )
    bubble.renderOrder = 3
  }
  for (let i = 0; i <= 12; i++) {
    const len = i % 3 ? 0.041 : 0.085
    box(model, -half + 0.09 + len / 2, floor + 0.07 + i * 0.075, front + 0.05, len, 0.006, 0.002, 0, seal)
  }

  // Rear-mounted Cartesian slide leaves three sides of the vessel open.
  const railZ = -front - 0.23,
    railY = 1.79
  for (const s of [-1, 1]) {
    box(model, s * (half + 0.13), 1.045, railZ, 0.17, 1.51, 0.21, 0.033, shell)
    box(model, s * (half + 0.13), railY, railZ, 0.21, 0.21, 0.27, 0.04, trim)
  }
  box(model, 0, railY, railZ, w + 0.29, 0.14, 0.19, 0.022, shell)
  const rod = cylinder(model, 0, railY, railZ + 0.107, 0.025, 0.025, w + 0.23, steel)
  rod.rotation.z = Math.PI / 2
  const driveX = half + 0.14
  box(model, driveX, railY + 0.025, railZ - 0.076, 0.27, 0.235, 0.27, 0.035, shell)
  for (let slot = -2; slot <= 2; slot++)
    box(model, driveX + slot * 0.032, railY + 0.144, railZ - 0.085, 0.013, 0.003, 0.134, 0.001, dark)
  for (const sign of [-1, 1]) {
    const x = sign * (half + 0.13)
    box(model, x, 0.369, railZ, 0.21, 0.09, 0.25, 0.025, seal)
    for (const z of [-front - 0.27, front + 0.25])
      cylinder(model, sign * (half + 0.31), 0.33, z, 0.024, 0.024, 0.008, steel)
  }
  const saddle = new T.Group()
  model.add(saddle)
  box(saddle, 0, railY + 0.014, railZ, 0.28, 0.23, 0.32, 0.035, trim)
  const boom = box(saddle, 0, railY + 0.07, 0, 0.095, 0.09, 1, 0.015, steel)
  const slide = box(saddle, 0, railY + 0.124, 0, 0.036, 0.013, 1, 0.003, dark)
  const headbox = box(saddle, 0, railY + 0.045, 0, 0.24, 0.18, 0.19, 0.042, shell)
  cylinder(group, 0, 0.52, 0, 0.068, 0.047, 0.105, aqua)
  cylinder(group, 0, 0.23, 0, 0.011, 0.006, 0.46, steel)
  cylinder(group, 0, 0.46, 0, 0.039, 0.012, 0.05, steel)
  const quill = cylinder(saddle, 0, 0, 0, 0.036, 0.036, 1, steel)
  const cartridge = cylinder(group, 0, 0.7, 0, 0.063, 0.063, 0.27, mat(0x1397d2, 0.28))
  for (const h of [0.575, 0.845]) cylinder(group, 0, h, 0, 0.077, 0.077, 0.032, trim)
  cylinder(group, 0, 0.94, 0, 0.023, 0.023, 0.17, steel)
  cylinder(group, 0, 1.035, 0, 0.072, 0.072, 0.027, shell)
  // The soft feed hose follows carriage travel without stretching its ferrules.
  const feed = new T.BufferGeometry(),
    segments = 28,
    sides = 8
  const hosePos = new T.Float32BufferAttribute(new Float32Array((segments + 1) * sides * 3), 3)
  feed.setAttribute('position', hosePos)
  const indices = []
  for (let i = 0; i < segments; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  feed.setIndex(indices)
  piece(saddle, feed, dark, 0, 0, 0)
  const curve = new T.CatmullRomCurve3(Array.from({ length: 5 }, () => new T.Vector3()))
  const tangent = new T.Vector3(),
    lateral = new T.Vector3(),
    vertical = new T.Vector3()
  const axis = new T.Vector3(1, 0, 0),
    center = new T.Vector3()
  function hose(z, y) {
    const points = curve.points
    points[0].set(-0.08, railY + 0.1, railZ)
    points[1].set(-0.11, railY + 0.24, railZ + 0.065)
    points[2].set(-0.09, Math.max(railY + 0.23, y + 0.13), (railZ + z) / 2)
    points[3].set(-0.042, y + 0.13, z + 0.014)
    points[4].set(0, y, z)
    for (let i = 0; i <= segments; i++) {
      curve.getPoint(i / segments, center)
      curve.getTangent(i / segments, tangent)
      lateral.crossVectors(tangent, axis).normalize()
      vertical.crossVectors(tangent, lateral)
      for (let j = 0; j < sides; j++) {
        const a = (2 * Math.PI * j) / sides,
          r = 0.014 * Math.cos(a),
          t = 0.014 * Math.sin(a)
        hosePos.setXYZ(
          i * sides + j,
          center.x + r * lateral.x + t * vertical.x,
          center.y + r * lateral.y + t * vertical.y,
          center.z + r * lateral.z + t * vertical.z,
        )
      }
    }
    hosePos.needsUpdate = true
    feed.computeVertexNormals()
    feed.computeBoundingBox()
    feed.computeBoundingSphere()
  }
  let lastZ, lastH
  const drainX = half - 0.86,
    drainZ = front + 0.263
  box(model, drainX, 0.337, drainZ, 0.222, 0.028, 0.133, 0.018, trim)
  const drain = box(model, drainX, 0.365, drainZ, 0.192, 0.046, 0.11, 0.019, switchBlue, 'Drain_key')
  label('DRAIN', 0.19, 0.041, drainX, 0.332, drainZ + 0.11)
  const lamp = cylinder(model, drainX - 0.17, 0.337, drainZ, 0.018, 0.018, 0.012, aqua.clone())
  const print = deposits(model)
  return (shot, point) => {
    const fill = shot.gelLevel ?? (shot.drained ? 0 : 1)
    bath.visible = fill > 0.005
    bath.scale.y = 1.59 * Math.max(0.001, fill)
    drain.position.y = 0.349 + 0.016 * fill
    lamp.material.color.setHex(fill > 0.5 ? 0x38c6ff : 0x879baa)
    saddle.position.x = point.x
    const reach = point.z - railZ
    for (const arm of [boom, slide]) {
      arm.position.z = railZ + reach / 2
      arm.scale.z = reach
    }
    headbox.position.z = point.z
    const coupling = 0.326 + point.h + 0.85
    quill.position.set(0, (coupling + railY) / 2, point.z)
    quill.scale.y = Math.max(0.002, Math.abs(railY - coupling))
    if (point.z !== lastZ || point.h !== lastH) {
      hose(point.z, 0.326 + point.h + 1.049)
      lastZ = point.z
      lastH = point.h
    }
    cartridge.material.color.set(shot.color)
    print(shot, point)
  }
}
