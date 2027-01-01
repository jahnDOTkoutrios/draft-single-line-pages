import { rotaryPen } from './rotary-pen.js?v=2'
import { restingNib } from './sequence.js?v=27'
import { rigPlayer } from './rig-presets.js'
import { copyPixels } from './readback.js'
import { enableP3, inkSpace, materialInk } from './ink-color.js'
import { machinePlate } from './mill.js?v=5'
import { machines, doublePen, nibOffset, secondInk } from './machines.js?v=36'
import { drill } from './drill.js?v=5'
import { printer } from './printer.js?v=7'
import { gel } from './gel.js?v=30'
import { cyclesLighting } from './cycles.js?v=6'
import { machinePanel } from './panel.js?v=5'
import { gelKey } from './gel-light.js?v=3'
import { mirror, armSize } from './mirror.js?v=10'
import { sewing } from './sewing.js?v=4'
import { filament } from './filament.js?v=3'
import * as THREE from './vendor.js?v=6'
import { X as WebGLRenderTarget } from './engine-chunk.js'
import { resizeBed, fasciaImage, rulerImage } from './resize.js?v=6'

const qualityLevels = {
  draft: { sides: 40, bevel: 0, shadow: 1024, environment: 256, anisotropy: 2 },
  high: { sides: 80, bevel: 3, shadow: 2048, environment: 512, anisotropy: 8 },
  ultra: { sides: 144, bevel: 6, shadow: 4096, environment: 1024, anisotropy: 16 },
}

// Keep the original three softboxes and add a pair of tall reflection cards
// so the polished nib picks up a continuous highlight along its curved edge.
function studioMap(size) {
  const height = size / 2
  const pixels = new Uint16Array(size * height * 4)
  const ray = new THREE.Vector3()
  function softbox(x, y, z, width, height, energy) {
    const normal = new THREE.Vector3(x, y, z).normalize()
    const right = new THREE.Vector3(z, 0, -x).normalize()
    const up = normal.clone().cross(right)
    return () => {
      const front = ray.dot(normal)
      if (front < 0.1) return 0
      const edge = Math.max(
        Math.abs(ray.dot(right)) / (front * width),
        Math.abs(ray.dot(up)) / (front * height),
      )
      return energy * (1 - THREE.MathUtils.smoothstep(edge, 0.86, 1))
    }
  }
  const key = softbox(-8, 12, 7, 0.63, 0.46, 4.7)
  const rim = softbox(4, 10, -8, 0.77, 0.23, 5.6)
  const fill = softbox(7, 3, 4, 0.13, 0.6, 3.8)
  const leftStrip = softbox(-5, 1, 2, 0.13, 0.98, 3.9)
  const rightStrip = softbox(4, 1, -3, 0.08, 0.8, 2.5)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < size; x++) {
      const lon = ((x + 0.5) / size - 0.5) * Math.PI * 2
      const lat = ((y + 0.5) / height - 0.5) * Math.PI
      ray.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon))
      const base = 0.085 + 0.84 * THREE.MathUtils.smoothstep(-ray.y, 0.04, 0.47) + 0.16 * Math.max(0, ray.y)
      const warm = key() + leftStrip()
      const cool = rim() + fill() + rightStrip()
      const offset = 4 * (x + y * size)
      pixels[offset] = THREE.DataUtils.toHalfFloat(base + warm + 0.94 * cool)
      pixels[offset + 1] = THREE.DataUtils.toHalfFloat(base + 0.976 * warm + 0.975 * cool)
      pixels[offset + 2] = THREE.DataUtils.toHalfFloat(base + 0.94 * warm + cool)
      pixels[offset + 3] = THREE.DataUtils.toHalfFloat(1)
    }
  }
  const texture = new THREE.DataTexture(pixels, size, height, THREE.RGBAFormat, THREE.HalfFloatType)
  texture.mapping = THREE.EquirectangularReflectionMapping
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function lighting(scene, renderer) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  // The key light is fixed. A camera move alone never changes its shadow.
  renderer.shadowMap.autoUpdate = false
  const mobile = matchMedia('(pointer:coarse)').matches
  const key = new THREE.DirectionalLight()
  key.castShadow = true
  Object.assign(key.shadow.camera, { near: 7, far: 23 })
  const rim = new THREE.DirectionalLight()
  const fill = new THREE.DirectionalLight()
  const sky = new THREE.HemisphereLight()
  scene.add(key, rim, fill, sky)
  return function setLighting(width, depth, quality, quick) {
    if (scene.userData.machine === 'mirror') depth += 1.55
    const icy = scene.userData.machine === 'gel'
    if (icy) {
      key.position.set(...gelKey)
      key.color.setHex(0xf6fcff)
      key.intensity = hdr ? 3.2 : 3.55
      rim.position.set(6, 3.8, -9)
      rim.color.setHex(0x9addff)
      rim.intensity = 1.18
      fill.position.set(-4, 5, 9)
      fill.color.setHex(0xc0e2ff)
      fill.intensity = 0.41
      sky.color.setHex(0x6a8bab)
      sky.groundColor.setHex(0x273953)
      sky.intensity = 1.12
      scene.environmentIntensity = 0.23
    } else {
      key.position.set(-7, 12, 6)
      key.color.setHex(16776699)
      key.intensity = hdr ? 2.16 : 2.55
      rim.position.set(4.4, 10, -8.2)
      rim.color.setHex(0xffffff)
      rim.intensity = hdr ? 1.26 : 1.55
      fill.position.set(6.6, 6.6, 5.7)
      fill.color.setHex(16448767)
      fill.intensity = hdr ? 0.54 : 0.72
      sky.color.setHex(hdr ? 5395544 : 9606295)
      sky.groundColor.setHex(hdr ? 10328725 : 14144980)
      sky.intensity = Math.PI
      scene.environmentIntensity = scene.userData.baked ? 0.47 : 0.36
      if (scene.userData.baked && hdr) {
        key.intensity *= 0.95
        rim.color.setHex(0xf1f8ff)
        sky.intensity *= 0.87
      }
    }
    const mapWidth = Math.min(quality.environment, mobile ? 512 : 1024)
    if (hdr && scene.environment?.image.width !== mapWidth) {
      scene.environment?.dispose()
      scene.environment = studioMap(mapWidth)
    }
    const shadow = key.shadow
    const limit = mobile ? 2048 : 4096
    const resolution = Math.min(quality.shadow, renderer.capabilities.maxTextureSize, quick ? 1024 : limit)
    if (shadow.mapSize.x !== resolution) {
      shadow.dispose()
      shadow.map = null
      shadow.mapSize.setScalar(resolution)
    }
    const radius = Math.hypot(width / 2, depth / 2, 1.9)
    const texel = (2 * radius) / resolution
    // Keep moving contact in the live PCF pass. Broaden the key when
    // Cycles supplies the short-range shadow inside each assembly.
    const baked = scene.userData.baked
    const softness = icy ? 0.032 : baked ? 0.021 : 0.008
    shadow.radius = THREE.MathUtils.clamp(softness / texel, icy ? 2 : 1.5, icy ? 12 : baked ? 8 : 4)
    shadow.intensity = icy ? 0.34 : baked ? 0.64 : 0.77
    shadow.normalBias = 0.78 * texel
    shadow.bias = (-0.4 * texel) / (shadow.camera.far - shadow.camera.near)
    Object.assign(shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius })
    shadow.camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate = true
  }
}

function printedSurface(image, anisotropy = 4) {
  const texture = new THREE.CanvasTexture(image)
  texture.flipY = false
  texture.colorSpace = image.getContext?.('2d')?.getContextAttributes?.().colorSpace ?? THREE.SRGBColorSpace
  texture.anisotropy = anisotropy
  return texture
}

