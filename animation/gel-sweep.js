// Sweep a filled Draft Regular face through the bath. The outline at each
// end is shared with the side walls, including counters and detached accents.
import { gelProfiles, wholeText } from './gel-profiles.js?v=2'

const radians = Math.PI / 180
const rims = new WeakMap()

export function swept(mode) {
  return mode === 'extrude' || mode === 'twist' || mode === 'revolve' || wholeText(mode)
}

// Fit the full rotation into the placement rectangle. The widest section of
// a turning rectangle can occur between its two faces, at its diagonal.
export function textFootprint(width, height, mode, amount = gelProfiles[mode]?.setting?.value) {
  if (!wholeText(mode)) return { width, height }
  const angle = Math.abs(amount) * radians
  if (mode === 'twistAll') {
    function span(w, h) {
      const a = Math.min(angle, Math.atan2(h, w))
      return w * Math.cos(a) + h * Math.sin(a)
    }
    return { width: span(width, height), height: span(height, width) }
  }
  // Pivot clearance plus the projection of the two rounded faces.
  const pad = 60 * Math.tan(angle / 4) + 85 * Math.sin(angle / 2)
  return { width: width + 2 * pad, height }
}

// Each cap triangle in the soft Draft mesh is followed by its reverse on
// the underside. Follow the directed edges where the two faces meet.
function contours(cap) {
  if (rims.has(cap)) return rims.get(cap)
  const { pos, indices } = cap
  const next = new Map(),
    lower = new Map()
  for (let i = 0; i < indices.length; i += 6) {
    for (let j = 0; j < 3; j++) {
      const a = indices[i + j],
        b = indices[i + ((j + 1) % 3)]
      if (pos[3 * a + 1] === 0 && pos[3 * b + 1] === 0) {
        next.set(a, b)
        lower.set(a, indices[i + 5 - j])
      }
    }
  }
  const loops = [],
    rim = []
  while (next.size) {
    let v = next.keys().next().value
    const loop = []
    do {
      const edge = { v, bottom: lower.get(v), x: pos[3 * v], z: pos[3 * v + 2], faces: [] }
      rim.push(edge)
      loop.push(edge)
      const n = next.get(v)
      next.delete(v)
      v = n
    } while (next.has(v))
    loops.push(loop)
  }
  // Print the face as the nozzle travels its boundary. Assign triangles
  // once per glyph, independent of how the user adjusts the sweep.
  for (let i = 0; i < indices.length; i += 6) {
    const a = 3 * indices[i],
      b = 3 * indices[i + 1],
      c = 3 * indices[i + 2]
    const x = (pos[a] + pos[b] + pos[c]) / 3,
      z = (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3
    let nearest,
      best = Infinity
    for (const edge of rim) {
      const d = (x - edge.x) ** 2 + (z - edge.z) ** 2
      if (d < best) {
        best = d
        nearest = edge
      }
    }
    nearest.faces.push(i)
  }
  rims.set(cap, loops)
  return loops
}

// In twist mode the lower face turns away from an upright reading face.
// Ease to zero angular velocity at both ends so the shoulders stay tangent.
// Revolve sweeps a sector around an axis just outside the type. The sign
// selects which edge is the pivot. A small radius offset leaves room for
// the two rounded ends, even as the arc approaches a straight extrusion.
function section(bounds, mode, amount, t) {
  const [left, back, right, front] = bounds
  if ((mode === 'revolve' || mode === 'revolveAll') && amount !== 0) {
    const half = (amount * radians) / 2
    const roll = (2 * t - 1) * half
    const s = Math.sin(roll),
      c = Math.cos(roll)
    const offset = 60 / Math.sin(half)
    // A front-to-back axle gives even a single line a common fan shape.
    if (mode === 'revolveAll') {
      const radius = (amount > 0 ? right : left) + offset
      return {
        roll,
        point(x, y, z) {
          return [x + (radius - x) * (1 - c) + y * s, (radius - x) * s + y * c, z]
        },
        normal(x, y, z) {
          return [x * c + y * s, y * c - x * s, z]
        },
      }
    }
    const pivot = amount > 0 ? Math.max(front, 716) : Math.min(back, 0)
    const radius = pivot + offset
    return {
      roll,
      point(x, y, z) {
        return [x, (radius - z) * s + y * c, z + (radius - z) * (1 - c) + y * s]
      },
      normal(x, y, z) {
        return [x, y * c - z * s, z * c + y * s]
      },
    }
  }
  const theta = mode === 'twist' || mode === 'twistAll' ? amount * radians : 0
  const reach = mode === 'twistAll' ? Math.hypot(right - left, front - back) * 0.32 : 105
  const depth = mode === 'extrude' ? 1.2 * amount : 120 + reach * Math.abs(theta)
  const roll = theta * (t * t * (3 - 2 * t) - 1)
  const s = Math.sin(roll),
    c = Math.cos(roll)
  const cx = (left + right) / 2,
    cz = (back + front) / 2
  const slope = (6 * t * (1 - t) * theta) / depth
  return {
    roll,
    point(x, y, z) {
      return [cx + (x - cx) * c + (z - cz) * s, y + depth * (t - 0.5), cz + (z - cz) * c - (x - cx) * s]
    },
    normal(x, y, z, u, v) {
      // The tangent to a helical wall has a vertical component. Rotating
      // normals alone would shade the twist like a straight extrusion.
      const ny = y + slope * ((u - cx) * z - (v - cz) * x)
      const inv = 1 / (Math.hypot(x, ny, z) || 1)
      return [(x * c + z * s) * inv, ny * inv, (z * c - x * s) * inv]
    },
  }
}

export function sweepBounds(bounds, loops, mode, amount) {
  if (mode === 'extrude' || !amount) return bounds
  let [left, back, right, front] = bounds
  if (mode === 'revolve') {
    const a = (Math.abs(amount) * radians) / 2
    const extension = (60 / Math.sin(a)) * (1 - Math.cos(a)) + 50 * Math.sin(a)
    if (amount > 0) front += extension + Math.max(0, 716 - front) * (1 - Math.cos(a))
    else back -= extension + Math.max(0, back) * (1 - Math.cos(a))
  } else {
    for (let j = 0; j <= 16; j++) {
      const layer = section(bounds, mode, amount, j / 16)
      for (const loop of loops)
        for (const [x, z] of loop) {
          const [u, , v] = layer.point(x, 0, z)
          left = Math.min(left, u)
          right = Math.max(right, u)
          back = Math.min(back, v)
          front = Math.max(front, v)
        }
    }
  }
  return [left, back, right, front]
}

export function sweep(cap, bounds, mode, amount) {
  const loops = contours(cap)
  const strips = []
  const courses =
    mode === 'extrude'
      ? Math.max(2, Math.ceil(amount / 40))
      : Math.max(3, Math.ceil(Math.abs(amount) / (mode === 'twist' || mode === 'twistAll' ? 12 : 20)))
  const samples = mode === 'extrude' ? 1 : 3
  const steps = courses * samples
  // All rings have the same topology. Allocate the final buffers once,
  // especially while scrubbing through a range of angles on a phone.
  const count = loops.reduce((sum, loop) => sum + loop.length, 0)
  const pos = new Float32Array(cap.pos.length + 3 * count * (steps - 1))
  const normal = new Float32Array(pos.length)
  const indices = new Array(cap.indices.length + 6 * count * steps)
  let extent = 0,
    offset = 0,
    end = 0
  function vertex(layer, x, y, z, nx, ny, nz) {
    const p = layer.point(x, y, z)
    extent = Math.max(extent, Math.abs(p[1]))
    const index = offset / 3
    const n = layer.normal(nx, ny, nz, x, z)
    for (let i = 0; i < 3; i++) {
      pos[offset] = p[i]
      normal[offset++] = n[i]
    }
    return index
  }
  function triangle(a, b, c) {
    indices[end++] = a
    indices[end++] = b
    indices[end++] = c
  }
  const base = section(bounds, mode, amount, 0),
    face = section(bounds, mode, amount, 1)
  // Reuse the vertex numbers on both caps, so the first and last wall
  // courses can connect to them directly with no seam.
  const top = new Uint8Array(cap.pos.length / 3)
  for (let i = 0; i < cap.indices.length; i += 6) {
    for (let j = 0; j < 3; j++) top[cap.indices[i + j]] = 1
  }
  for (let i = 0; i < cap.pos.length; i += 3) {
    const side = top[i / 3] ? face : base
    vertex(
      side,
      cap.pos[i],
      cap.pos[i + 1],
      cap.pos[i + 2],
      cap.normal[i],
      cap.normal[i + 1],
      cap.normal[i + 2],
    )
  }
  // Print one course at a time. Extra rings between courses keep the
  // rotational surfaces smooth without multiplying the number of passes.
  const prev = loops.map((loop) => loop.map((edge) => edge.bottom))
  for (let course = 0; course <= courses; course++) {
    const layer = section(bounds, mode, amount, course / courses)
    for (const [k, loop] of loops.entries()) {
      const rings = [prev[k]]
      if (course)
        for (let j = 1; j <= samples; j++) {
          const step = (course - 1) * samples + j
          const part = section(bounds, mode, amount, step / steps)
          rings.push(
            loop.map(({ v, x, z }) =>
              step === steps ? v : vertex(part, x, 0, z, cap.normal[3 * v], 0, cap.normal[3 * v + 2]),
            ),
          )
        }
      prev[k] = rings.at(-1)
      const strip = []
      function sample(i) {
        const a = 3 * prev[k][i]
        strip.push({ x: pos[a], y: pos[a + 1], z: pos[a + 2], roll: layer.roll, end })
      }
      sample(0)
      for (let i = 0; i < loop.length; i++) {
        const next = (i + 1) % loop.length
        for (let j = 1; j < rings.length; j++) {
          const a = rings[j - 1],
            b = rings[j]
          triangle(a[i], a[next], b[i])
          triangle(b[i], a[next], b[next])
        }
        if (!course || course === courses)
          for (const f of loop[i].faces) {
            const a = f + (course ? 0 : 3)
            triangle(cap.indices[a], cap.indices[a + 1], cap.indices[a + 2])
          }
        // Group tiny contour fragments into one motion sample.
        const last = strip.at(-1),
          p = 3 * prev[k][next]
        if (!next || Math.hypot(pos[p] - last.x, pos[p + 1] - last.y, pos[p + 2] - last.z) >= 12) sample(next)
      }
      strips.push(strip)
    }
  }
  return { pos, normal, indices, strips, courses, extent }
}
