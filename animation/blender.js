import { glbFile } from './glb.js?v=5'
import { inkMeshes, inkSheet } from './ink-mesh.js?v=4'
import { paperRenderer } from './sequence.js?v=19'
import { machines } from './machines.js?v=35'

// Use only referenced vertices. Cutters and growing prints reserve capacity
// past drawRange, and a single live edge may address a large source buffer.
function geometryData(geometry, material, start, count, selection) {
  const { position, normal, color, uv, gelFinish } = geometry.attributes
  const source = selection ?? geometry.index?.array
  const vertices = [], indices = source && new Uint32Array(count)
  if (source) {
    const local = new Map()
    for (let i = 0; i < count; i++) {
      const v = source[start + i]
      if (!local.has(v)) local.set(v, vertices.push(v) - 1)
      indices[i] = local.get(v)
    }
  } else {
    for (let i = start; i < start + count; i++) vertices.push(i)
  }
  function copy(attr, size, normalize = false) {
    const result = new Float32Array(vertices.length * size)
    let offset = 0
    for (const v of vertices) {
      let x = attr.getX(v), y = attr.getY(v), z = size === 3 ? attr.getZ(v) : 0
      if (normalize) {
        const length = Math.hypot(x, y, z)
        if (!length) y = 1
        else { x /= length; y /= length; z /= length }
      }
      result[offset++] = x
      result[offset++] = y
      if (size === 3) result[offset++] = z
    }
    return result
  }
  const colors = material.vertexColors && color ? copy(color, 3) : null
  if (colors) for (let i = 0; i < colors.length; i++) colors[i] = Math.max(0, Math.min(1, colors[i]))
  return {
    positions: copy(position, 3), indices, colors,
    gelFinish: gelFinish && copy(gelFinish, 3),
    normals: normal && copy(normal, 3, true), uv: uv && copy(uv, 2),
  }
}

// Keep untouched mirror tiles in a single mesh until their first exposure.
// Only the much smaller set of rocking, iridescent tiles needs a frame swap.
function mirrorField(file, part, parent, material, first) {
  const geo = part.geometry
  const { position, color } = geo.attributes
  const original = geo.clone()
  const changed = new Uint8Array(position.count / 4)
  function emit(source, ids, start, end) {
    if (!ids.length) return
    const data = geometryData(source, part.material, 0, ids.length, ids)
    // Each mirror is an isolated flat quad. Its face normal follows the
    // winding, so there's no need to repeat it four times on every frame.
    data.normals = null
    const rgba = new Uint8Array(data.colors.length / 3 * 4)
    for (let i = 0, j = 0; i < data.colors.length; i += 3) {
      rgba[j++] = Math.round(data.colors[i] * 255)
      rgba[j++] = Math.round(data.colors[i + 1] * 255)
      rgba[j++] = Math.round(data.colors[i + 2] * 255)
      rgba[j++] = 255
    }
    data.colors = rgba
    const mesh = file.mesh('Mirrors', material, data)
    file.visible(file.node('Mirrors', parent, { mesh }), start, end)
  }
  function append(ids, i) {
    const j = i * 4
    ids.push(j, j + 2, j + 1, j, j + 3, j + 2)
  }
  return {
    capture(frame) {
      if (frame === first) return
      const old = [], live = []
      for (let i = 0; i < changed.length; i++) {
        const j = i * 12
        if (!changed[i]) {
          if (position.array[j + 1] === original.attributes.position.array[j + 1] &&
              color.array[j] === original.attributes.color.array[j] &&
              color.array[j + 1] === original.attributes.color.array[j + 1] &&
              color.array[j + 2] === original.attributes.color.array[j + 2]) continue
          changed[i] = 1
          append(old, i)
        }
        append(live, i)
      }
      emit(original, old, first, frame - 1)
      emit(geo, live, frame, frame)
    },
    finish(last) {
      const rest = []
      for (let i = 0; i < changed.length; i++) if (!changed[i]) append(rest, i)
      emit(original, rest, first, last)
    },
  }
}

