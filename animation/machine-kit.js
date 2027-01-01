import * as T from './vendor.js?v=6'

// Shared stock, turned parts and finishes for the three A4 machines.
const finishes = {
  profile: [0xdbe0e3, 0xb9bfc3, 0x747b81, 0x343a40, 0x222629],
  unit: [0xd4d6d5, 0xb2b6b8, 0x74787b, 0xff5100, 0x222325],
  span: [0xf6f7f5, 0xbbbbb6, 0x7a7c7c, 0x252625, 0x141414],
}
const tau = Math.PI * 2
function mat(color, metalness = 0.1, roughness = 0.4) {
  return new T.MeshStandardMaterial({ color, metalness, roughness })
}
function add(parent, material, geometry, x = 0, y = 0, z = 0, name = '') {
  const mesh = new T.Mesh(geometry, material)
  mesh.name = name || geometry.type.replace('Geometry', '')
  mesh.position.set(x, y, z)
  geometry.userData.refined = true
  mesh.castShadow = mesh.receiveShadow = !material.transparent && !material.isMeshBasicMaterial
  parent.add(mesh)
  return mesh
}
function group(parent, x = 0, y = 0, z = 0, name = '') {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.name = name
  parent.add(g)
  return g
}
function box(p, m, x, y, z, w, h, d, b = 0) {
  return add(
    p,
    m,
    b ? new T.RoundedBoxGeometry(w, h, d, b > 0.03 ? 4 : 2, b) : new T.BoxGeometry(w, h, d),
    x,
    y,
    z,
  )
}
// Loft a machined perimeter independently of the edge fillet. Round corners
// use circular arcs. The chamfer variant has four diagonal facets.
function profile(w, h, d, r, b, cut) {
  const R = Math.min(w * 0.5, d * 0.5, Math.max(0.0002, r))
  b = Math.min(Math.max(0.0001, b), h * 0.497, R * 0.97)
  const xyz = [],
    norm = [],
    faces = [],
    uv = []
  const outline = []
  const n = cut ? 1 : Math.min(24, Math.max(5, Math.ceil(R * 64)))
  for (let i = 0; i < 4; ++i) {
    const cx = [1, -1, -1, 1][i] * (w * 0.5 - R),
      cz = [1, 1, -1, -1][i] * (d * 0.5 - R)
    for (let j = 0; j <= n; ++j) {
      const a = ((i + j / n) * Math.PI) / 2
      const dx = Math.cos(a),
        dz = Math.sin(a)
      const edge = [cx + R * dx, cz + R * dz]
      if (cut) {
        const k = ((i + (j ? 0.5 : 0)) * Math.PI) / 2
        const last = k - Math.PI / 4
        const p = k - Math.PI / 8
        for (const angle of [last, k])
          outline.push([
            ...edge,
            Math.cos(angle),
            Math.sin(angle),
            Math.cos(p) / Math.cos(Math.PI / 8),
            Math.sin(p) / Math.cos(Math.PI / 8),
          ])
      } else outline.push([...edge, dx, dz, dx, dz])
    }
  }
  const N = outline.length,
    slices = b > 0.012 ? 5 : 3
  for (const s of [-1, 1]) {
    for (let j = 0; j <= slices; j++) {
      const a = ((s < 0 ? 1 - j / slices : j / slices) * Math.PI) / 2
      const u = Math.cos(a),
        v = Math.sin(a) * s
      const Y = s * (h / 2 - b) + b * v,
        offset = b * (1 - u)
      const base = xyz.length / 3
      for (const [x, z, nx, nz, ox, oz] of outline) {
        xyz.push(x - ox * offset, Y, z - oz * offset)
        norm.push(nx * u, v, nz * u)
        uv.push(0.5 + x / w, 0.5 - z / d)
      }
      if (base)
        for (let j = 0; j < N; j++) {
          const A = base + j,
            B = base + ((j + 1) % N)
          faces.push(A - N, A, B, B, B - N, A - N)
        }
    }
  }
  for (const s of [-1, 1]) {
    const first = s === 1 ? xyz.length / 3 - N - 1 : 0
    const center = xyz.length / 3
    xyz.push(0, (s * h) / 2, 0)
    norm.push(0, s, 0)
    uv.push(0.5, 0.5)
    for (let i = 0; i < N; i++) {
      const a = first + i,
        c = first + ((i + 1) % N)
      faces.push(center, s === 1 ? c : a, s === 1 ? a : c)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(faces)
  return geo
}
function slab(p, m, x, y, z, w, h, d, r, b = 0.006, cut = false) {
  if (!r) return box(p, m, x, y, z, w, h, d, b)
  return add(p, m, profile(w, h, d, r, b, cut), x, y, z, 'Shell')
}
function cyl(p, m, x, y, z, r, h, t = r, n = 56) {
  return add(p, m, new T.CylinderGeometry(t, r, h, n), x, y, z)
}
function ring(p, m, x, y, z, r, t) {
  const o = add(p, m, new T.TorusGeometry(r, t, 10, 72), x, y, z)
  o.rotation.x = Math.PI * 0.5
  return o
}
function rod(p, m, a, b, r) {
  const v = new T.Vector3(...a),
    q = new T.Vector3(...b)
  const mid = v.clone().lerp(q, 0.5)
  const o = cyl(p, m, mid.x, mid.y, mid.z, r, v.distanceTo(q), r, 26)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(v).normalize())
  return o
}
function label(p, text, x, y, z, w, h, color, plane = 'top') {
  const cv = document.createElement('canvas')
  cv.width = Math.round((84 * w) / h)
  cv.height = 84
  const ctx = cv.getContext('2d')
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.font = '64px Draft, monospace'
  ctx.fillStyle = ctx.strokeStyle = color
  ctx.lineWidth = 1.4
  ctx.fillText(text, cv.width / 2, 43, cv.width - 2)
  ctx.strokeText(text, cv.width / 2, 43, cv.width - 2)
  const map = new T.CanvasTexture(cv)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  const o = add(
    p,
    new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.01, depthWrite: false }),
    new T.PlaneGeometry(w, h),
    x,
    y,
    z,
    text,
  )
  if (plane === 'top') o.rotation.x = -Math.PI / 2
  return o
}
function mark(mesh, key) {
  mesh.userData.assemblyKey = key
  return mesh
}
function removeMeshes(parent) {
  for (const o of [...parent.children]) if (o.isMesh) parent.remove(o)
}
// Retain a rig anchor's animation, hit surface and lookup name.
function fit(anchor, part) {
  part.updateMatrix()
  anchor.geometry = part.geometry.applyMatrix4(part.matrix)
  anchor.material = part.material
  anchor.castShadow = part.castShadow
  anchor.receiveShadow = part.receiveShadow
  part.removeFromParent()
  return anchor
}
export function kit(key) {
  const [body, soft, edge, accent, ink] = finishes[key]

  const m = {
    body: key === 'span' ? mat(body, 0.06, 0.46) : mat(body, 0.52, 0.41),
    soft: mat(soft, 0.29, 0.42),
    edge: mat(edge, 0.44, 0.36),
    black: mat(0x171b20, 0.28, 0.31),
    void: mat(0x07090c, 0.16, 0.46),
    steel: mat(0xd5dbe1, 0.79, 0.23),
    hi: mat(0xf5f7f7, 0.12, 0.37),
    accent: mat(accent, 0.08, 0.36),
    led: mat(accent, 0.06, 0.25),
    ink: mat(ink, 0.21, 0.4),
  }
  m.led.emissive.setHex(accent)
  m.led.emissiveIntensity = 0.46
  // One continuous extruded section. The four undercuts and tapped centre
  // remain open all the way through to the end face, also at macro scale.
  function extrusion(parent, x, y, z, length, width, axis = 'x') {
    const face = [],
      g = group(parent, x, y, z, 'Extrusion')
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        u = Math.cos(a),
        v = Math.sin(a)
      const step = [
        [-0.493, 0.456],
        [-0.456, 0.493],
        [-0.122, 0.493],
        [-0.122, 0.407],
        [-0.278, 0.407],
        [-0.278, 0.346],
        [-0.124, 0.186],
        [0.124, 0.186],
        [0.278, 0.346],
        [0.278, 0.407],
        [0.122, 0.407],
        [0.122, 0.493],
      ]
      for (const [X, Y] of step) face.push(new T.Vector2((X * u + Y * v) * width, (Y * u - X * v) * width))
      const insert = group(g)
      insert.rotation.z = -a
      box(insert, m.edge, 0, width * 0.196, 0, width * 0.239, width * 0.004, length * 0.998)
    }
    const section = new T.Shape(face)
    const bore = new T.Shape()
    bore.absarc(0, 0, 0.088 * width, 0, tau, false)
    section.holes.push(bore)
    const stock = new T.ExtrudeGeometry(section, {
      depth: length - 0.01 * width,
      bevelSize: width * 0.005,
      bevelThickness: width * 0.005,
      bevelSegments: 1,
      curveSegments: 8,
    })
    add(g, m.body, stock, 0, 0, -(length - 0.01 * width) / 2)
    if (axis === 'x') g.rotation.y = Math.PI / 2
    if (axis === 'y') g.rotation.x = -Math.PI / 2
    return g
  }
  return { T, key, m, extrusion, add, group, box, slab, cyl, ring, rod, mat, label, mark, removeMeshes, fit, tau }
}
