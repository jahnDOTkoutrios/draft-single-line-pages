import { materialInk } from './ink-color.js'
import * as T from './vendor.js?v=6'
import { penAt } from './sequence.js?v=7'

const clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(x, h))
const profiles = { Ray: 0.31, Fork: 0.8, Comb: 1, Fan: 1, Reverse: 0.63 }
const TAU = Math.PI * 2

function grid(bed) {
  const pitch = Math.max(0.021, Math.sqrt((bed.width * bed.depth) / 19200))
  const cols = Math.ceil(bed.width / pitch),
    rows = Math.ceil(bed.depth / pitch)
  return { cols, rows, dx: bed.width / cols, dz: bed.depth / rows }
}

// Turn sampled paths into one exposure per crossing of a mirror. Holding the
// beam in place or adding more vertices to the same curve cannot stack hits.
export function exposures(clip, bed) {
  const { cols, rows, dx, dz } = grid(bed)
  const base = (clip.shot.spread ?? 16) / 200
  const hits = [],
    recent = new Map()
  const colors = new Map()
  let along = 0
  for (let i = 1; i < clip.points.length; i++) {
    const a = clip.points[i - 1],
      b = clip.points[i]
    if (!b.ink) {
      recent.clear()
      along = 0
      continue
    }
    const u = b.x - a.x,
      v = b.z - a.z,
      len = Math.hypot(u, v)
    if (!len) continue
    const { tool, color } = penAt(clip, (a.time + b.time) / 2)
    if (!colors.has(color)) {
      const tint = new T.Color(materialInk(color))
      // Dark stock takes a silver reflection when exposed with black.
      if (Math.max(tint.r, tint.g, tint.b) < 0.04) tint.set(0xd0d8e1)
      colors.set(color, tint)
    }
    const r = Math.max(0.79 * Math.hypot(dx, dz), base * profiles[tool])
    const x0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - r) / dx + cols / 2))
    const z0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - r) / dz + rows / 2))
    const x1 = Math.min(cols - 1, Math.floor((Math.max(a.x, b.x) + r) / dx + cols / 2))
    const z1 = Math.min(rows - 1, Math.floor((Math.max(a.z, b.z) + r) / dz + rows / 2))
    for (let j = z0; j <= z1; j++)
      for (let k = x0; k <= x1; k++) {
        const x = (k + 0.5 - cols / 2) * dx,
          z = (j + 0.5 - rows / 2) * dz
        const t = clamp(((x - a.x) * u + (z - a.z) * v) / (len * len))
        const d = Math.hypot(x - a.x - u * t, z - a.z - v * t)
        if (d > r) continue
        const id = j * cols + k,
          path = along + t * len
        const prev = recent.get(id)
        const same =
          prev && prev.tool === tool && prev.tint === colors.get(color) && path - prev.path < 2.4 * r
        if (same && prev.dist <= d) continue
        const hit = same ? prev : {}
        if (hit !== prev) hits.push(hit)
        const side = ((x - a.x) * v - (z - a.z) * u) / (r * len)
        Object.assign(hit, {
          id,
          x,
          z,
          r,
          tool,
          tint: colors.get(color),
          dist: d,
          path,
          side,
          time: a.time + t * (b.time - a.time),
          row: j,
          col: k,
        })
        recent.set(id, hit)
      }
    along += len
  }
  return hits
    .filter((h) => h.tool !== 'Fork' || h.dist >= Math.min(0.5 * h.r, Math.max(0, h.r - dx * 1.1)))
    .sort((a, b) => a.time - b.time)
}

