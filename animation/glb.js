// Self-contained binary glTF for Studio. Append only the changed geometry as
// the tool advances, without retaining cloned Three scenes for every frame.
const unit = 0.1 // Studio uses decimetres, glTF uses metres.
const zeros = [0, 0, 0]
const ones = [1, 1, 1]
const clamp = v => Math.max(0, Math.min(1, v))
const add = (array, entry) => array.push(entry) - 1
const align = length => (4 - (length % 4)) % 4
const bytes = (...words) => new Uint32Array(words)

function bounds(values, size) {
  const min = Array(size).fill(Infinity), max = Array(size).fill(-Infinity)
  for (let i = 0; i < values.length; i += size)
    for (let j = 0; j < size; j++) {
      const v = values[i + j]
      if (!Number.isFinite(v)) throw new Error('Invalid geometry or animation.')
      min[j] = Math.min(min[j], v)
      max[j] = Math.max(max[j], v)
    }
  return { min, max }
}

// Keep the end of a stationary interval before the next linear move.
function sample(track, frame, value) {
  const { values, frames } = track
  const offset = values.length - value.length
  if (offset >= 0) {
    if (value.every((n, i) => n === values[offset + i])) return
    if (value.length === 4 && value.reduce((s, n, i) => s + n * values[offset + i], 0) < 0)
      value = value.map(n => -n)
    if (frames.at(-1) < frame - 1) {
      frames.push(frame - 1)
      values.push(...values.slice(offset))
    }
  }
  frames.push(frame)
  values.push(...value)
}

