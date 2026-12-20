import * as T from './vendor.js?v=6'
// The existing Three.js engine bundle also supplies the glTF physical material.
import { Qa as MeshPhysicalMaterial } from './engine-chunk.js'
import { gelKey, siliconeTint } from './gel-light.js'
import { defaultGelForm } from './gel-profiles.js'
import { penAt } from './sequence.js?v=14'

const finishes = {
  // Roughness, metallic component, satin sheen, clear coating.
  'Satin silicone': [0.68, 0.06, 0.46, 0.19],
  'Matte silicone': [0.86, 0, 0.21, 0.025],
  'Polished silicone': [0.24, 0, 0.12, 0.53],
  'Soft rubber': [0.95, 0, 0.39, 0.015],
  'Pearl silicone': [0.43, 0.22, 0.56, 0.27],
}

// Keep a broad, view-dependent roll of light on the lit silhouette.
// Use the actual shadow-casting lamp so the edge follows the orbit.
function softEdge(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
      #if NUM_DIR_LIGHTS > 0
        float glancing = 1.0 - saturate(dot(normal, geometryViewDir));
        float wrap = smoothstep(-0.45,0.65,dot(normal,directionalLights[0].direction));
        vec3 highlight = mix(vec3(0.37,0.76,1.0),diffuse,0.54);
        outgoingLight += highlight * glancing * glancing * (0.055 + 0.47 * wrap);
      #endif
      #include <opaque_fragment>
    `,
  )
}

function silicone() {
  const material = new MeshPhysicalMaterial({ vertexColors: true })
  material.onBeforeCompile = softEdge
  material.sheenColor.setHex(0xc1e8fb)
  material.sheenRoughness = 0.58
  material.specularColor.setHex(0xe0f3ff)
  material.emissive.setHex(0x061120)
  return material
}

function finish(material, tool, color) {
  const [roughness, metalness, sheen, coating] = finishes[tool] || finishes['Satin silicone']
  material.color.set(siliconeTint(color))
  material.roughness = roughness
  material.metalness = metalness
  material.sheen = sheen
  material.clearcoat = coating
  material.clearcoatRoughness = roughness * 0.78
  return material
}

// Simulate the longer path through pigmented silicone on the side facing
// away from the key. This soft falloff is fixed to the bed. The physical
// material still reflects the room and lights as the camera moves.
const key = new T.Vector3(...gelKey).normalize()
function absorption(normals, ratio) {
  // The path tracer merges these with white RGBA attributes on the chassis.
  const rgb = new Float32Array(normals.count * 4)
  const n = new T.Vector3()
  for (let i = 0; i < normals.count; i++) {
    n.fromBufferAttribute(normals, i)
    n.y *= ratio
    const light = T.MathUtils.smoothstep(n.normalize().dot(key), -0.5, 0.82)
    rgb[i * 4] = 0.11 + 0.89 * light
    rgb[i * 4 + 1] = 0.09 + 0.91 * light
    rgb[i * 4 + 2] = 0.125 + 0.875 * light
    rgb[i * 4 + 3] = 1
  }
  return new T.Float32BufferAttribute(rgb, 4)
}

// A mesh's ordered triangles correspond to needle positions in the clip.
// Draw ranges support reverse seeks, interrupted passes and layered colours.
function deposits(root) {
  const buffers = new WeakMap(),
    clips = new Map()
  const bead = new T.Mesh(new T.SphereGeometry(1, 32, 16), silicone())
  bead.geometry.setAttribute('color', absorption(bead.geometry.attributes.normal, 1))
  bead.name = 'GelPrint'
  bead.castShadow = bead.receiveShadow = true
  bead.visible = false
  root.add(bead)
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
      // A shallow bath can compress the full text vertically. Inverse
      // scaling puts the normals back into the light's coordinate system.
      const ratio = scale / height
      if (attributes.ratio !== ratio) {
        attributes.ratio = ratio
        attributes.color = absorption(attributes.normal, ratio)
      }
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
        geo.setAttribute('color', attributes.color)
        const limit = body.cuts[end - 1].end
        geo.setIndex(
          offset === 0 && limit === shape.indices.length ? shape.indices : shape.indices.slice(offset, limit),
        )
        const material = finish(silicone(), tool, color)
        const mesh = new T.Mesh(geo, material)
        // The underside is printed first and remains visible from above
        // until the nozzle finishes the upper face.
        if (shape.courses) mesh.material.side = T.DoubleSide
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
    bead.visible = false
    if (!shot.timeline) return
    // Close the growing strand at the needle, including between two samples.
    const live = shot.timeline.clips[shot.index]
    const radius = live.bodies?.[0]?.bead
    if (radius && tip.ink && tip.time < live.points.at(-1).time) {
      const { color, tool } = penAt(live, tip.time)
      finish(bead.material, tool, color)
      bead.position.set(tip.x, 0.326 + tip.h, tip.z)
      bead.scale.setScalar(radius)
      bead.visible = true
    }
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
  const tray = mat(0xf3faff, 0.46, 0.06),
    seal = mat(0x9caec0)
  shell.emissive.setHex(0x474e53)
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
  const diffuser = box(model, 0, floor + 0.008, 0, w + 0.054, 0.014, d + 0.054, 0.006, tray, 'BathTray')
  // Soft falloff from the frosted back edge to the front of the bath.
  const corners = diffuser.geometry.attributes.position
  const colours = new Float32Array(corners.count * 4)
  for (let i = 0; i < corners.count; i++) {
    const falloff = T.MathUtils.clamp(0.5 + 0.63 * corners.getX(i) / w + 0.37 * corners.getZ(i) / d, 0, 1)
    colours.set([1 - 0.5 * falloff, 1 - 0.31 * falloff, 1 - 0.16 * falloff, 1], 4 * i)
  }
  diffuser.geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 4))
  tray.vertexColors = true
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
  box(model, 0, 0.133, front + 0.414, w + 0.52, 0.009, 0.016, 0.004, lightGuide)
  const glass = mat(0x80bbd6, 0.18)
  Object.assign(glass, { transparent: true, opacity: 0.095, depthWrite: false, name: 'Diffuser' })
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
        color: 0xf0faff,
        transmission: 0.985,
        ior: 1.345,
        thickness: 0.038,
        attenuationColor: 0x82c9eb,
        attenuationDistance: 0.64,
        roughness: 0.006,
      })
    : mat(0x85c6e7, 0.16)
  if (!detail.refract)
    Object.assign(fluid, { transparent: true, opacity: 0.14, depthWrite: false, name: 'Diffuser' })
  fluid.userData.opticalMedium = 'gel'
  // Keep the walls and the free surface in one closed, refractive volume.
  // Only its upper grid deforms. A coarse grid is enough for the software view.
  const liquidDepth = 0.96
  const density = detail.full ? 21 : 11
  const surface = new T.BoxGeometry(
    w + 0.044,
    liquidDepth,
    d + 0.044,
    Math.min(96, Math.ceil(w * density)),
    1,
    Math.min(96, Math.ceil(d * density)),
  )
  surface.translate(0, liquidDepth / 2, 0)
  const volume = piece(bath, surface, fluid, 0, 0, 0)
  volume.castShadow = false
  volume.renderOrder = 2
  const { position: pos, normal } = surface.attributes
  const surfacePoints = []
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < liquidDepth / 2) continue
    const x = pos.getX(i),
      z = pos.getZ(i)
    const edge = Math.max(0, Math.min(half - Math.abs(x), front - Math.abs(z)) + 0.022)
    const rim = Math.exp(-edge * 38)
    const rest = liquidDepth + 0.017 * rim + 0.0025 * (1 - rim) * Math.sin(13 * x + 5 * z) * Math.cos(8 * z)
    pos.setY(i, rest)
    if (normal.getY(i) > 0) surfacePoints.push({ i, x, z, rest, weight: 1 - rim })
  }
  surface.computeVertexNormals()
  // A meniscus climbs the cannula and relaxes into a shallow trough. It is
  // evaluated from the current pose so a backwards seek gives the same frame.
  let contact = 0,
    contactX,
    contactZ
  function wetNeedle(point, level) {
    const next = T.MathUtils.smoothstep(level + 0.02 - point.h, -0.005, 0.045)
    if (contact === next && (!next || (point.x === contactX && point.z === contactZ))) return
    contact = next
    contactX = point.x
    contactZ = point.z
    for (const { i, x, z, rest, weight } of surfacePoints) {
      const radiusSq = ((x - contactX) ** 2 + (z - contactZ) ** 2) / 0.0064
      const rise = radiusSq < 10 ? (1 - radiusSq) * Math.exp(-radiusSq) : 0
      pos.setY(i, rest + 0.024 * contact * weight * rise)
    }
    pos.needsUpdate = true
    surface.computeVertexNormals()
  }
  // Trapped bubbles descend with the gel. Scaling just the volume keeps
  // each sphere round even in the final millimetres of a drain.
  const bubbleMat = mat(0xf2fbff, 0.17, 0.16)
  Object.assign(bubbleMat, { transparent: true, opacity: 0.36, depthWrite: false, name: 'Diffuser' })
  const bubbleGeometry = new T.SphereGeometry(1, 8, 6)
  const bubbles = []
  const fract = (x) => x - Math.floor(x)
  for (let i = 1; i <= 25; i++) {
    const x = (fract(i * 0.75487766) - 0.5) * (w - 0.06)
    const z = (fract(i * 0.56984029) - 0.5) * (d - 0.06)
    const r = 0.003 + 0.004 * fract(i * 0.417)
    const bubble = piece(bath, bubbleGeometry, bubbleMat, x, 0, z)
    bubble.scale.setScalar(r)
    bubble.renderOrder = 3
    bubbles.push({ bubble, fraction: 0.08 + 0.84 * fract(i * 0.41421356) })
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
  box(saddle, 0, railY + 0.137, railZ, 0.254, 0.024, 0.286, 0.011, shell)
  cylinder(saddle, -0.08, railY + 0.16, railZ, 0.028, 0.034, 0.032, steel)
  const boom = box(saddle, 0, railY + 0.07, 0, 0.095, 0.09, 1, 0.015, steel)
  const slide = box(saddle, 0, railY + 0.124, 0, 0.036, 0.013, 1, 0.003, dark)
  // The barrel and pressure line ride the horizontal slide. Only the two
  // concentric steel tubes enter the tank, even at the bottom of the stroke.
  const head = new T.Group()
  saddle.add(head)
  box(head, 0, railY + 0.045, 0, 0.24, 0.18, 0.21, 0.04, shell)
  box(head, 0, railY - 0.047, 0, 0.204, 0.025, 0.164, 0.01, trim)
  const pressure = lightGuide.clone()
  box(head, 0, railY + 0.045, 0.105, 0.084, 0.014, 0.006, 0.003, pressure)
  cylinder(head, 0, railY + 0.145, 0, 0.052, 0.056, 0.021, trim)
  cylinder(head, 0, railY + 0.17, 0, 0.028, 0.033, 0.03, steel)
  const barrel = mat(0x1397d2, 0.2)
  cylinder(head, 0, 1.625, 0, 0.061, 0.061, 0.196, barrel)
  for (const y of [1.525, 1.725]) cylinder(head, 0, y, 0, 0.073, 0.073, 0.026, steel)
  for (let mark = 0; mark <= 6; mark++) {
    const length = mark % 3 === 0 ? 0.036 : 0.018
    box(head, 0.018 - length / 2, 1.55 + mark * 0.025, 0.06, length, 0.004, 0.004, 0, shell)
  }
  const socketY = floor + tank + 0.06
  const guideTube = cylinder(head, 0, 0, 0, 0.016, 0.016, 1, steel)
  const needle = cylinder(group, 0, 0, 0, 0.009, 0.009, 1, steel)
  const bevel = 0.022

  // The drive stays on the carriage. The matching die rides the end of the
  // telescoping needle, with its outlet centred on the sampled print point.
  function nozzle(name) {
    const drive = new T.Group()
    drive.name = name + ' drive'
    drive.position.y = socketY
    head.add(drive)
    const die = new T.Group()
    die.name = name + ' die'
    group.add(die)
    return { drive, die }
  }
  const fine = nozzle('Needle')
  cylinder(fine.drive, 0, 0.031, 0, 0.059, 0.035, 0.043, aqua)
  cylinder(fine.drive, 0, 0, 0, 0.034, 0.025, 0.021, trim)
  cylinder(fine.die, 0, bevel / 2, 0, 0.009, 0.004, bevel, steel)
  cylinder(fine.die, 0, 0.001, 0, 0.0042, 0.0042, 0.002, barrel)

  const straight = nozzle('Straight')
  box(straight.drive, 0, 0.033, 0, 0.131, 0.044, 0.106, 0.013, shell)
  box(straight.drive, 0, 0.033, 0.053, 0.069, 0.009, 0.002, 0, switchBlue)
  cylinder(straight.drive, 0, 0, 0, 0.044, 0.026, 0.024, steel)
  box(straight.die, 0, 0.012, 0, 0.031, 0.022, 0.017, 0.005, steel)
  box(straight.die, 0, 0.001, 0, 0.022, 0.002, 0.006, 0, barrel)

  // The stripe on the rotary collet is aligned with the wide axis of the die.
  const twist = nozzle('Twist')
  cylinder(twist.drive, 0, 0.033, 0, 0.079, 0.079, 0.04, dark)
  cylinder(twist.drive, 0, 0.009, 0, 0.076, 0.039, 0.01, steel)
  cylinder(twist.drive, 0, -0.003, 0, 0.039, 0.024, 0.015, trim)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const mark = box(twist.drive, 0, 0.033, 0, i ? 0.006 : 0.023, 0.039, 0.004, 0, i ? trim : lightGuide)
    mark.rotation.y = a
    mark.translateZ(0.079)
  }
  cylinder(twist.die, 0, 0.014, 0, 0.012, 0.012, 0.017, steel)
  cylinder(twist.die, 0, 0.0035, 0, 0.01, 0.008, 0.005, trim).scale.set(0.7, 1, 1.6)
  cylinder(twist.die, 0, 0.001, 0, 0.006, 0.006, 0.002, barrel).scale.set(0.65, 1, 1.8)

  // The arc drive has a transverse axle. The feed itself must stay vertical
  // as the carriage follows the sweep, even at the edge of the glass.
  const revolve = nozzle('Revolve')
  box(revolve.drive, 0, 0.024, 0, 0.1, 0.062, 0.104, 0.018, shell)
  cylinder(revolve.drive, 0, -0.009, 0, 0.038, 0.029, 0.01, steel)
  const axle = new T.Group()
  axle.position.y = 0.011
  revolve.drive.add(axle)
  for (const sign of [-1, 1]) {
    cylinder(axle, sign * 0.058, 0, 0, 0.047, 0.047, 0.021, trim).rotation.z = Math.PI / 2
    cylinder(axle, sign * 0.07, 0, 0, 0.038, 0.038, 0.006, aqua).rotation.z = Math.PI / 2
    cylinder(axle, sign * 0.075, 0, 0, 0.013, 0.013, 0.005, steel).rotation.z = Math.PI / 2
    box(axle, sign * 0.074, 0, 0.025, 0.003, 0.009, 0.022, 0, shell)
  }
  cylinder(revolve.die, 0, 0.014, 0, 0.012, 0.007, 0.019, steel)
  cylinder(revolve.die, 0, 0.01, 0, 0.009, 0.009, 0.016, trim).rotation.z = Math.PI / 2
  cylinder(revolve.die, 0, 0.001, 0, 0.005, 0.005, 0.002, barrel)

  const nozzles = { extrude: straight, twist, revolve }
  const assemblies = [fine, straight, twist, revolve]
  function setNozzle(form, roll = 0) {
    const selected = nozzles[form] ?? fine
    for (const part of assemblies) part.drive.visible = part.die.visible = part === selected
    // Sample roll directly so a scrub or reverse seek also restores the marks.
    if (selected === twist) twist.drive.rotation.y = twist.die.rotation.y = roll
    if (selected === revolve) axle.rotation.x = roll
  }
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
  function hose(z) {
    const points = curve.points
    points[0].set(-0.08, railY + 0.17, railZ)
    points[1].set(-0.1, railY + 0.29, railZ + 0.05)
    points[2].set(-0.06, railY + 0.345, (railZ + z) / 2)
    points[3].set(-0.012, railY + 0.29, z - 0.05)
    points[4].set(0, railY + 0.18, z)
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
  let lastZ, lastFill
  const drainX = half - 0.86,
    drainZ = front + 0.263
  box(model, drainX, 0.337, drainZ, 0.222, 0.028, 0.133, 0.018, trim)
  const drain = box(model, drainX, 0.365, drainZ, 0.192, 0.046, 0.11, 0.019, switchBlue, 'Drain_key')
  label('DRAIN', 0.19, 0.041, drainX, 0.332, drainZ + 0.11)
  const lamp = cylinder(model, drainX - 0.17, 0.337, drainZ, 0.018, 0.018, 0.012, aqua.clone())
  for (let step = -2; step <= 2; step++) {
    const angle = step * 0.95
    const x = half - 0.47 - 0.132 * Math.sin(angle)
    const z = front + 0.267 - 0.132 * Math.cos(angle)
    box(model, x, 0.331, z, 0.007, 0.003, step === 0 ? 0.031 : 0.018, 0, trim).rotation.y = angle
  }
  const print = deposits(model)
  return (shot, point) => {
    setNozzle(shot.gelForm ?? shot.timeline?.clips[shot.index]?.shot.gelForm ?? defaultGelForm, point.roll)
    const fill = shot.gelLevel ?? (shot.drained ? 0 : 1)
    const level = liquidDepth * fill
    if (fill !== lastFill) {
      bath.visible = fill > 0.005
      volume.scale.y = Math.max(0.001, fill)
      for (const { bubble, fraction } of bubbles) {
        bubble.position.y = level * fraction
        bubble.visible = Math.min(fraction, 1 - fraction) * level > bubble.scale.x
      }
      drain.position.y = 0.349 + 0.016 * fill
      lamp.material.color.setHex(fill > 0.5 ? 0x38c6ff : 0x879baa)
      lastFill = fill
    }
    if (bath.visible) wetNeedle(point, level)
    saddle.position.x = point.x
    const reach = point.z - railZ
    for (const arm of [boom, slide]) {
      arm.position.z = railZ + reach / 2
      arm.scale.z = reach
    }
    head.position.z = point.z
    const extension = Math.max(0.002, socketY - floor - point.h - bevel)
    guideTube.scale.y = extension * 0.38
    guideTube.position.y = socketY - guideTube.scale.y / 2
    needle.scale.y = extension - guideTube.scale.y
    needle.position.y = bevel + needle.scale.y / 2
    if (point.z !== lastZ) {
      hose(point.z)
      lastZ = point.z
    }
    pressure.emissiveIntensity = point.ink ? 1.35 : 0.08
    barrel.color.set(siliconeTint(shot.color))
    print(shot, point)
  }
}