// Interleave exposures across neighbouring mirrors instead of averaging
// older colours into grey. Offset every fourth row to break up diagonals.
// Bound each tile's history even for long sequences of custom colours.
export function expose(old, h, seconds, pass = (old?.pass ?? -1) + 1) {
  const { tool, tint, side, row, col, path } = h
  if (tool === 'Reverse' && old) {
    return {
      ...old, left: old.right, right: old.left, angle: -old.angle,
      phase: -old.phase, from: old.angle, seconds, pass,
    }
  }
  const same = old?.palette[0].equals(tint)
  const palette = same
    ? old.palette
    : [tint, ...(old?.palette ?? []).filter(c => !c.equals(tint)).slice(0, 5)]
  // Count a pass once, even at a self-intersection or a retraced corner.
  const repeats = same ? old.repeats + Number(old.pass !== pass) : 0
  const thread = row + col + Math.floor(row / 4)
  const slot = thread % palette.length
  const ridge = repeats > 0 && (thread + repeats) % 2 === 1
  let turn = 0.28
  if (tool === 'Comb') turn = (Math.floor(col / 2) % 2 ? 1 : -1) * 0.52
  if (tool === 'Fan') turn = 0.63 * side + 0.11 * Math.sin(13 * path)
  if (tool === 'Fork') turn = side < 0 ? -0.44 : 0.44
  if (tool === 'Reverse') turn = -0.32
  if (ridge) turn *= -1
  const angle = clamp(turn + (old?.angle || 0) * 0.39, -0.73, 0.73)
  return {
    palette, pass, repeats,
    left: palette[slot],
    right: palette[(slot + 1) % palette.length],
    shine: Math.min(0.44, 0.11 * repeats) * (ridge ? 1 : 0.18),
    angle,
    from: old?.angle || 0,
    seconds,
    phase: angle * 0.42 + Math.sin(row * 0.16 + col * 0.22) * 0.055,
    prism: tool === 'Comb' && Math.floor(col / 2) % 2 === 0,
  }
}