// A changing canvas needs a fresh GPU allocation when its dimensions change.
// During playback use bilinear sampling to avoid rebuilding an entire mip chain
// on every pen move. Paused and exported frames use the full texture settings.
function canvasSurface(material, anisotropy, flipY = false) {
  let texture, width, height, preview, version
  return (canvas, quick, changed) => {
    if (
      texture?.image !== canvas ||
      width !== canvas.width ||
      height !== canvas.height ||
      preview !== quick
    ) {
      texture?.dispose()
      width = canvas.width
      height = canvas.height
      preview = quick
      texture = printedSurface(canvas, quick ? 1 : anisotropy)
      texture.flipY = flipY
      if (quick) {
        texture.generateMipmaps = false
        texture.minFilter = THREE.LinearFilter
      }
      material.map = texture
    } else if (changed && (canvas.version === undefined || canvas.version !== version)) {
      texture.needsUpdate = true
    }
    version = canvas.version
  }
}

// Each side has 19 identical, translated slats. Submit each bank as a single
// mesh in both the beauty and shadow passes, preserving the original bevels.
function batchVents(model) {
  const vents = model.children.filter((piece) => piece.name.startsWith('Louvre'))
  for (const sign of [-1, 1]) {
    const pieces = vents.filter((piece) => Math.sign(piece.position.x) === sign)
    if (pieces.length < 2) continue
    const first = pieces[0]
    const geometry = first.geometry.clone()
    const { position, normal } = geometry.attributes
    const count = position.count
    const positions = new Float32Array(count * 3 * pieces.length)
    const normals = new Float32Array(positions.length)
    const indices = []
    for (const [i, piece] of pieces.entries()) {
      const offset = i * count
      positions.set(position.array, offset * 3)
      normals.set(normal.array, offset * 3)
      const dz = piece.position.z - first.position.z
      for (let j = 0; j < count; j++) positions[(offset + j) * 3 + 2] += dz
      for (const index of geometry.index.array) indices.push(index + offset)
      if (piece !== first) model.remove(piece)
    }
    geometry.setAttribute('position', new position.constructor(positions, 3))
    geometry.setAttribute('normal', new normal.constructor(normals, 3))
    geometry.setIndex(indices)
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    first.geometry = geometry
  }
}

// Keep the falloff at the four edges of the baked contact shadow constant.
// The outer cells retain their original sizes, and the centre follows the bed.
function fitShadow(shadow, width, depth, machine, baked = false) {
  const geometry = shadow.geometry
  const { position, uv } = geometry.attributes
  const rows = baked ? [2.8, .75, -.75, -2.8] : [2.25, .75, -.75, -2.25]
  for (let i = 0; i < position.count; i++) {
    const x = ((i % 4) - 1.5) * 2.1
    const z = rows[Math.floor(i / 4)]
    // The lower half of the single-channel contact atlas is a 6.3 × 5.6
    // floor receiver. Its rows run along world Z, opposite the plane's Y.
    if (baked) uv.setXY(i, 0.5 + x / 6.3, 0.75 - z / 11.2)
    else if (machine === 'plotter') uv.setXY(i, 0.5 + x / 12, 0.5 + z / 12)
    else uv.setXY(i, 0.5 + x / 6, 0.5 + z / 4.75)
    position.setXY(i, x + (Math.sign(x) * (width - 4.2)) / 2, z + (Math.sign(z) * (depth - 3)) / 2)
  }
  position.needsUpdate = true
  uv.needsUpdate = true
  geometry.computeBoundingSphere()
}

// The plotter retains its baked contact shadow. For a different chassis,
// bake a small reusable alpha map on the same nine-slice floor plane.
// The printer's centre is open between the heated plate and the rails.
function chassisShadow(machine) {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 380
  const ctx = canvas.getContext('2d')
  const pixels = ctx.createImageData(canvas.width, canvas.height)
  const open = machine === 'printer',
    curved = machine === 'sewing' || machine === 'mirror'
  function edge(x, z) {
    const dx = Math.abs(x) - 2.1,
      dz = Math.abs(z) - 1.5
    if (machine === 'mirror') {
      const edgeZ = Math.abs(z + 0.35) - 1.66
      return Math.max(dx + 0.175, edgeZ, (dx + edgeZ + 0.32) * 0.7071)
    }
    if (open) return Math.max(dx + 0.04, Math.abs(z + 0.025) - 1.398)
    if (!curved) return Math.max(dx, dz, (dx + dz + 0.16) * 0.7071)
    const radius = 0.32
    return Math.sqrt(Math.max(0, dx + radius) ** 2 + Math.max(0, dz + radius) ** 2) - radius
  }
  const fade = (d, spread) => 1 / (1 + Math.exp(d / spread))
  for (let i = 0, k = 3; i < canvas.height; i++)
    for (let j = 0; j < canvas.width; j++, k += 4) {
      const x = (j + 0.5 - canvas.width / 2) / 80,
        z = (i + 0.5 - canvas.height / 2) / 80
      const d = edge(x, z)
      const broad = fade(edge(x - 0.075, z + 0.048), 0.123)
      let alpha = 0.19 * broad + 0.23 * fade(d + 0.01, 0.05)
      if (open) {
        const inFrame = Math.max(Math.abs(x) - 1.75, Math.abs(z + 0.025) - 1.203)
        const perimeter = fade(d + 0.027, 0.033) * fade(-inFrame, 0.042)
        const feet = Math.max(
          Math.abs(Math.abs(x) - 1.907) - 0.129,
          Math.abs(Math.abs(z + 0.025) - 1.301) - 0.088,
        )
        alpha += 0.15 * perimeter + 0.32 * fade(feet, 0.025)
        alpha -= 0.15 * fade(inFrame, 0.065)
      } else alpha += 0.44 * fade(d + (curved ? 0.104 : 0.06), 0.027)
      pixels.data[k] = Math.round(255 * alpha)
    }
  ctx.putImageData(pixels, 0, 0)
  return new THREE.CanvasTexture(canvas)
}

// Revolve a top-to-bottom profile, reusing Three's indexed cylinder grid
// and caps. The supplied normal angles keep the highlights smooth at seams.
function turnedPart(profile, sides) {
  const [top, maxY] = profile[0]
  const [bottom, minY] = profile.at(-1)
  const geometry = new THREE.CylinderGeometry(top, bottom, maxY - minY, sides, profile.length - 1)
  const { position, normal } = geometry.attributes
  for (let i = 0; i < profile.length; i++) {
    const [radius, y, angle] = profile[i]
    for (let j = 0; j <= sides; j++) {
      const index = i * (sides + 1) + j
      const theta = (j * 2 * Math.PI) / sides
      const x = Math.sin(theta)
      const z = Math.cos(theta)
      position.setXYZ(index, radius * x, y - (maxY + minY) / 2, radius * z)
      normal.setXYZ(index, x * Math.cos(angle), Math.sin(angle), z * Math.cos(angle))
    }
  }
  geometry.translate(0, (maxY + minY) / 2, 0)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  geometry.userData.refined = true
  return geometry
}

function roundedCylinder(top, bottom, height, sides, segments, bevel) {
  if (!segments || sides === 6) return new THREE.CylinderGeometry(top, bottom, height, sides)
  const slope = (top - bottom) / height
  const wall = -Math.atan(slope)
  const fillet = Math.min(bevel, height * 0.22, Math.min(top, bottom) * 0.35)
  const profile = []
  for (const end of [1, -1]) {
    const centreY = end * (height / 2 - fillet)
    const centreR = (top + bottom) / 2 + slope * centreY - fillet * Math.hypot(1, slope)
    const start = end === 1 ? Math.PI / 2 : wall
    const finish = end === 1 ? wall : -Math.PI / 2
    for (let step = 0; step <= segments; step++) {
      const angle = start + ((finish - start) * step) / segments
      profile.push([centreR + fillet * Math.cos(angle), centreY + fillet * Math.sin(angle), angle])
    }
  }
  return turnedPart(profile, sides)
}