export function glbFile(draft) {
  const doc = {
    asset: { version: '2.0', generator: 'Draft Single Line', extras: { draft } },
    scene: 0, scenes: [{ name: 'Draft', nodes: [] }],
    nodes: [], meshes: [], materials: [], cameras: [], bufferViews: [], accessors: [],
  }
  const motion = { name: 'Draft sequence', channels: [], samplers: [] }
  const times = new Map(), materials = new Map(), textures = new WeakMap()
  const pending = [], extensions = new Set(), data = []
  let length = 0
  function buffer(chunk, target) {
    const byteLength = chunk.byteLength ?? chunk.size
    const index = add(doc.bufferViews, { buffer: 0, byteOffset: length, byteLength, target })
    const pad = align(byteLength)
    data.push(chunk)
    if (pad) data.push(new Uint8Array(pad))
    length += byteLength + pad
    // Fail cleanly before large animated stock or long sequences exhaust a tab.
    if (length > 384 * 1024 * 1024) throw new Error('Scene too large. Export a single shot or use a lower frame rate.')
    return index
  }
  function accessor(array, size, target, limits = false) {
    return add(doc.accessors, {
      bufferView: buffer(array, target),
      componentType: array instanceof Uint8Array ? 5121 :
        array instanceof Uint16Array ? 5123 : array instanceof Uint32Array ? 5125 : 5126,
      normalized: array instanceof Uint8Array || undefined,
      count: array.length / size, type: ['', 'SCALAR', 'VEC2', 'VEC3', 'VEC4'][size],
      ...(limits ? bounds(array, size) : {}),
    })
  }
  function channel(node, path, frames, values, interpolation) {
    const key = frames.join(',')
    if (!times.has(key))
      times.set(key, accessor(Float32Array.from(frames, f => f / draft.fps), 1, undefined, true))
    const sampler = add(motion.samplers, {
      input: times.get(key),
      output: accessor(new Float32Array(values), path === 'rotation' ? 4 : 3),
      interpolation,
    })
    motion.channels.push({ sampler, target: { node, path } })
  }
  function node(name, parent, fields = {}) {
    const entry = { name, ...fields }
    const id = add(doc.nodes, entry)
    const children = parent == null ? doc.scenes[0].nodes : (doc.nodes[parent].children ??= [])
    children.push(id)
    return id
  }
  function moving(id) {
    const tracks = {}
    return {
      pose(obj, frame) {
        const { position: p, quaternion: q, scale: s } = obj
        for (const [path, value] of [
          ['translation', [p.x * unit, p.y * unit, p.z * unit]],
          ['rotation', [q.x, q.y, q.z, q.w]],
          ['scale', [s.x, s.y, s.z]],
        ]) sample(tracks[path] ??= { frames: [], values: [] }, frame, value)
      },
      finish(end) {
        for (const [path, {frames, values}] of Object.entries(tracks)) {
          // Give even a completely still last shot its full hold when the
          // GLB is opened directly in an editor that ignores Draft metadata.
          if (path === 'translation' && end > frames.at(-1)) {
            frames.push(end)
            values.push(...values.slice(-3))
          }
          doc.nodes[id][path] = values.slice(0, path === 'rotation' ? 4 : 3)
          if (frames.length > 1) channel(id, path, frames, values, 'LINEAR')
        }
      },
    }
  }
  // Core glTF supports animated scale but has no visibility track. Keep
  // this on a child, independent of the mechanism's own continuous scale.
  function visible(id, first, last) {
    if (!first && last === draft.frames - 1) return
    const entry = doc.nodes[id]
    entry.extras = { draftVisible: [first, last] }
    const frames = first ? [0, first] : [0]
    const values = first ? [...zeros, ...ones] : [...ones]
    if (last < draft.frames - 1) {
      frames.push(last + 1)
      values.push(...zeros)
    }
    entry.scale = first ? zeros : ones
    channel(id, 'scale', frames, values, 'STEP')
  }
  function camera(name, lens, first) {
    const aspect = draft.width / draft.height
    const type = lens.isPerspectiveCamera ? 'perspective' : 'orthographic'
    const props = { znear: lens.near * unit, zfar: lens.far * unit }
    if (lens.isPerspectiveCamera) Object.assign(props, { aspectRatio: aspect, yfov: lens.fov * Math.PI / 180 })
    else Object.assign(props, { xmag: lens.right * unit / lens.zoom, ymag: lens.top * unit / lens.zoom })
    const camera = add(doc.cameras, { name, type, [type]: props })
    const id = node(name, null, { camera, extras: { draftCamera: name } })
    const path = moving(id)
    // Lens animation and cuts are restored by the companion Blender script.
    const values = []
    draft.cameras.push({ name, first, projection: type, values })
    return {
      pose(view, frame) {
        // The moving lens may come close to the tip after a distant dolly.
        props.znear = Math.min(props.znear, view.near * unit)
        props.zfar = Math.max(props.zfar, view.far * unit)
        path.pose(view, frame)
        values.push(view.isPerspectiveCamera ? view.fov * Math.PI / 180 : 2 * view.top * unit / view.zoom)
      },
      finish: path.finish,
    }
  }
  function texture(map) {
    const prior = textures.get(map)
    if (prior?.version === map.version) return prior.id
    const image = map.image
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')
    if (map.flipY) ctx.setTransform(1, 0, 0, -1, 0, canvas.height)
    ctx.drawImage(image, 0, 0)
    const id = add(doc.textures ??= [], { source: (doc.images ??= []).length, sampler: 0 })
    doc.samplers ??= [{ wrapS: 33071, wrapT: 33071 }]
    const entry = { mimeType: 'image/png' }
    doc.images.push(entry)
    // Snapshot now, before the next frame changes a dial's canvas.
    pending.push(new Promise(resolve => canvas.toBlob(resolve)).then(blob => {
      canvas.width = canvas.height = 1
      return blob
    }))
    textures.set(map, { version: map.version, id })
    return id
  }
  function material(source, map = source.map) {
    const medium = source.userData?.opticalMedium
    const glass = !!medium
    const color = medium === 'gel' ? [0.83, 0.94, 1] : glass ? ones : source.color?.toArray() ?? ones
    const alpha = !glass && source.transparent ? clamp(source.opacity) : 1
    const pbr = {
      baseColorFactor: [...color.map(clamp), alpha],
      roughnessFactor: glass ? 0.045 : clamp(source.roughness ?? 1),
      metallicFactor: clamp(source.metalness ?? 0),
    }
    if (map) pbr.baseColorTexture = { index: texture(map) }
    const entry = {
      name: medium || source.name || 'Finish',
      pbrMetallicRoughness: pbr,
      doubleSided: source.side === 2,
    }
    if (alpha < 1 || source.userData?.panelInk) entry.alphaMode = 'BLEND'
    else if (source.alphaTest > 0) Object.assign(entry, { alphaMode: 'MASK', alphaCutoff: source.alphaTest })
    const emit = source.emissive?.toArray().map(v => clamp(v * source.emissiveIntensity))
    if (emit?.some(Boolean)) entry.emissiveFactor = emit
    if (source.isMeshBasicMaterial) entry.extensions = { KHR_materials_unlit: {} }
    if (glass || source.transmission) entry.extensions = {
      KHR_materials_transmission: { transmissionFactor: glass ? 1 : source.transmission },
      KHR_materials_ior: { ior: medium === 'gel' ? 1.345 : source.ior ?? 1.49 },
    }
    if (source.clearcoat) (entry.extensions ??= {}).KHR_materials_clearcoat = {
      clearcoatFactor: source.clearcoat, clearcoatRoughnessFactor: source.clearcoatRoughness,
    }
    for (const key of Object.keys(entry.extensions ?? {})) extensions.add(key)
    const key = JSON.stringify(entry)
    if (!materials.has(key)) materials.set(key, add(doc.materials, entry))
    return materials.get(key)
  }
  function mesh(name, material, { positions, indices, normals, colors, uv, gelFinish }) {
    const points = Float32Array.from(positions, v => v * unit)
    const attributes = { POSITION: accessor(points, 3, 34962, true) }
    if (normals) attributes.NORMAL = accessor(normals, 3, 34962)
    if (colors) attributes.COLOR_0 = accessor(colors, colors instanceof Uint8Array ? 4 : 3, 34962)
    if (gelFinish) attributes._DRAFT_FINISH = accessor(gelFinish, 3, 34962)
    if (uv) attributes.TEXCOORD_0 = accessor(uv, 2, 34962)
    const primitive = { attributes, material }
    if (indices) {
      const Type = points.length / 3 < 65535 ? Uint16Array : Uint32Array
      primitive.indices = accessor(new Type(indices), 1, 34963)
    }
    return add(doc.meshes, { name, primitives: [primitive] })
  }
  async function finish() {
    for (const [i, blob] of (await Promise.all(pending)).entries()) {
      if (!blob) throw new Error('Could not embed a surface texture.')
      doc.images[i].bufferView = buffer(blob)
    }
    if (motion.channels.length) doc.animations = [motion]
    if (extensions.size) doc.extensionsUsed = [...extensions]
    doc.buffers = [{ byteLength: length }]
    const json = new TextEncoder().encode(JSON.stringify(doc))
    const size = json.length + align(json.length)
    return new Blob([
      bytes(0x46546c67, 2, 28 + size + length, size, 0x4e4f534a),
      json, new Uint8Array(size - json.length).fill(32),
      bytes(length, 0x004e4942), ...data,
    ], { type: 'model/gltf-binary' })
  }
  return { node, moving, visible, camera, mesh, material, finish }
}