export function mirrors(model, bed) {
  const { cols, rows, dx, dz } = grid(bed),
    count = cols * rows
  const geometry = new T.BufferGeometry(),
    indices = []
  const positions = new T.Float32BufferAttribute(new Float32Array(count * 12), 3)
  const normals = new T.Float32BufferAttribute(new Float32Array(count * 12), 3)
  const colors = new T.Float32BufferAttribute(new Float32Array(count * 12), 3)
  for (const [name, attr] of Object.entries({ position: positions, normal: normals, color: colors })) {
    geometry.setAttribute(name, attr.setUsage(T.DynamicDrawUsage))
  }
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.27,
    roughness: 0.36,
    side: T.DoubleSide,
  })
  const field = new T.Mesh(geometry, mat)
  field.name = 'Mirrors'
  field.receiveShadow = true
  field.frustumCulled = false
  model.add(field)
  const xs = new Float32Array(count),
    zs = new Float32Array(count)
  function tilt(id, a) {
    const x = xs[id],
      z = zs[id],
      r = dx * 0.47,
      s = dz * 0.47
    const co = Math.cos(a),
      si = Math.sin(a)
    for (let j = 0; j < 4; j++) {
      const off = j === 0 || j === 3 ? -r : r
      positions.setXYZ(id * 4 + j, x + co * off, 0.326 + si * off, z + (j < 2 ? -s : s))
      normals.setXYZ(id * 4 + j, -si, co, 0)
    }
  }
  function paint(id, r, g, b) {
    for (let j = 0; j < 4; j++) colors.setXYZ(4 * id + j, r, g, b)
  }
  function blank(i) {
    const l = 0.021 + 0.012 * (0.5 + 0.5 * Math.sin(735.346 * i)) + 0.007 * Math.cos(zs[i] * 4 + xs[i] * 3)
    paint(i, l * 0.8, l, l * 1.24)
    tilt(i, 0)
  }
  for (let i = 0; i < count; i++) {
    xs[i] = ((i % cols) + 0.5 - cols / 2) * dx
    zs[i] = (Math.floor(i / cols) + 0.5 - rows / 2) * dz
    const k = 4 * i
    indices.push(k, k + 2, k + 1, k, k + 3, k + 2)
    blank(i)
  }
  geometry.setIndex(indices)
  geometry.computeBoundingSphere()
  let last,
    start,
    index,
    cursor,
    time = -1
  const waves = []
  let resetting = false
  const written = new Map(),
    cache = new WeakMap()
  return (shot, point) => {
    const { timeline, seconds } = shot
    if (resetting && shot.resetProgress == null) {
      for (let i = 0; i < count; i++) blank(i)
      resetting = false
    }
    if (timeline !== last || start !== shot.layerStart || seconds < time) {
      for (const id of written.keys()) blank(id)
      written.clear()
      waves.length = 0
      start = index = shot.layerStart
      cursor = 0
      last = timeline
    }
    time = seconds
    while (index <= shot.index) {
      const clip = timeline.clips[index]
      if (!cache.has(clip.points)) cache.set(clip.points, exposures(clip, bed))
      const seq = cache.get(clip.points)
      while (cursor < seq.length && (index < shot.index || seq[cursor].time <= point.time + 1e-8)) {
        const hit = seq[cursor++]
        const previous = written.get(hit.id)
        const at = clip.write + hit.time / clip.shot.speed
        // Space out impulses along a retraced stroke, independent of frame rate.
        if (timeline.reactive !== false && previous && at - (waves.at(-1)?.at ?? -1) > 0.09)
          waves.push({ x: hit.x, z: hit.z, at })
        written.set(hit.id, expose(previous, hit, at, index))
      }
      if (index === shot.index) break
      index++
      cursor = 0
    }
    while (waves.length && waves[0].at < seconds - 0.85) waves.shift()
    const yaw = (shot.yaw * Math.PI) / 180,
      slope = Math.cos((shot.tilt * Math.PI) / 180)
    const vx = Math.sin(yaw) * slope,
      vz = Math.cos(yaw) * slope
    for (const [id, m] of written) {
      const age = Math.max(0, seconds - m.seconds)
      const pulse = timeline.reactive !== false ? Math.exp(-age * 24) : 0
      let motion = 0
      if (timeline.reactive !== false) {
        motion = 0.115 * Math.sin(5.5 * xs[id] + 3 * zs[id] - 3.4 * seconds) * (1 - pulse)
        for (const wave of waves) {
          const dx = xs[id] - wave.x,
            dz = zs[id] - wave.z
          const distance = Math.sqrt(dx * dx + dz * dz)
          const elapsed = seconds - wave.at - distance / 1.35
          if (elapsed > 0 && elapsed < 0.36 && distance < 0.65) {
            motion +=
              0.53 *
              (1 - distance / 0.65) ** 2 *
              Math.sin((elapsed * TAU) / 0.36) *
              Math.sin((elapsed * Math.PI) / 0.36)
          }
        }
      }
      const a = clamp(
        m.angle +
          motion +
          (m.from - m.angle) * pulse * Math.cos(44 * age) +
          pulse * 0.62 * Math.sin(45 * age),
        -1.15,
        1.15,
      )
      tilt(id, a)
      // Glancing light picks up a little of the other face without
      // washing out the weave or hiding a pass at a particular angle.
      const sight = vx + xs[id] * 0.09 + zs[id] * 0.04
      const t = clamp(0.5 + (sight - m.phase + motion * 0.68) * 2.25)
      const mix = m.palette.length > 1 ? 0.08 * t * t * (3 - 2 * t) : 0
      const l = m.left,
        r = m.right
      const band = sight - 0.83 * a + 0.1 * vz
      const flash = m.shine + 0.52 / (1 + 420 * band * band) + 0.26 * pulse
      const k = (m.prism ? 0.56 : 1) * (0.78 + 0.18 * Math.cos(6 * band) + 0.21 * Math.sin(a * 4 + vz * 3))
      const b = 1 - mix
      paint(
        id,
        flash + k * (b * l.r + mix * r.r),
        flash + k * (b * l.g + mix * r.g),
        flash + k * (b * l.b + mix * r.b),
      )
    }
    // Reset the field along a travelling diagonal. The reflected strip
    // passes across each row as the facets turn back to their neutral face.
    if (shot.resetProgress != null) {
      resetting = true
      for (let i = 0; i < count; i++) {
        const phase = (shot.resetProgress * 1.22 - .5 - .73 * xs[i] / bed.width - .27 * zs[i] / bed.depth) / .22
        if (phase <= 0) continue
        blank(i)
        if (phase >= 1) continue
        const turn = Math.sin(Math.PI * phase) ** 2
        tilt(i, turn * 1.17)
        const shine = .03 + .28 * turn + .61 * turn ** 10
        paint(i, .71 * shine, .89 * shine, shine)
      }
    }
    positions.needsUpdate = normals.needsUpdate = colors.needsUpdate = true
  }
}