// Radius, height and normal angle measured along the GLB fineliner tip.
// The contact point stays at local Y = 0 for all quality levels.
const nibProfile = [
  [0.04599, 0.132, 1.57],
  [0.04654, 0.13172, 0.82],
  [0.04664, 0.13159, 0.15],
  [0.04657, 0.13104, -0.29],
  [0.02315, 0.05296, -0.29],
  [0.02293, 0.05229, -0.47],
  [0.02226, 0.05131, -0.85],
  [0.00874, 0.03869, -0.85],
  [0.00812, 0.03791, -0.55],
  [0.0078, 0.037, -0.1],
  [0.00407, 0.001, -0.1],
  [0.00369, 0.00029, -0.78],
  [0.00299, 0, -1.57],
]

function smoothHardware(part, detail) {
  if (!detail.bevel && part.name !== 'Steel_nib') return
  const original = part.geometry
  if (part.name === 'Steel_nib') {
    part.geometry = turnedPart(nibProfile, detail.sides)
  } else if (
    detail.full &&
    /^(Barrel|Ferrule|Pen_band|Finial|Insert|Collet|Finger_grip|Clamp_screw|X_guide|Y_guide|Feed_dial|Dial_base)/.test(
      part.name,
    )
  ) {
    // Measure the edge roll from the original mesh after bed resizing.
    const { max, min } = original.boundingBox
    const { position } = original.attributes
    let rim = 0
    for (let i = 0; i < position.count; i++) {
      if (Math.abs(position.getY(i) - max.y) < 0.000001) {
        rim = Math.max(rim, Math.hypot(position.getX(i), position.getZ(i)))
      }
    }
    const bevel = max.x - rim
    if (bevel > 0) {
      part.geometry = roundedCylinder(max.x, max.x, max.y - min.y, detail.sides, detail.bevel, bevel)
      // The new cylinder replaces the GLB's UVs. Keep the dial legend on
      // the flat cap and sample unprinted graphite on the bevel and sides.
      if (part.userData.capUV) {
        const [u, v, sx, sz] = part.userData.capUV
        const { attributes: { position, uv }, index, groups } = part.geometry
        for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v - rim * sz)
        const cap = groups.find(group => group.materialIndex === 1)
        for (let i = cap.start; i < cap.start + cap.count; i++) {
          const vertex = index.getX(i)
          uv.setXY(vertex, u + position.getX(vertex) * sx, v + position.getZ(vertex) * sz)
        }
      }
    }
  }
  if (part.geometry !== original && original.userData.resized) original.dispose()
}

// Dimensions match the four interchangeable tools in Draft Single Line.
function addPens(group, tools, tinted, detail) {
  const black = 2105638,
    silver = 11975359
  function mount(name, geometry, material, y) {
    const piece = new THREE.Mesh(geometry, material)
    piece.position.y = y
    piece.visible = false
    piece.castShadow = piece.receiveShadow = true
    tools[name].push(piece)
    group.add(piece)
    return piece
  }
  function section(name, from, to, bottom, top, paint, sides = 40, metalness = 0.12) {
    const tip = from === 0
    const refine = detail.bevel && (detail.full || from < 0.15)
    const radial = refine && sides > 6 ? detail.sides : sides
    const bevel = tip ? 0.0035 : 0.0016
    const surface = new THREE.MeshStandardMaterial({
      color: paint ?? 0xffffff,
      metalness,
      roughness: tip ? 0.78 : metalness > 0.6 ? 0.25 : 0.39,
      flatShading: sides <= 8,
    })
    const part = mount(
      name,
      roundedCylinder(top, bottom, to - from, radial, refine ? detail.bevel : 0, bevel),
      surface,
      (from + to) / 2,
    )
    if (name === 'Marker' || name === 'Jumbo') surface.name = from < 0.055 ? 'Felt' : 'Pen housing'
    if (paint === null) tinted.push(part)
  }
  function blade(name, profile, color) {
    const bevel = detail.bevel ? 0.00085 : 0
    const geometry = new THREE.ExtrudeGeometry(profile, {
      depth: 0.009 - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: detail.bevel,
      curveSegments: 6,
    })
    geometry.translate(0, -0.135 + bevel, -0.0045 + bevel)
    const part = mount(
      name,
      geometry,
      new THREE.MeshStandardMaterial({ color, metalness: 0.76, roughness: 0.235 }),
      0.135,
    )
    part.name = name + ' blade'
    part.material.name = 'Nib steel'
    return part
  }
  const shape = new THREE.Shape()
  ;(shape.moveTo(-0.018, 0).lineTo(0.018, 0).lineTo(0.042, 0.075),
    shape.lineTo(0.042, 0.14).lineTo(-0.042, 0.14).lineTo(-0.042, 0.075).closePath(),
    (blade('Broad nib', shape, silver).rotation.y = Math.PI / 4),
    section('Broad nib', 0.135, 0.176, 0.048, 0.061, silver, 40, 0.76),
    section('Broad nib', 0.176, 0.49, 0.061, 0.065, black),
    section('Broad nib', 0.49, 0.85, 0.069, 0.069, silver, 40, 0.76),
    section('Broad nib', 0.85, 0.872, 0.069, 0.069, black),
    section('Broad nib', 0.872, 1.09, 0.069, 0.069, null),
    section('Broad nib', 1.09, 1.112, 0.069, 0.061, silver, 40, 0.76),
    section('Marker', 0, 0.055, 0.017, 0.024, null),
    section('Marker', 0.055, 0.15, 0.041, 0.077, black),
    section('Marker', 0.15, 0.48, 0.077, 0.077, black),
    section('Marker', 0.48, 0.91, 0.086, 0.086, 16118503),
    section('Marker', 0.54, 0.56, 0.087, 0.087, null),
    section('Marker', 0.91, 0.94, 0.085, 0.081, black),
    section('Marker', 0.94, 1.08, 0.081, 0.081, null),
    section('Marker', 1.08, 1.095, 0.081, 0.067, null),
    section('Jumbo', 0, 0.018, 0.05, 0.0635, null),
    section('Jumbo', 0.018, 0.078, 0.0635, 0.0635, null),
    section('Jumbo', 0.078, 0.109, 0.067, 0.08, black),
    section('Jumbo', 0.109, 0.49, 0.08, 0.08, black),
    section('Jumbo', 0.49, 0.57, 0.08, 0.126, black),
    section('Jumbo', 0.57, 0.69, 0.126, 0.126, black),
    section('Jumbo', 0.69, 0.89, 0.126, 0.126, 16184039),
    section('Jumbo', 0.89, 0.95, 0.126, 0.126, black),
    section('Jumbo', 0.95, 0.97, 0.126, 0.129, null),
    section('Jumbo', 0.97, 1.15, 0.129, 0.129, null),
    section('Jumbo', 1.15, 1.17, 0.129, 0.112, null),
    section('Jumbo', 1.17, 1.172, 0.078, 0.078, black),
    section('Pencil', 0, 0.047, 0.005, 0.015, null, 12),
    section('Pencil', 0.047, 0.17, 0.015, 0.057, 15517331, 12),
    section('Pencil', 0.17, 1.12, 0.057, 0.057, null, 6),
    section('Pencil', 1.12, 1.197, 0.056, 0.056, silver, 32, 0.78))
  for (let y = 0; y < 3; y++)
    section('Pencil', 1.125 + y * 0.012, 1.129 + y * 0.012, 0.057, 0.057, 8947849, 32, 0.68)
  section('Pencil', 1.197, 1.257, 0.052, 0.052, 15833225)
}