// The mill rebuilds whole stock tiles as the bit moves. Split each tile
// into small patches without cutting any triangles. Keep a patch visible
// until its geometry actually changes, then batch patches by lifetime.
function milledStock(file, root) {
  const tiles = new Map(), retired = new Map()
  function retire(patch) {
    const { first, material } = patch
    const key = first + ':' + material
    if (!retired.has(key)) retired.set(key, { first, material, pieces: [] })
    retired.get(key).pieces.push(patch.data)
  }
  function same(a, b) {
    return Object.keys(a).every(k => a[k] === b[k] ||
      (a[k]?.length === b[k]?.length && a[k].every((v, i) => v === b[k][i])))
  }
  function capture(part, material, frame, start, count, version) {
    const g = part.geometry
    const last = tiles.get(part)
    if (last?.g === g && last.version === version && last.material === material &&
        last.start === start && last.count === count) {
      last.frame = frame
      return
    }
    const chunks = new Map()
    const { position } = g.attributes
    const ids = g.index.array
    for (let i = start; i < start + count; i += 3) {
      const a = ids[i], b = ids[i + 1], c = ids[i + 2]
      const x = position.getX(a) + position.getX(b) + position.getX(c)
      const z = position.getZ(a) + position.getZ(b) + position.getZ(c)
      const key = Math.floor(x * 16) + 65536 * Math.floor(z * 16)
      if (!chunks.has(key)) chunks.set(key, [])
      chunks.get(key).push(a, b, c)
    }
    const patches = new Map()
    for (const [key, selection] of chunks) {
      const data = geometryData(g, part.material, 0, selection.length, selection)
      const old = last?.patches.get(key)
      if (old && old.material === material && same(data, old.data)) {
        patches.set(key, old)
        last.patches.delete(key)
      } else {
        patches.set(key, { first: frame, material, data })
      }
    }
    last?.patches.forEach(retire)
    tiles.set(part, { g, version, material, patches, frame, start, count })
  }
  function flush(frame) {
    for (const [part, tile] of tiles) {
      if (tile.frame > frame) continue
      tile.patches.forEach(retire)
      tiles.delete(part)
    }
    for (const { first, material, pieces } of retired.values()) {
      const data = {}
      let offset = 0
      for (const piece of pieces) {
        for (let i = 0; i < piece.indices.length; i++) piece.indices[i] += offset
        offset += piece.positions.length / 3
      }
      for (const [key, attr] of Object.entries(pieces[0])) {
        if (!attr) continue
        const joined = new attr.constructor(pieces.reduce((n, p) => n + p[key].length, 0))
        let start = 0
        for (const p of pieces) {
          joined.set(p[key], start)
          start += p[key].length
        }
        data[key] = joined
      }
      const mesh = file.mesh('MachinedPlate', material, data)
      file.visible(file.node('MachinedPlate', root, { mesh }), first, frame)
    }
    retired.clear()
  }
  return { capture, flush }
}

function mechanism(file, model, timeline, machine) {
  const root = file.node(machines[machine].label)
  const stock = machine === 'drill' ? milledStock(file, root) : null
  const actors = new Map(), active = new Map(), shared = new WeakMap()
  // The animated marks are real geometry. The surface map contains only
  // registration marks, fabric weave or the printer grid.
  let sheetMap
  function blankSurface() {
    if (!sheetMap) {
      const image = document.createElement('canvas')
      paperRenderer(image, 2048)({ bed: timeline.bed, clips: [{ machine, layerStart: 0, dabs: [] }] }, 0, { time: 0 })
      sheetMap = { image, version: 0, flipY: false }
    }
    return sheetMap
  }
  function actor(part, frame) {
    if (part === model) return root
    let track = actors.get(part)
    if (track?.frame === frame) return track.id
    const parent = actor(part.parent, frame)
    if (!track) {
      const id = file.node(part.name || (part.isMesh ? 'Part' : 'Assembly'), parent)
      track = { id, motion: file.moving(id) }
      actors.set(part, track)
    }
    track.frame = frame
    if (!part.matrixAutoUpdate) part.matrix.decompose(part.position, part.quaternion, part.scale)
    track.motion.pose(part, frame)
    return track.id
  }
  function close(part, item, last) {
    item.mirrors?.finish(last)
    for (const [id, first] of item.pieces) file.visible(id, first, last)
    active.delete(part)
  }
  function capture(frame, layerStart) {
    model.traverseVisible(part => {
      if (!part.isMesh || part.name === 'PaperDetail') return
      const { geometry: g, material: m } = part
      const total = (g.index ?? g.attributes.position).count
      const start = g.drawRange.start, count = Math.min(g.drawRange.count, total - start)
      if (!count) return
      const map = part.name === 'A4_2' ? blankSurface() : m.map
      const material = file.material(m, map)
      const attrs = g.attributes
      // Retain the bath's sculpted surface and animate the fill level.
      // Its very small local ripple would duplicate the full tank per frame.
      // A fresh sheet resets every tile. Retire the old animated set
      // instead of re-exporting thousands of now stationary tiles.
      const version = part.name === 'Mirrors' ? layerStart : m.userData.opticalMedium === 'gel' ? 0 :
        [attrs.position.version, attrs.normal?.version, attrs.color?.version, attrs.uv?.version, g.index?.version].join('/')
      if (stock && part.name === 'MachinedPlate' && g.index) {
        return stock.capture(part, material, frame, start, count, version)
      }
      const parent = actor(part, frame)
      let item = active.get(part)
      if (item && (item.geo !== g || item.material !== material || item.version !== version ||
          start !== item.start || count < item.count || (start && count !== item.count))) {
        close(part, item, frame - 1)
        item = null
      }
      if (!item) {
        item = { geo: g, version, material, start, count: 0, pieces: [] }
        if (part.name === 'Mirrors') item.mirrors = mirrorField(file, part, parent, material, frame)
        active.set(part, item)
      }
      item.frame = frame
      if (item.mirrors) return item.mirrors.capture(frame)
      if (item.count === count) return

      // Growing bodies use immutable, ordered indices. Export each new ring
      // once, keeping the prior pieces until this print leaves the scene.
      const whole = !start && !item.count && count === total
      const name = part.name || m.name || 'Part'
      const cached = shared.get(g)
      let mesh = whole && cached?.version === version && cached.material === material ? cached.mesh : null
      if (mesh == null) {
        const data = geometryData(g, m, start + item.count, count - item.count)
        mesh = file.mesh(name, material, data)
        if (whole) shared.set(g, { version, material, mesh })
      }
      item.pieces.push([file.node(name, parent, { mesh }), frame])
      item.count = count
    })
    stock?.flush(frame - 1)
    for (const [part, item] of active) if (item.frame !== frame) close(part, item, frame - 1)
  }
  return {
    capture,
    finish(last) {
      stock?.flush(last)
      for (const [part, item] of active) close(part, item, last)
      for (const {motion} of actors.values()) motion.finish()
    },
  }
}