// Finite strip lights reflected in the polished housing. Sampling the room
// analytically keeps the highlights moving even in the low-cost preview.
function chrome(color) {
  const mat = new T.MeshStandardMaterial({ color, metalness: 0.99, roughness: 0.105 })
  mat.name = 'Loom chrome'
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 ray = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
      vec3 at = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
      vec3 room = normalize(ray + (at-vec3(0.,.4,0.))*.46);
      float u = room.x + .39*room.z;
      float v = room.y - .16*room.x;
      float ceiling = smoothstep(-.04,.04,v);
      float strip = 1.-smoothstep(.102,.135,abs(u+.34));
      float rim = 1.-smoothstep(.018,.038,abs(u-.48));
      float flag = (.14+.86*smoothstep(.03,.24,abs(u-.13)));
      float horizon = 1.-smoothstep(.04,.083,abs(v+.21));
      vec3 light = mix(vec3(.24,.26,.30)*(-v+.25),vec3(.76,.82,.93)*(.12+.72*v)*flag,ceiling);
      light += vec3(1.,.99,.96)*(strip*1.52+rim*.98+horizon*.71);
      light += vec3(.24,.55,1.)*(1.-smoothstep(.005,.055,abs(v-.19)));
      outgoingLight = diffuseColor.rgb * light + .21 * outgoingLight;
      #include <opaque_fragment>`,
    )
  }
  return mat
}

// Two rigid links with a fixed elbow-up solution. The offset behind the
// plate keeps the base rotation continuous even along the back edge.
export function armSize(bed) {
  const x = -bed.width * 0.14,
    z = -bed.depth / 2 - 0.56
  const length = Math.hypot(bed.width * 0.64, bed.depth + 0.56, 0.35) * 0.525
  return { x, z, length }
}
export function armPose(arm, point) {
  const dx = point.x - arm.x,
    dz = point.z - arm.z
  const reach = Math.hypot(dx, dz),
    rise = 0.105 + point.h
  const bend = Math.acos(Math.min(1, Math.hypot(reach, rise) / (2 * arm.length)))
  const slope = Math.atan2(rise, reach)
  return { yaw: Math.atan2(dx, dz), shoulder: slope + bend, elbow: -2 * bend, wrist: bend - slope }
}