// The paper and the close-up patch share world-space lighting. The small
// contact shadow follows the actual pen lift even below one shadow texel.
function makePaperDetail(model, sheet, bed, quality) {
  const nib = { value: new THREE.Vector3() }
  const pair = { value: false }
  const offset = { value: new THREE.Vector2() }, lifted = { value: new THREE.Vector2() }
  const halfPaper = { value: [bed.width / 2, bed.depth / 2] }
  function shade(shader) {
    shader.uniforms.nib = nib
    shader.uniforms.pairedTips = pair
    shader.uniforms.tipOffset = offset
    shader.uniforms.liftedTip = lifted
    shader.uniforms.showNib = quality.contacts
    shader.uniforms.halfPaper = halfPaper
    shader.vertexShader =
      'varying vec2 paperPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       paperPoint = (modelMatrix * vec4(position, 1.0)).xz;`,
      )
    shader.fragmentShader =
      `
      varying vec2 paperPoint;
      uniform vec3 nib;
      uniform bool pairedTips, showNib;
      uniform vec2 tipOffset;
      uniform vec2 liftedTip;
      uniform vec2 halfPaper;
    ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
       if (any(greaterThan(abs(paperPoint), halfPaper))) discard;
       if (showNib) {
       vec2 delta = paperPoint - nib.xz;
       float lift = clamp(nib.y, 0.0, 0.4);
       float radius = (pairedTips ? .018 : .034) + .60 * lift;
       vec2 foot = delta - lift * vec2(.45, -.35);
       vec2 offset = pairedTips ? tipOffset : vec2(0.);
       vec2 a = (foot - offset) / radius;
       float contact = (1. - liftedTip.y) * exp(-dot(a,a));
       if (pairedTips) {
         vec2 b = (foot + offset) / radius;
         contact += (1. - liftedTip.x) * exp(-dot(b,b));
       }
       contact *= .50 / (1. + 31. * lift);
       vec2 head = (delta + vec2(0.0, 0.10)) / vec2(0.19, 0.23);
       float occlusion = 0.105 * exp(-dot(head, head));
       float rail = (delta.y + 0.33) / 0.23;
       diffuseColor.rgb *= 1.0 - contact - occlusion - 0.045 * exp(-rail * rail);
       }`,
      )
  }
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sheet.material.clone())
  patch.name = 'PaperDetail'
  sheet.material.onBeforeCompile = shade
  patch.material.onBeforeCompile = shade
  patch.material.map = null
  patch.rotation.x = -Math.PI / 2
  patch.receiveShadow = true
  patch.visible = false
  model.add(patch)
  // PlaneGeometry's top vertices use V=1, unlike the Blender sheet.
  const updatePatch = canvasSurface(patch.material, quality.anisotropy, true)
  return function update(point, detail, quick, paired = false) {
    nib.value.set(point.x, point.h, point.z)
    pair.value = paired
    const tip = point.nib ?? nibOffset
    offset.value.set(tip.x, tip.z)
    lifted.value.set(point.firstLift ?? 0, Math.max(point.secondLift ?? 0, tip.solo ?? 0))
    patch.visible = !!detail
    if (!detail) return
    updatePatch(detail.canvas, quick, true)
    patch.position.set(detail.x, 0.32615, detail.z)
    patch.scale.set(detail.size, detail.size, 1)
  }
}

// The plate and the plotter share one working plane. Each new machine
// supplies its own enclosure, axis hardware, drive system and moving head.
function plaque({ parent, x, y, z, width, height, machine, dark }) {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = Math.round((c.width * height) / width)
  const ctx = c.getContext('2d')
  ctx.scale(768 / 800, 768 / 800)
  const h = (800 * height) / width
  ctx.fillStyle = dark ? '#1f2226' : '#f3f1ea'
  ctx.fillRect(0, 0, 800, h)
  const ink = dark ? '#f4f3ef' : '#25262b'
  ctx.fillStyle = ctx.strokeStyle = ink
  const { model, label } = machines[machine]
  ctx.font = '74px Draft, monospace'
  ctx.textBaseline = 'middle'
  ctx.lineWidth = 2
  ctx.fillText(model, 28, h * 0.52, 315)
  ctx.strokeText(model, 28, h * 0.52, 315)
  ctx.fillRect(366, h * 0.19, 2, h * 0.62)
  ctx.font = '32px Draft,monospace'
  ctx.fillText(label.toUpperCase(), 398, h * 0.53, 300)
  ctx.fillStyle = { printer: '#ed591c', drill: '#ed591c', sewing: '#323941', mirror: '#1239a9', gel: '#419dc3' }[machine]
  ctx.fillRect(728, h * 0.5 - 20, 40, 40)
  const map = printedSurface(c, 8)
  map.flipY = true
  const nameplate = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map, roughness: 0.43 }),
  )
  nameplate.position.set(x, y, z)
  nameplate.receiveShadow = true
  parent.add(nameplate)
  return nameplate
}

function machineParts(model, paper, bed, detail, machine, components, chassis) {
  const group = new THREE.Group()
  group.name = 'Workhead'
  group.position.y = 0.326
  model.add(group)
  components.head = group
  // Replacement chassis carry their own panel legends.
  const base = { model, bed, group, detail, plaque: chassis ? () => {} : plaque, components }
  const move = { drill, printer, sewing, mirror, gel }[machine](base)
  const panel = machine === 'drill' || machine === 'gel' ? machinePanel(model, bed, machine, chassis?.compactPanel) : null
  let dial = model.getObjectByName('Feed_dial')
  if (!dial) {
    const graphite = new THREE.MeshStandardMaterial({ color: 0x343632, roughness: 0.43 })
    dial = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.102, 0.065, 32), graphite)
    dial.name = 'Feed_dial'
    const half = bed.width / 2, end = bed.depth / 2
    if (machine === 'mirror') dial.position.set(half + 0.268, 0.398, end - 0.12)
    else dial.position.set(half - 0.47, 0.35, end + 0.267)
    const index = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xf2eee3 }))
    index.position.set(0, 0.034, -0.058)
    dial.add(index)
    model.add(dial)
  }
  function update(shot, point) {
    dial.rotation[dial.userData.axis || 'y'] = -0.95 * Math.max(-2, Math.min(2, Math.log2(shot.speed || 1)))
    panel?.(shot)
    move(shot, point)
  }
  if (machine === 'mirror' || machine === 'gel')
    return {
      update,
      setPreview() {},
      ink() {},
      pose(shot, point) {
        group.userData.tool = shot.tool
        group.position.set(point.x, 0.326 + point.h, point.z)
        return true
      },
    }
  const sheet = model.getObjectByName('A4_2')
  const milling = machine === 'drill' ? machinePlate(base) : null
  if (milling) model.getObjectByName('A4').visible = false
  const updateSheet = canvasSurface(sheet.material, detail.anisotropy)
  const updateDetail = detail.full && !milling ? makePaperDetail(model, sheet, bed, detail) : null
  let dialSpeed, cutDepth, clock, ink
  return {
    stock: milling?.material,
    update(shot, point, quick) {
      update(shot, point)
      milling?.(shot, shot.frozenPoint ?? point, quick)
    },
    extrude: machine === 'printer' ? filament(base) : null,
    setPreview() {},
    ink(point, patch, quick, changed) {
      if (milling) return
      updateSheet(paper, quick, changed)
      updateDetail?.(point, patch, quick)
    },
    pose(shot, point) {
      // The spindle, fan and stitch mechanism can move with stationary XYZ.
      const t = machine === 'sewing' ? point.time ?? shot.seconds : shot.seconds ?? point.time
      const changed =
        dialSpeed !== shot.speed || cutDepth !== shot.cutDepth || clock !== t || ink !== point.ink ||
        group.userData.tool !== shot.tool ||
        group.position.x !== point.x ||
        group.position.z !== point.z ||
        group.position.y !== 0.326 + point.h
      dialSpeed = shot.speed
      cutDepth = shot.cutDepth
      clock = t
      ink = point.ink
      group.userData.tool = shot.tool
      group.position.set(point.x, 0.326 + point.h, point.z)
      return changed
    },
  }
}

