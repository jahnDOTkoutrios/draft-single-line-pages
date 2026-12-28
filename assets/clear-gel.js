import * as T from '../animation/vendor.js?v=6'

// Freeze the drawn triangles in bed coordinates. Repeated letters share
// attributes and a colour change can split a single stroke across meshes.
// Include the end caps, whose transforms are relative to their parent.
function snapshot(source, inverse, intake) {
  const { attributes, index, drawRange } = source.geometry
  const { position, color } = attributes
  const limit = Math.min(index?.count ?? position.count, drawRange.start + drawRange.count)
  const indices = [], lookup = new Uint32Array(position.count)
  const vertices = [], p = new T.Vector3()
  for (let i = drawRange.start; i < limit; i++) {
    const v = index ? index.getX(i) : i
    if (!lookup[v]) lookup[v] = vertices.push(v)
    indices.push(lookup[v] - 1)
  }
  const rest = new Float32Array(vertices.length * 4)
  const transform = new T.Matrix4().multiplyMatrices(inverse, source.matrixWorld)
  let near = Infinity, far = 0
  for (let i = 0; i < vertices.length; i++) {
    p.fromBufferAttribute(position, vertices[i]).applyMatrix4(transform).sub(intake)
    const r = Math.hypot(p.x, p.z, .55 * p.y)
    near = Math.min(near, r)
    far = Math.max(far, r)
    p.toArray(rest, 4 * i)
    rest[4 * i + 3] = r
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices.length * 3, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(vertices.length * 3, 3))
  if (color) {
    const tint = new T.Float32BufferAttribute(vertices.length * color.itemSize, color.itemSize)
    for (let i = 0; i < vertices.length; i++) tint.copyAt(i, color, vertices[i])
    geo.setAttribute('color', tint)
  }
  geo.setIndex(indices)
  const mesh = new T.Mesh(geo, source.material)
  mesh.name = 'GelPrint'
  mesh.position.copy(intake)
  mesh.castShadow = source.castShadow
  mesh.receiveShadow = source.receiveShadow
  mesh.frustumCulled = false
  return { mesh, near, far, rest }
}

// The tilted highlights must follow the stretch. Accumulate area-weighted
// normals directly in the compact buffers, even on dense twisted glyphs.
function updateNormals(geometry) {
  const { position, normal } = geometry.attributes
  const p = position.array, n = normal.array, triangles = geometry.index.array
  n.fill(0)
  for (let i = 0; i < triangles.length; i += 3) {
    const a = 3 * triangles[i], b = 3 * triangles[i + 1], c = 3 * triangles[i + 2]
    const ux = p[b] - p[a], uy = p[b+1] - p[a+1], uz = p[b+2] - p[a+2]
    const vx = p[c] - p[a], vy = p[c+1] - p[a+1], vz = p[c+2] - p[a+2]
    const x = uy*vz - uz*vy, y = uz*vx - ux*vz, z = ux*vy - uy*vx
    n[a] += x; n[a+1] += y; n[a+2] += z
    n[b] += x; n[b+1] += y; n[b+2] += z
    n[c] += x; n[c+1] += y; n[c+2] += z
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i], y = n[i+1], z = n[i+2]
    const scale = 1 / (Math.sqrt(x*x + y*y + z*z) || 1)
    n[i] *= scale; n[i+1] *= scale; n[i+2] *= scale
  }
  normal.needsUpdate = true
}

// Each cross section samples the same travelling pressure front. The near
// side is already in tension while the far side still floats in the bath.
// Sample by distance once per frame, even for densely meshed solid letters.
const steps = 512
const smooth = T.MathUtils.smoothstep
const arrival = r => .42 + .58 * r
export function drainGel(model, bed) {
  const intake = new T.Vector3(-bed.width / 2 + .13, .347, bed.depth / 2 - .13)
  const pieces = []
  model.updateWorldMatrix(true, true)
  const inverse = model.matrixWorld.clone().invert()
  let near = Infinity, far = 0
  model.traverseVisible(source => {
    if (source.name !== 'GelPrint' || !source.isMesh || !source.geometry.drawRange.count) return
    const piece = snapshot(source, inverse, intake)
    pieces.push(piece)
    near = Math.min(near, piece.near)
    far = Math.max(far, piece.far)
  })
  const reach = Math.max(.45, far - near)
  const start = far - reach
  for (const piece of pieces) {
    piece.end = arrival((piece.far - start) / reach)
    for (let i = 3; i < piece.rest.length; i += 4)
      piece.rest[i] = Math.min(steps, Math.max(0, (piece.rest[i] - start) * steps / reach))
  }
  const table = new Float32Array((steps + 2) * 5)
  function flow(time) {
    const fall = smooth(time, .2, .94)
    for (let i = 0; i <= steps + 1; i++) {
      const r = i / steps
      const radius = start + reach * r
      const pull = smooth(time, .02 + .38 * r, arrival(r))
      const free = 1 - pull
      const neck = 4 * pull * free
      const eddy = neck * Math.sin(14 * time - 7 * radius)
      const turn = pull * (.53 + .28 * Math.cos(7 * radius - 11 * time)) + .74 * pull ** 3
      const k = 5 * i
      table[k] = free * Math.cos(turn)
      table[k + 1] = free * Math.sin(turn)
      table[k + 2] = .09 * neck + .085 * eddy
      table[k + 3] = Math.sqrt(free) * (1 - .67 * fall)
      // Leave the thinning thread on the grate until it actually reaches a slot.
      table[k + 4] = (.092 * neck + .086 * eddy) * (1 - fall) - .012 * smooth(pull, .98, 1)
    }
  }
  function deform({ mesh, rest }) {
    const { geometry } = mesh, { position } = geometry.attributes
    const xyz = position.array
    for (let i = 0, j = 0; i < rest.length; i += 4, j += 3) {
      const x = rest[i], y = rest[i + 1], z = rest[i + 2]
      const f = rest[i + 3]
      const lo = Math.floor(f), k = 5 * lo, b = f - lo, a = 1 - b
      const c = a * table[k] + b * table[k + 5], s = a * table[k + 1] + b * table[k + 6]
      // Turn parallel to each glass wall as the stream approaches it.
      const wallX = Math.min(1, (x + .13) * 1.4)
      const wallZ = Math.min(1, (z + bed.depth - .13) * 1.25)
      xyz[j] = x * c + z * s * wallX + a * table[k + 2] + b * table[k + 7]
      xyz[j + 1] = y * (a * table[k + 3] + b * table[k + 8]) + a * table[k + 4] + b * table[k + 9]
      xyz[j + 2] = z * c - x * s * wallZ
    }
    position.needsUpdate = true
    updateNormals(geometry)
  }
  return {
    draw({ t, hide, attach }) {
      for (const part of model.children) if (part.name === 'GelPrint' && part.visible) hide(part)
      const time = t / .55
      if (time >= 1) return
      flow(time)
      for (const piece of pieces) {
        if (time >= piece.end) continue
        deform(piece)
        attach(piece.mesh)
      }
    },
    dispose() {
      for (const { mesh } of pieces) mesh.geometry.dispose()
    },
  }
}