export function mirror({ model, bed, group, detail, components }) {
  model.getObjectByName('A4').visible = false
  const { width: w, depth: d } = bed
  const finish = (color, metalness = 0.1, roughness = 0.38) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const dark = finish(0x171a1c, 0.23),
    graphite = finish(0x42484a, 0.34),
    cord = finish(0x111314, 0.08),
    silver = chrome(0xcfd4d5),
    lens = chrome(0x303a40),
    lightBlue = finish(0x63caff, 0.09),
    satin = finish(0xb5babb, 0.32, 0.42)
  lightBlue.emissive.set(0x052240)
  // The covers are thin diffusing skins. Grazing angles catch the light
  // while the mechanism remains visible through the flat panels.
  function resin(opacity, medium) {
    const material = finish(0xe4e9e9, 0.09, 0.32)
    Object.assign(material, { transparent: true, opacity, depthWrite: false, name: 'Diffuser' })
    material.userData.traceResin = medium
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float edgePower = pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),2.);
        diffuseColor.a = mix(diffuseColor.a,.92,edgePower);
        outgoingLight = mix(outgoingLight,vec3(.31,.36,.38),edgePower*.74);
        #include <opaque_fragment>`,
      )
    }
    return material
  }
  const shell = resin(0.46, 'frosted'),
    clear = resin(0.24, 'resin')
  const tint = finish(0x3399ff, 0.12, 0.25)
  const beam = new T.MeshBasicMaterial({ color: 0xffffff })
  const mesh = (parent, geometry, mat, x, y, z) => {
    const part = new T.Mesh(geometry, mat)
    part.position.set(x, y, z)
    part.castShadow = part.receiveShadow = !mat.transparent && mat !== beam && mat !== cord
    parent.add(part)
    return part
  }
  const box = (parent, mat, x, y, z, a, b, c, r = 0) =>
    mesh(
      parent,
      r ? new T.RoundedBoxGeometry(a, b, c, detail.full ? 3 : 1, r) : new T.BoxGeometry(a, b, c),
      mat,
      x,
      y,
      z,
    )
  const disk = (parent, mat, x, y, z, r, h, top = r) =>
    mesh(parent, new T.CylinderGeometry(top, r, h, detail.full ? 112 : 40), mat, x, y, z)
  const hoop = (parent, mat, r, t, y) => {
    const ring = mesh(
      parent,
      new T.TorusGeometry(r, t, detail.full ? 24 : 10, detail.full ? 96 : 44),
      mat,
      0,
      y,
      0,
    )
    ring.rotation.x = Math.PI / 2
    return ring
  }
  const crown = (parent, mat, y, radius, height) => {
    const dome = mesh(
      parent,
      new T.SphereGeometry(radius, detail.full ? 80 : 36, detail.full ? 28 : 12, 0, TAU, 0, Math.PI / 2),
      mat,
      0,
      y,
      0,
    )
    dome.scale.y = height / radius
  }
  const Y = new T.Vector3(0, 1, 0),
    delta = new T.Vector3()
  function connect(part, p, q) {
    delta.subVectors(q, p)
    part.position.copy(p).lerp(q, 0.5)
    part.scale.y = delta.length()
    part.quaternion.setFromUnitVectors(Y, delta.normalize())
  }
  const X = w / 2,
    Z = d / 2
  // Recessed bed and paired electronics under moulded covers.
  box(model, graphite, 0, 0.108, -0.35, w + 0.84, 0.19, d + 1.06, 0.085)
  box(model, satin, 0, 0.205, 0, w + 0.37, 0.158, d + 0.38, 0.072)
  box(model, dark, 0, 0.287, 0, w + 0.072, 0.053, d + 0.072, 0.022)
  box(model, shell, 0, 0.16, -0.35, w + 0.93, 0.268, d + 1.236, 0.128)
  const update = mirrors(model, bed)

  function lead(parent, mat, r, coords) {
    const path = new T.CatmullRomCurve3(coords.map((v) => new T.Vector3(...v)))
    return mesh(
      parent,
      new T.TubeGeometry(path, detail.full ? 40 : 20, r, detail.full ? 12 : 6, false),
      mat,
      0,
      0,
      0,
    )
  }
  const rails = [], sides = []
  for (const a of [-1, 1]) {
    const first = model.children.length
    const x = a * (X + 0.268)
    const body = box(model, graphite, x, 0.222, 0, 0.258, 0.129, d + 0.12, 0.054)
    const cover = box(model, shell, x, 0.249, 0, 0.414, 0.273, d + 0.505, 0.121)
    const rods = [], sockets = []
    for (const side of [-1, 1]) {
      const rod = disk(model, side === a ? dark : silver, x + side * 0.096, 0.303, 0, 0.019, d + 0.09)
      rod.rotation.x = Math.PI / 2
      rods.push(rod)
    }
    const stripStart = model.children.length
    box(model, dark, x, 0.306, 0, 0.118, 0.053, d * 0.44, 0.023)
    for (let i = -2; i <= 2; i++)
      box(model, a === 1 ? lightBlue : satin, x, 0.338, i * 0.047, 0.104, 0.012, 0.017, 0.005)
    const strip = model.children.slice(stripStart)
    for (const sign of [-1, 1]) {
      const z = sign * d * 0.324
      const seat = box(model, graphite, x, 0.314, z, 0.15, 0.058, d * 0.138, 0.023)
      const washer = disk(model, silver, x, 0.351, z, 0.037, 0.018)
      const bolt = disk(model, dark, x, 0.362, z, 0.018, 0.008)
      sockets.push({ seat, washer, bolt })
    }
    rails.push(model.children.slice(first))
    const zEdge = a * (Z + 0.121)
    const edge = box(model, clear, 0, 0.266, zEdge, w + 0.17, 0.128, 0.203, 0.06)
    const trimStart = model.children.length
    box(model, graphite, 0, 0.29, zEdge, w + 0.12, 0.034, 0.057, 0.015)
    box(model, satin, 0, 0.314, zEdge, w + 0.12, 0.016, 0.018, 0.006)
    sides.push({ side: a, body, cover, rods, strip, sockets, edge, trim: model.children.slice(trimStart) })
  }
  const arm = armSize(bed),
    L = arm.length
  const pivot = (parent, x, y, z) => {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  // Slewing base and forked shoulder.
  const base = pivot(model, arm.x, 0, arm.z)
  const spineStart = model.children.length
  // Common rear spine captures the turntable and connects both side rails.
  const backbone = box(model, graphite, 0, 0.235, arm.z, w + 0.82, 0.18, 0.62, 0.086)
  const lid = box(model, shell, 0, 0.298, arm.z, w + 0.92, 0.19, 0.78, 0.094)
  const buses = []
  for (const sign of [-1, 1]) {
    const end = sign * (X + 0.268)
    const start = arm.x + sign * 0.32
    const span = Math.abs(end - start)
    const mid = (end + start) / 2
    const startIndex = model.children.length
    box(model, dark, mid, 0.33, arm.z, span, 0.046, 0.16, 0.022)
    box(model, satin, mid, 0.35, arm.z + 0.044, span, 0.024, 0.021, 0.009)
    box(model, lightBlue, mid, 0.35, arm.z - 0.044, span, 0.02, 0.018, 0.008)
    const bar = model.children.slice(startIndex)
    const ring = disk(model, silver, end, 0.342, arm.z, 0.098, 0.058)
    const cap = disk(model, graphite, end, 0.37, arm.z, 0.052, 0.02)
    buses.push({ side: sign, bar, ring, cap })
  }
  const spine = model.children.slice(spineStart)
  const flange = disk(base, satin, 0, 0.383, 0, 0.367, 0.039)
  disk(base, dark, 0, 0.285, 0, 0.325, 0.147, 0.292)
  const sleeve = disk(base, clear, 0, 0.32, 0, 0.352, 0.22, 0.317)
  const hub = disk(base, silver, 0, 0.404, 0, 0.269, 0.05)
  const gasket = disk(base, cord, 0, 0.444, 0, 0.247, 0.037)
  const turret = pivot(base, 0, 0.875, 0)
  disk(turret, graphite, 0, -0.343, 0, 0.247, 0.148, 0.213)
  const collar = disk(turret, shell, 0, -0.295, 0, 0.27, 0.25, 0.238)
  const forks = []
  for (const a of [-1, 1]) {
    const bracket = box(turret, satin, a * 0.167, -0.136, 0, 0.078, 0.38, 0.266, 0.036)
    const cover = box(turret, clear, a * 0.167, -0.109, 0, 0.109, 0.491, 0.338, 0.054)
    forks.push({ side: a, bracket, cover })
  }
  const upper = pivot(turret, 0, 0, 0),
    fore = pivot(upper, 0, 0, L),
    wrist = pivot(fore, 0, 0, L)
  const bearings = [], links = []
  // Coaxial bearings with a dark gasket, a brushed hub and a clear end cap.
  function bearing(parent, r, width) {
    const axle = (mat, x, rad, h) => {
      const part = disk(parent, mat, x, 0, 0, rad, h)
      part.rotation.z = Math.PI / 2
      return part
    }
    axle(graphite, 0, r, width)
    for (const a of [-1, 1]) {
      const x = (a * width) / 2
      const race = axle(silver, x, r * 0.9, 0.033)
      const seal = axle(dark, x + a * 0.022, r * 0.72, 0.024)
      const hub = axle(satin, x + a * 0.039, r * 0.41, 0.018)
      const pin = axle(lens, x + a * 0.05, r * 0.226, 0.012)
      const cover = axle(clear, x + a * 0.036, r * 1.04, 0.065)
      const bolts = []
      for (let j = 0; j < 4; j++) {
        const angle = (TAU * j) / 4
        const bolt = disk(
          parent,
          silver,
          x + a * 0.039,
          r * 0.57 * Math.sin(angle),
          r * 0.57 * Math.cos(angle),
          0.011,
          0.012,
        )
        bolt.rotation.z = Math.PI / 2
        bolts.push(bolt)
      }
      bearings.push({ side: a, race, seal, hub, pin, cover, bolts })
    }
  }

  bearing(upper, 0.203, 0.433)
  bearing(fore, 0.176, 0.358)
  bearing(wrist, 0.127, 0.234)
  function link(parent, r, sign) {
    const length = L - 0.23
    // Taper the moulded shroud toward the distal joint.
    const shroud = box(parent, shell, 0, 0, L / 2, r * 1.76, r * 2, length + 0.12, r * 0.61)
    const v = shroud.geometry.attributes.position
    for (let i = 0; i < v.count; i++) {
      const taper = 1 - (0.39 * v.getZ(i)) / L
      v.setXY(i, v.getX(i) * taper, v.getY(i) * taper)
    }
    shroud.geometry.computeVertexNormals()
    box(parent, graphite, 0, 0, L / 2, r * 0.76, r * 0.78, length, 0.039)
    const rods = [], clamps = []
    for (const a of [-1, 1]) {
      const rod = disk(parent, a === sign ? silver : dark, a * r * 0.58, 0, L * 0.5, r * 0.092, length)
      rod.rotation.x = Math.PI / 2
      rods.push(rod)
    }
    for (const u of [0.22, 0.74]) {
      const clip = box(parent, satin, 0, 0, L * u, r * 1.27, r * 1.31, 0.074, 0.021)
      const seal = box(parent, dark, 0, 0, L * u + 0.046, r * 1.18, r * 1.13, 0.019, 0.008)
      clamps.push({ clip, seal })
    }
    const wire = lead(parent, cord, 0.012, [
      [0, r * 0.5, 0.1],
      [0, r * 1.52, L * 0.29],
      [0, r * 1.43, L * 0.58],
      [0, r * 0.53, L - 0.1],
    ])
    const fibre = lead(parent, lightBlue, 0.009, [
      [sign * r * 0.52, 0, 0.1],
      [sign * r * 0.57, r * 0.54, L * 0.36],
      [sign * r * 0.54, r * 0.52, L * 0.68],
      [sign * r * 0.45, 0, L - 0.11],
    ])
    const marks = parent.children.length
    for (let i = -2; i <= 2; i++)
      box(
        parent,
        sign === 1 ? lightBlue : graphite,
        0,
        r * 0.983,
        L * 0.49 + i * 0.04,
        r * 0.85,
        0.012,
        0.017,
        0.005,
      )
    links.push({ sign, shroud, rods, clamps, wire, fibre, marks: parent.children.slice(marks) })
  }
  link(upper, 0.168, 1)
  link(fore, 0.139, -1)
  disk(wrist, graphite, 0, -0.14, 0, 0.084, 0.162)
  const cuff = disk(wrist, clear, 0, -0.165, 0, 0.109, 0.144)
  const coupling = disk(wrist, silver, 0, -0.225, 0, 0.093, 0.027)
  const chuck = disk(wrist, dark, 0, -0.247, 0, 0.071, 0.036)
  // The lens is positioned by the timeline and meets the wrist at y=.718+h.
  // Slim glass skirt around the stacked objective and its rotating filter.
  const objective = disk(group, dark, 0, 0.149, 0, 0.044, 0.08, 0.063)
  const bezel = disk(group, silver, 0, 0.174, 0, 0.07, 0.016)
  disk(group, graphite, 0, 0.201, 0, 0.072, 0.041)
  const filter = disk(group, tint, 0, 0.223, 0, 0.085, 0.011)
  const skirt = disk(group, clear, 0, 0.182, 0, 0.076, 0.085, 0.102)
  const rim = hoop(group, clear, 0.089, 0.016, 0.148)
  const bottomRing = hoop(group, graphite, 0.061, 0.004, 0.142)
  const seat = disk(group, silver, 0, 0.243, 0, 0.099, 0.022)
  const barrel = disk(group, dark, 0, 0.313, 0, 0.092, 0.127)
  const band = disk(group, satin, 0, 0.337, 0, 0.113, 0.053)
  const topRing = disk(group, graphite, 0, 0.377, 0, 0.108, 0.023)
  const housing = box(group, shell, 0, 0.318, 0, 0.336, 0.179, 0.336, 0.078)
  const wiring = []
  for (const a of [-1, 1]) {
    const post = disk(group, silver, 0.115 * a, 0.317, 0, 0.013, 0.142)
    const wire = lead(group, a === 1 ? lightBlue : cord, 0.006, [
      [a * 0.06, 0.262, 0],
      [a * 0.122, 0.269, 0.047],
      [a * 0.126, 0.342, 0.038],
      [a * 0.093, 0.363, 0],
    ])
    wiring.push({ side: a, post, wire })
  }
  const lensStart = group.children.length
  hoop(group, silver, 0.086, 0.009, 0.397)
  crown(group, lens, 0.393, 0.077, 0.022)
  disk(group, tint, 0, 0.416, 0, 0.027, 0.005)
  const cap = group.children.slice(lensStart)
  const guard = hoop(group, clear, 0.202, 0.04, 0.321)
  const guardRing = hoop(group, dark, 0.205, 0.005, 0.321)
  const cradle = hoop(group, satin, 0.175, 0.006, 0.322)
  const drum = new T.Group()
  group.add(drum)
  for (let i = 0; i < 5; i++) {
    const u = (i * TAU) / 5
    disk(drum, i ? dark : lightBlue, Math.cos(u) * 0.106, 0.394, Math.sin(u) * 0.106, 0.009, 0.01)
  }
  if (components) Object.assign(components, {
    rails, spine, base, turret, fore, upper, wrist, sides, backbone, lid, buses,
    flange, sleeve, hub, gasket, collar, forks, links, bearings, cuff, coupling, chuck,
    optics: { objective, bezel, filter, skirt, rim, bottomRing, seat, barrel, band,
      topRing, housing, wiring, cap, guard, guardRing, cradle, drum },
  })
  const bars = []
  for (let i = 0; i < 5; i++) bars.push(disk(group, beam, 0, 0, 0, 0.0055, 1, 0.003))
  const p = new T.Vector3(0, 0.11, 0),
    q = new T.Vector3(),
    white = new T.Color(0xffffff)
  const tools = Object.keys(profiles)
  return (shot, point) => {
    update(shot, point)
    tint.color.set(materialInk(shot.color))
    beam.color.copy(tint.color).lerp(white, 0.29)
    const n = tools.indexOf(shot.tool)
    drum.rotation.y = (n * TAU) / 5
    cradle.rotation.x = Math.PI / 2 + 0.47 * Math.cos(shot.seconds * 2.7 + n)
    cradle.rotation.y = shot.seconds * 1.6
    const pose = armPose(arm, point)
    turret.rotation.y = pose.yaw
    upper.rotation.x = -pose.shoulder
    fore.rotation.x = -pose.elbow
    wrist.rotation.x = -pose.wrist
    const count = [1, 2, 5, 3, 1][n]
    for (const [i, bar] of bars.entries()) {
      bar.visible = i < count && point.h < 0.007 && !!point.ink
      if (!bar.visible) continue
      const x = ((i - (count - 1) * 0.5) * ((shot.spread ?? 16) / 100)) / Math.max(count - 1, 1)
      const turn = n === 3 ? shot.seconds * 11 : 0
      q.set(Math.cos(turn) * x, 0.004, Math.sin(turn) * x)
      connect(bar, p, q)
    }
  }
}