function parts(model, paper, environment, bed, detail, components) {
  const origin = model.getObjectByName('Steel_nib').position.clone()
  const tools = { Fineliner: [], Marker: [], Jumbo: [], 'Broad nib': [], Pencil: [] }
  const moving = []
  const group = new THREE.Group()
  Object.assign(components, { moving, pen: group })
  group.position.copy(origin)
  model.traverse((part) => {
    if (!part.isMesh) return
    part.castShadow = part.receiveShadow = true
    const name = part.name
    smoothHardware(part, detail)
    if (name === 'Steel_nib') part.material.roughness = 0.22
    if (detail.full && !environment && !part.material.map && part.material.metalness > 0.48) {
      part.material.emissive.copy(part.material.color).multiplyScalar(0.1)
      part.material.metalness = 0.42
    }
    if (/^(Steel_nib|Barrel|Ferrule|Pen_band|Finial|Insert)/.test(name)) {
      tools.Fineliner.push(part)
    }
    const head = /^(Slider|Carriage|Bracket|Pen_yoke|Collet|Clamp|Finger|Bolt00[89]|Hex00[89])/.test(name)
    if (
      head ||
      /^(Linear_bearing|Gantry|End_cap|Belt_cover|Crossbar|T_slot|X_|Bolt00[4-7]|Hex00[4-7])/.test(name)
    ) {
      moving.push({ part, head, start: part.position.clone() })
    }
  })
  model.add(group)
  for (const piece of tools.Fineliner) {
    group.add(piece)
    piece.position.sub(origin)
  }
  const tinted = tools.Fineliner.filter((piece) => /Barrel|Finial/.test(piece.name))
  const secondaryTint = []
  tools[doublePen] = []
  const slim = new THREE.Matrix4().makeScale(0.42, 1, 0.42)
  for (const original of tools.Fineliner) {
    for (const side of [-1, 1]) {
      const piece = original.clone(false)
      piece.applyMatrix4(slim)
      piece.position.x += side * nibOffset.x
      piece.position.z += side * nibOffset.z
      if (tinted.includes(original) && side === 1) {
        piece.material = original.material.clone()
        secondaryTint.push(piece)
      }
      group.add(piece)
      tools[doublePen].push(piece)
    }
  }
  addPens(group, tools, tinted, detail)
  const sheet = model.getObjectByName('A4_2')
  const updateSheet = canvasSurface(sheet.material, detail.anisotropy)
  const updatePaper = detail.full ? makePaperDetail(model, sheet, bed, detail) : null
  const dial = model.getObjectByName('Feed_dial')
  dial.attach(model.getObjectByName('Index'))
  let tool, color, color2, speed, rotary, rotatePens, exchange
  const smallParts = model.children.filter((piece) => /^(Hex|Bolt|Louvre|Indicator|Pin)/.test(piece.name))
  return {
    setPreview(quick) {
      for (const piece of smallParts) piece.castShadow = !quick
    },
    ink(point, patch, quick, changed) {
      updateSheet(paper, quick, changed)
      updatePaper?.({
        ...point, h: group.position.y - origin.y,
        nib: rotary ? point.nib ?? restingNib : undefined,
        firstLift: exchange?.first, secondLift: exchange?.second,
      }, patch, quick, rotary || tool === doublePen)
    },
    pose(pen, position) {
      const toolChanged = tool !== pen.tool || rotary !== !!pen.rotary
      if (toolChanged) {
        rotary = !!pen.rotary
        if (rotary) rotatePens ??= rotaryPen(group, roundedCylinder, detail)
        tool = group.userData.tool = pen.tool
        for (const [name, components] of Object.entries(tools)) {
          for (const piece of components) piece.visible = !rotary && tool === name
        }
      }
      exchange = rotatePens?.(pen, position)
      if (color !== pen.color) {
        color = pen.color
        for (const piece of tinted) piece.material.color.set(materialInk(color))
      }
      if (tool === doublePen && color2 !== (pen.color2 ?? secondInk)) {
        color2 = group.userData.color2 = pen.color2 ?? secondInk
        for (const piece of secondaryTint) piece.material.color.set(materialInk(color2))
      }
      const dialChanged = speed !== pen.speed
      if (dialChanged) {
        speed = pen.speed
        dial.rotation.y = -Math.min(2, Math.max(-2, Math.log2(speed))) * 0.95
      }
      // Lift the nib independently so the pen can leave at full size.
      const scale = rotary ? 1 : pen.penScale ?? 1
      group.visible = scale > 0
      group.scale.setScalar(scale)
      const y = origin.y + position.h + (rotary ? 0 : pen.penLift ?? 0)
      if (group.position.x === position.x && group.position.z === position.z) {
        const lifted = group.position.y !== y
        group.position.y = y
        return rotary || lifted || toolChanged || dialChanged
      }
      group.position.set(position.x, y, position.z)
      for (const { part, head, start } of moving) {
        part.position.set(
          start.x + (head ? position.x - origin.x : 0),
          start.y,
          start.z + position.z - origin.z,
        )
      }
      return true
    },
  }
}

export const cameras = {
  Studio: [19, 43, 100],
  Overhead: [0, 90, 100],
  'Follow pen': [-20, 48, 100],
  'Pen mount': [18, 23, 100],
  'Low angle': [-24, 22, 100],
}

// A browser can return a WebGL context that is already lost. Three reads
// its attributes during construction. Retry once without multisampling,
// then leave a fresh canvas for 2D because a WebGL canvas cannot switch APIs.
export function machineDisplay(canvas, Renderer = THREE.WebGLRenderer, modes = [true, false]) {
  for (const antialias of modes) {
    const options = { antialias, alpha: false, preserveDrawingBuffer: true }
    const context = canvas.getContext('webgl2', options)
    if (!context) break
    const available = () => !context.isContextLost() && context.getContextAttributes() != null
    if (available()) {
      try {
        const renderer = new Renderer({ canvas, context, ...options })
        if (available()) return { canvas, context, renderer }
        renderer.dispose()
      } catch (error) {
        if (available()) throw error
      }
    }
    const replacement = canvas.cloneNode(false)
    canvas.replaceWith(replacement)
    canvas = replacement
  }
  return { canvas, context: null, renderer: null }
}

// Both immediate attempts can land in the same graphics reset. Give WebGL
// time to recover before committing the replacement canvas to 2D and binding
// the controls. Unsupported browsers never claimed the original canvas.
export async function openMachineDisplay(
  canvas,
  Renderer,
  wait = ms => new Promise(resolve => setTimeout(resolve, ms)),
) {
  let display = machineDisplay(canvas, Renderer)
  if (display.canvas === canvas) return display
  for (const delay of [250, 900]) {
    if (display.context) break
    await wait(delay)
    display = machineDisplay(display.canvas, Renderer, [false])
  }
  return display
}