export function renderStillGLB({ width, height, shot, lens }, model, signal) {
  const { timeline, seconds, index, machine, tool } = shot
  // An interrupted drawing can reuse its clip after the dialog closes.
  // Scope the stroke cache to this snapshot, including all earlier passes.
  return renderGLB({
    width, height, signal, still: { seconds, machine, tool },
    timeline: { ...timeline, clips: timeline.clips.map(clip => ({ ...clip })) },
    sample: () => ({ model, camera: lens, index, scene: 0 }),
    progress() {},
  })
}

export async function renderGLB({ width, height, fps = 24, duration, offset, upper, timeline, sample, signal, progress, still }) {
  const frames = still ? 1 : Math.ceil(fps * duration)
  if (!Number.isSafeInteger(frames) || frames < 1) throw new Error('Choose a valid timeline length.')
  const rigs = []
  const file = glbFile({ width, height, fps, frames, cameras: [], rigs, still })
  let previousRig
  let model, machine, camera, cut, perspective, previous, sheet, ink, material
  const marks = []
  function finishSheet(end) {
    for (const [id, first] of marks) file.visible(id, first, end)
    marks.length = 0
  }
  let nextYield = performance.now() + 30
  for (let frame = 0; frame < frames; frame++) {
    signal.throwIfAborted()
    // Match video sampling, including its exact end pose and cut boundary.
    const seconds = still?.seconds ?? Math.min(upper, offset + (frame === frames - 1 ? duration : frame / fps))
    const { model: next, camera: lens, index, scene, rigSample } = sample(seconds, width / height)
    const clip = timeline.clips[index]
    if (rigSample) {
      const {id,name,unit,native} = rigSample
      if(previousRig!==clip) rigs.push({id,name,unit,first:frame,samples:[]})
      rigs.at(-1).samples.push(native)
    }
    previousRig=rigSample?clip:null
    if (next !== model) {
      machine?.finish(frame - 1)
      model = next
      machine = mechanism(file, model, timeline, clip.machine)
    }
    machine.capture(frame, clip.layerStart)
    // GLB cameras have a fixed projection even when the lens is animated.
    if (cut !== scene || perspective !== lens.isPerspectiveCamera) {
      perspective = lens.isPerspectiveCamera
      camera?.finish()
      camera = file.camera('Shot ' + (index + 1) + ' · ' + (frame + 1), lens, frame)
      cut = scene
    }
    camera.pose(lens, frame)
    if (sheet !== inkSheet(timeline, index)) {
      finishSheet(frame - 1)
      sheet = inkSheet(timeline, index)
      ink = null
      previous = null
      if (!clip.shot?.rig && (clip.machine === 'plotter' || clip.machine === 'sewing')) {
        const name = clip.machine === 'plotter' ? 'Draft ink' : 'Thread'
        ink = file.node(name)
        material = file.material({ name, roughness: 0.79, side: 2 })
      }
    }
    if (ink != null) {
      for (const data of inkMeshes(timeline, index, previous, seconds)) {
        const mesh = file.mesh('Stroke', material, data)
        const id = file.node('Stroke ' + (frame + 1), ink, { mesh })
        marks.push([id, frame])
      }
      previous = seconds
    }
    if (performance.now() >= nextYield) {
      progress((frame + 1) / (frames + 1))
      await new Promise(resolve => setTimeout(resolve, 0))
      nextYield = performance.now() + 30
    }
  }
  machine.finish(frames - 1)
  finishSheet(frames - 1)
  camera.finish(frames - 1)
  const blob = await file.finish()
  signal.throwIfAborted()
  return blob
}