export async function makeRig(element, paper, redraw = () => {}, wideGamut = false, chassis = {}) {
  const [gltf, shadowMap] = await Promise.all([
    new THREE.GLTFLoader().loadAsync(new URL('../plotter.glb?v=3', import.meta.url).href),
    new THREE.TextureLoader().loadAsync(new URL('../shadow.png', import.meta.url).href),
  ])
  const display = await openMachineDisplay(element)
  const { canvas, context } = display
  const renderer = display.renderer ?? (await import('./software.js?v=21')).softwareRenderer(canvas, paper)
  // WebKit with P3 drawing buffers but no unpackColorSpace converts WebGL
  // to sRGB in both drawImage and toBlob. Remember this before Three assigns it.
  const nativeUpload = context && 'unpackColorSpace' in context
  if (context && wideGamut) enableP3(renderer)
  const readP3 = !nativeUpload && inkSpace() === 'display-p3'
  const scene = new THREE.Scene()
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 60)
  const mount = new THREE.PerspectiveCamera(42, 1, 0.005, 60)
  const setLighting = context ? lighting(scene, renderer) : null
  if (context) batchVents(gltf.scene)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.3, 4.5, 3, 3),
    new THREE.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      color: 2169881,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -0.002
  scene.add(shadow)
  const floorMaterial = shadow.material
  const bakedFloor = floorMaterial.clone()
  bakedFloor.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>', 'diffuseColor.a *= texture2D(map, vMapUv).r;',
    )
  }
  const contacts = { value: true }
  const floorMaps = { plotter: shadowMap }
  const originalGeometry = new Set()
  gltf.scene.traverse((part) => {
    if (part.isMesh) originalGeometry.add(part.geometry)
  })
  let bed, model, rig, components, camera, aspect, renderedPoint
  const supportsStudio = !!context && renderer.extensions.has('EXT_color_buffer_float')
  let currentQuality = 'high'
  let preview = false
  const mode = new URLSearchParams(location.search).get('lighting')
  const strength = { value: 1 }
  function makeLighting() {
    if (!context || mode === 'original' || typeof DecompressionStream === 'undefined') return null
    const lighting = cyclesLighting(() => {
      // Loading an incoming tank must not change the outgoing bed.
      if (lighting !== baked) return
      if (bed) applyLighting()
      redraw()
    }, contacts, strength)
    return lighting
  }
  let baked = makeLighting()
  if (context) {
    // Drop Three's old GPU handles while the context is lost. Disposing
    // them later (e.g. on a machine switch) targets the new context.
    canvas.addEventListener('webglcontextlost', () => {
      baked?.releaseTextures()
      scene.environment?.dispose()
      scene.traverse(part => {
        part.shadow?.dispose()
        if (!part.isMesh) return
        part.geometry.dispose()
        part.material.map?.dispose()
        part.material.dispose()
      })
    })
    // The scene and ink stay in memory for Three to upload on restore.
    const resetDisplay = () => {
      renderer.setClearColor(0xe9e9e9, 1)
      renderer.shadowMap.needsUpdate = true
    }
    resetDisplay()
    canvas.addEventListener('webglcontextrestored', () => {
      resetDisplay()
      redraw()
    })
  }
  function applyLighting() {
    const machine = scene.userData.machine
    const width = bed.width + 1.23, depth = bed.depth + .9
    scene.userData.baked = !!baked?.active()
    bakedFloor.map = baked?.floorMap() ?? null
    if (!scene.userData.baked) {
      floorMaps[machine] ??= chassis[machine]?.shadow(machine) ?? chassisShadow(machine)
      floorMaterial.map = floorMaps[machine]
    }
    shadow.material = scene.userData.baked ? bakedFloor : floorMaterial
    fitShadow(shadow, width, depth, machine, scene.userData.baked)
    setLighting?.(width, depth, qualityLevels[currentQuality], preview)
  }
  function buildBed(bed, quality, machine, offline = false) {
    let model
    const detail = { ...qualityLevels[quality], full: offline || !!context, refract: offline || supportsStudio, contacts }
    if (!detail.full) {
      // Spend the software renderer's triangle budget on the nib, where it
      // matters at macro distances. Leave the chassis at its original density.
      detail.sides = Math.min(detail.sides, quality === 'ultra' ? 64 : 48)
      detail.bevel = Math.min(detail.bevel, quality === 'ultra' ? 2 : 1)
    }
    if (machine === 'plotter') model = gltf.scene.clone(true)
    else {
      model = new THREE.Group()
      const bedSurface = gltf.scene.getObjectByName('A4').clone(true)
      bedSurface.traverse((piece) => {
        if (piece.isMesh) piece.receiveShadow = true
      })
      model.add(bedSurface)
    }
    model.traverse((part) => {
      if (part.isMesh) part.material = part.material.clone()
    })
    resizeBed(model, bed.width, bed.depth)
    if (machine === 'plotter') {
      const fascia = model.getObjectByName('Folded_aluminium_2').material
      if (fascia.map && bed.width !== 2.97) {
        fascia.map = printedSurface(fasciaImage(fascia.map.image, bed.width, machine), detail.anisotropy)
      }
      model.getObjectByName('Rule_2').material.map = printedSurface(rulerImage(bed.width), detail.anisotropy)
    }
    const components = {}
    const rig =
      machine === 'plotter'
        ? parts(model, paper, offline || scene.environment, bed, detail, components)
        : machineParts(model, paper, bed, detail, machine, components, chassis[machine])
    chassis[machine]?.mount({ model, rig, components, bed, machine })
    return { model, rig, components }
  }
  function compileGel(model, throughBath) {
    // The empty tank contains the outlet and its bead. Compile the outlet
    // normally and use the bead for the two-sided walls of a growing print.
    const [, bead] = model.getObjectsByProperty('name', 'GelPrint')
    const { material } = bead
    const side = material.side
    material.side = THREE.DoubleSide
    const target = renderer.getRenderTarget()
    const linear = throughBath ? new WebGLRenderTarget(1, 1) : null
    try {
      // Three also draws opaque objects through the bath into a linear
      // texture. Compile that pass without drawing or allocating a full bed.
      if (linear) renderer.setRenderTarget(linear)
      renderer.compile(model, ortho, scene)
    } finally {
      if (linear) renderer.setRenderTarget(target)
      linear?.dispose()
      material.side = side
      material.needsUpdate = true
    }
  }
  // Use the exit animation to build the tank, then compile its materials
  // over separate frames. Slow lighting downloads never delay the switch.
  function prepareGel(next) {
    const incoming = buildBed(next, context ? 'high' : 'draft', 'gel')
    incoming.lighting = makeLighting()
    if (!chassis.gel) incoming.lighting?.attach(incoming.model, 'gel', next)
    if (!context) return incoming
    let frame, timer, pending = true
    function prime() {
      if (!pending) return
      pending = false
      clearTimeout(timer)
      frame = requestAnimationFrame(() => {
        compileGel(incoming.model, false)
        if (supportsStudio) frame = requestAnimationFrame(() => compileGel(incoming.model, true))
      })
    }
    // Allow a network round trip for the lightmap. Starting the fallback too
    // early compiles the unlit materials just before they get replaced.
    // Reserve time during disassembly for the two compilation frames.
    timer = setTimeout(prime, 190)
    if (incoming.lighting) incoming.lighting.ready().then(prime)
    else prime()
    incoming.stopPreparing = () => {
      pending = false
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
    return incoming
  }
  function setBed(next, quality = 'high', machine = 'plotter', incoming) {
    baked?.clear()
    if (incoming) {
      incoming.stopPreparing?.()
      baked = incoming.lighting
    }
    scene.userData.machine = machine
    if (model) {
      scene.remove(model)
      model.traverse((part) => {
        if (!part.isMesh) return
        if (!originalGeometry.has(part.geometry)) {
          part.geometry.dispose()
        }
        if (part.material.map?.isCanvasTexture) part.material.map.dispose()
        part.material.dispose()
      })
    }
    bed = next
    currentQuality = quality
    applyLighting()
    const built = incoming ?? buildBed(bed, quality, machine)
    model = built.model
    rig = built.rig
    components = built.components
    if (preview) rig.setPreview(true)
    scene.add(model)
    // Baked lighting indexes the original meshes and cannot follow new geometry.
    if (!incoming && !chassis[machine]) baked?.attach(model, machine, bed, rig.stock)
    return model
  }
  function resize(w, h, quick = false) {
    aspect = w / h
    if (context) {
      if (preview !== quick) {
        preview = quick
        if (rig) {
          rig.setPreview(preview)
          setLighting(bed.width + 1.23, bed.depth + 0.9, qualityLevels[currentQuality], preview)
        }
      }
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
    } else {
      preview = quick
      renderer.setSize(w, h, quick, currentQuality)
    }
  }
  function useMachine(machine) {
    if (machine !== scene.userData.machine) setBed(bed, currentQuality, machine)
  }
  function readyLighting(machine) {
    if (machine) useMachine(machine)
    return baked?.ready() ?? Promise.resolve(0)
  }
  const library = rigPlayer(renderer, () => scene.environment)
  function poseFrame(parts, shot, point, focus, lens, ratio, quick) {
    if (parts.extrude) point = { ...point, h: point.h + parts.extrude(shot, shot.frozenPoint ?? point) }
    const moved = parts.pose(shot, point)
    parts.update?.(shot, point, quick)
    positionCamera(lens, shot, point, focus, ratio)
    return { point, moved }
  }
  // Keep the export off the live canvas. Using a separate assembly avoids
  // swapping geometry mid-export when the preview's baked lighting loads.
  // No meshes are uploaded to the GPU, and Blender lights them from scratch.
  function captureFrames() {
    let assembly, machine
    const fixed = ortho.clone(), attached = mount.clone()
    return (shot, point, focus, ratio) => {
      if (shot.rig) return library.sample(shot,point,ratio)
      if (!assembly || machine !== shot.machine) {
        machine = shot.machine
        assembly = buildBed(bed, 'ultra', machine, true)
      }
      const lens = shot.camera === 'Pen mount' ? attached : fixed
      poseFrame(assembly.rig, { ...shot, blender: true }, point, focus, lens, ratio, false)
      return { model: assembly.model, camera: lens }
    }
  }
  // A still seek needs the same tool pose, extrusion and ink as playback,
  // but renderStill will draw the scene with the selected export lens.
  function prepareFrame(shot, point, focus, paint = true, detail = null, assembly = null) {
    useMachine(shot.machine || 'plotter')
    camera = shot.camera === 'Pen mount' ? mount : ortho
    const pose = poseFrame(rig, shot, point, focus, camera, aspect, preview)
    if (!context) scene.userData.separating = !!assembly || !!shot.rotary || shot.penScale != null
    renderedPoint = pose.point
    baked?.position.set(renderedPoint.x, renderedPoint.h, renderedPoint.z)
    if (context && pose.moved) renderer.shadowMap.needsUpdate = true
    rig.ink(renderedPoint, detail, preview, paint)
  }
  function render(shot, point, focus, paint = true, detail = null, assembly = null) {
    if (shot.rig) return library.render(shot,point,aspect)
    prepareFrame(shot, point, focus, paint, detail, assembly)
    if (assembly) {
      // These offsets only exist during the live draw. In particular, a
      // stationary tool must not leave a shadow behind on the next frame.
      contacts.value = false
      if (context) renderer.shadowMap.needsUpdate = true
      try {
        assembly.draw(shot.machine, model, components, () => renderer.render(scene, camera, detail), camera)
      } finally {
        contacts.value = true
        if (context) renderer.shadowMap.needsUpdate = true
      }
    } else if (context) renderer.render(scene, camera)
    else renderer.render(scene, camera, detail)
    return camera
  }
  // Exports use the same lens, focus and tool height, without the space
  // reserved for the live page's controls.
  function positionCamera(camera, shot, point, focus, aspect) {
    const machine = shot.machine || 'plotter'
    // At a full turn even a tiny sine residue can change which transparent
    // face wins the depth test along the edge of the gel tank.
    const yaw = ((shot.yaw % 360) * Math.PI) / 180
    const tilt = (shot.tilt * Math.PI) / 180
    const scale = shot.zoom / 100
    const visible = shot.viewport?.visible ?? 1
    const follow = shot.follow ?? Number(shot.camera === 'Follow pen')
    const mounted = shot.mounted ?? Number(shot.camera === 'Pen mount')
    const wide = Math.max(0, 1 - follow - mounted)
    camera.rotation.set(-tilt, yaw, 0, 'YXZ')
    let distance = 12
    const tangent = Math.tan((Math.PI * 42) / 360) / Math.min(visible, aspect) / scale
    // Frame the widest pair once per drawing so the camera stays steady on curves.
    const reach = shot.rotary ? shot.timeline?.clips[shot.index]?.reach ?? 0 : 0
    const closeHeight = Math.max(.57, (reach + .039) / .38) * tangent
    const followHeight = Math.max(1.13 / visible, 1.58 / aspect) / scale
    let halfHeight = closeHeight
    camera.position.set(0, 0, 0)
    if (wide > 0) {
      const width = bed.width + 1.23,
        depth = bed.depth + 0.9
      const x = Math.abs(Math.cos(yaw)),
        z = Math.abs(Math.sin(yaw))
      const extentX = width * x + depth * z
      // Include the lifted pencil at either end of its full travel. A fixed
      // shot then stays still as the pen moves, even on a small, shallow bed.
      const bottom = (-(depth * x + width * z) * Math.sin(tilt)) / 2
      const railTop = -bottom + 0.77 * Math.cos(tilt)
      const travel = (bed.depth * x + bed.width * z) / 2
      const penTop =
        (travel + 0.13) * Math.sin(tilt) +
        (machine === 'gel' ? 2.36 : machine === 'printer' ? 2.65 : machine === 'drill' ? 1.56 : machine === 'sewing' ? 1.65 : machine === 'mirror' ? 0.97 : 1.89) *
          Math.cos(tilt)
      let top = Math.max(railTop, penTop)
      let frameWidth = extentX,
        shiftX = 0,
        low = bottom
      if (machine === 'mirror') {
        const arm = armSize(bed)
        const baseX = arm.x * Math.cos(yaw) - arm.z * Math.sin(yaw)
        const baseZ = arm.x * Math.sin(yaw) + arm.z * Math.cos(yaw)
        const left = Math.min(-extentX / 2, baseX - 0.5),
          right = Math.max(extentX / 2, baseX + 0.5)
        frameWidth = right - left
        shiftX = (right + left) / 2
        low = Math.min(bottom, -(baseZ + 0.51) * Math.sin(tilt))
        top = Math.max(top, (1.13 + arm.length) * Math.cos(tilt) - (baseZ - 0.24) * Math.sin(tilt))
      }
      // Paper-relative shots keep the same magnification during camera rolls.
      // The writing area is offset to leave room for the carriage at the back.
      // The interactive page uses the full canvas, with controls above and below the bed.
      const viewport = shot.viewport
      const paperWeight = Number(shot.paper || 0)
      const leftInset = viewport?.leftInset ?? 0
      const full = Math.max(frameWidth / (aspect * (1 - leftInset)), (top - low) / (viewport?.height ?? 1)) * 0.565
      halfHeight = (full + ((bed.depth - 0.7) / 2 - full) * paperWeight) / scale
      camera.translateX(shiftX - leftInset * aspect * halfHeight)
      camera.translateY((top + low) / 2)
      if (viewport) camera.translateY((viewport.center * 2 - 1) * halfHeight)
      if (paperWeight) {
        camera.position.multiplyScalar(1 - paperWeight)
        camera.position.y += 0.326 * paperWeight
        camera.position.z += 0.16 * paperWeight
      }
    }
    if (follow || mounted) {
      // Pan in proportion to the visible span so the nib stays in frame
      // even when pulling out from a corner of the bed.
      const tool = follow + mounted
      const mountShare = mounted / tool
      const toolHeight = followHeight ** (1 - mountShare) * closeHeight ** mountShare
      const span = halfHeight ** wide * toolHeight ** tool
      const pan = Math.abs(halfHeight - toolHeight) < 1e-6 ? tool :
        (halfHeight - span) / (halfHeight - toolHeight)
      const p = camera.position.multiplyScalar(1 - pan)
      const prior = shot.priorTool ? pan * shot.remaining / tool : 0
      if (prior) {
        p.x += shot.priorTool.x * prior
        p.y += shot.priorTool.y * prior
        p.z += shot.priorTool.z * prior
      }
      const track = pan * (1 - mountShare) - (shot.fromCamera === 'Follow pen' ? prior : 0)
      const ride = pan * mountShare - (shot.fromCamera === 'Pen mount' ? prior : 0)
      if (track) {
        p.x += focus.x * track
        p.z += focus.z * track
        p.y += (machine === 'gel' ? 0.326 + point.h : 0.44) * track
      }
      if (ride) {
        p.x += point.x * ride
        p.z += point.z * ride
        p.y += (0.361 + point.h) * ride
      }
      halfHeight = span
    }
    if (camera.isPerspectiveCamera) {
      // Dolly back as the field of view narrows. At the orthographic end
      // rays become parallel without changing the scale at the focus plane.
      camera.aspect = aspect
      camera.fov = 2 * Math.atan(tangent * mounted) * 180 / Math.PI
      distance = halfHeight / (tangent * mounted)
      camera.near = Math.max(0.005, distance - 12)
      camera.far = Math.max(60, distance + 12)
    } else {
      camera.top = halfHeight
      camera.bottom = -halfHeight
      camera.left = -halfHeight * aspect
      camera.right = halfHeight * aspect
    }
    if (shot.panX) camera.translateX(2 * halfHeight * aspect * shot.panX)
    if (shot.panY) camera.translateY(2 * halfHeight * shot.panY)
    camera.translateZ(distance)
    camera.updateProjectionMatrix()
  }
  const loadTracer = () => import('./pathtrace.js?v=24')
  async function traceMovie(width, height, signal, encode) {
    const { traceVideo } = await loadTracer()
    return traceVideo(() => ({ scene, model, camera }), width, height, signal, encode)
  }
  async function tracePNG(width, height, signal, progress, lens = camera, surfaceOnly = false) {
    const { traceStill } = await loadTracer()
    // Four passes per emitter, including the studio environment.
    const image = await traceStill(scene, model, lens, width, height, 16, signal, progress, surfaceOnly)
    try {
      signal?.throwIfAborted()
      return await new Promise(resolve => image.toBlob(resolve, 'image/png'))
    } finally {
      image.width = image.height = 1
    }
  }
  function stillFrame(shot, angle, point, paint) {
    if (point) prepareFrame(shot, point, point, paint)
    const surfaceOnly = !angle || !!angle.surfaceOnly
    const pose = angle ?? { yaw: 0, tilt: 90, zoom: 100 }
    const tip = renderedPoint
    const center = new THREE.Vector3()
    let width = bed.width, depth = bed.depth
    if (!surfaceOnly) {
      // Preserve the original flat export's tight fit and use its aspect
      // ratio for all angles so the format stays fixed while comparing.
      model.updateMatrixWorld(true)
      let left = Infinity, right = -Infinity, front = -Infinity, back = Infinity
      model.traverseVisible(part => {
        if (!part.isMesh || !part.geometry.drawRange.count) return
        if (!part.geometry.boundingBox) part.geometry.computeBoundingBox()
        const box = part.geometry.boundingBox.clone().applyMatrix4(part.matrixWorld)
        left = Math.min(left, box.min.x)
        right = Math.max(right, box.max.x)
        back = Math.min(back, box.min.z)
        front = Math.max(front, box.max.z)
      })
      center.set((left + right) / 2, 0, (front + back) / 2)
      width = (right - left) * 1.08
      depth = (front - back) * 1.08
    }
    const scale = 4096 / Math.max(width, depth)
    const w = Math.round(width * scale), h = Math.round(depth * scale)
    const lens = (pose.camera === 'Pen mount' ? mount : ortho).clone()
    if (surfaceOnly || pose.camera === 'Overhead') {
      lens.left = -width / 2
      lens.right = width / 2
      lens.top = depth / 2
      lens.bottom = -depth / 2
      lens.zoom = pose.zoom / 100
      lens.position.set(center.x, 12, center.z)
      lens.rotation.set(-Math.PI / 2, 0, 0, 'YXZ')
      if (pose.panX) lens.translateX(width * pose.panX / lens.zoom)
      if (pose.panY) lens.translateY(depth * pose.panY / lens.zoom)
      lens.updateProjectionMatrix()
    } else {
      positionCamera(lens, { ...pose, machine: shot.machine }, tip, tip, w / h)
    }
    lens.updateMatrixWorld()
    return { lens, width: w, height: h, shot, tip, pose, surfaceOnly, lit: scene.userData.baked }
  }

  const surfaceParts = new Set(['A4_2', 'Filament', 'MachinedPlate', 'Mirrors', 'GelPrint', 'BathTray'])

  async function exportStillGLB(frame, signal) {
    const { renderStillGLB } = await import('./blender.js?v=8')
    signal.throwIfAborted()
    const { shot, point, pose, width, height, surfaceOnly } = frame
    // Pose a separate high-detail machine. Reuse the preview lens verbatim
    // so a pan, zoom or orbit survives even in a tightly cropped still.
    const { model } = captureFrames()({ ...shot, ...pose }, point, point, width / height)
    if (surfaceOnly) model.traverseVisible(part => {
      if (part.isMesh && !surfaceParts.has(part.name)) part.visible = false
    })
    return renderStillGLB(frame, model, signal)
  }

  // A small raster preview and the full PNG share a frozen scene and lens.
  // Never run the path tracer just to switch between camera choices.
  async function renderStill(frame, { previewCanvas, sheetImage, signal, progress, rayTrace = false }) {
    const { lens, width, height, shot, tip, pose, surfaceOnly } = frame
    const trace = rayTrace && !previewCanvas && supportsStudio
    const hidden = []
    const sheet = model.getObjectByName('A4_2')
    const oldMap = sheet.material.map
    const map = sheetImage && printedSurface(sheetImage, 4)
    const w = canvas.width, h = canvas.height, quick = preview
    try {
      if (map) {
        // The tracer has a separate Three bundle. Use its sRGB transfer
        // (identical to P3) to unpack raw paper channels without conversion.
        if (trace) map.colorSpace = THREE.SRGBColorSpace
        sheet.material.map = map
      }
      if (shot.machine === 'mirror') rig.update({ ...shot, ...pose }, tip)
      if (surfaceOnly) {
        contacts.value = false
        scene.traverseVisible(part => {
          if (part.isMesh && !surfaceParts.has(part.name))
            hidden.push(part)
        })
        for (const part of hidden) part.visible = false
      }
      if (trace) {
        return await tracePNG(width, height, signal, progress, lens, surfaceOnly)
      }
      const factor = previewCanvas ? (context ? 1280 : 800) / Math.max(width, height) : 1
      resize(Math.round(width * factor), Math.round(height * factor), false)
      if (context) renderer.shadowMap.needsUpdate = true
      renderer.render(scene, lens, null, surfaceOnly)
      if (previewCanvas || readP3) {
        const image = previewCanvas ?? document.createElement('canvas')
        image.width = canvas.width
        image.height = canvas.height
        try {
          const output = image.getContext('2d', { colorSpace: inkSpace() })
          if (readP3) {
            // Bound temporary memory even at 4K.
            for (let y = 0; y < image.height; y += 128) {
              const rows = Math.min(128, image.height - y)
              copyPixels(context, output, 0, y, image.width, rows, 0, image.height - y - rows)
            }
          } else output.drawImage(canvas, 0, 0)
          if (!previewCanvas) return await new Promise(resolve => image.toBlob(resolve, 'image/png'))
          return
        } finally {
          if (!previewCanvas) image.width = image.height = 1
        }
      }
      return new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
    } finally {
      contacts.value = true
      sheet.material.map = oldMap
      map?.dispose()
      for (const part of hidden) part.visible = true
      if (shot.machine === 'mirror') rig.update(shot, tip)
      if (!trace) {
        resize(w, h, quick)
        if (context) renderer.shadowMap.needsUpdate = true
        renderer.render(scene, camera)
      }
    }
  }
  return {
    canvas, resize, setBed, prepareGel, render, captureFrames, traceMovie, tracePNG, stillFrame, renderStill, exportStillGLB, hardware: !!context,
    supportsStudio, readyLighting, enableLighting: baked && (value => baked.enable(value)),
  }
}
