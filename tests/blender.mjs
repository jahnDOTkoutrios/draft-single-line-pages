import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderGLB, renderStillGLB } from '../animation/blender.js'
import { p3Ink } from '../animation/ink-color.js'
import { Group, Mesh, MeshStandardMaterial, BufferGeometry, Float32BufferAttribute,
  OrthographicCamera, PerspectiveCamera } from '../animation/vendor.js'

async function inspect(blob) {
  assert.equal(blob.type, 'model/gltf-binary')
  const buffer = await blob.arrayBuffer()
  const [magic, version, length, size, kind] = new Uint32Array(buffer, 0, 5)
  assert.deepEqual([magic, version, length, kind], [0x46546c67, 2, buffer.byteLength, 0x4e4f534a])
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, size)))
  assert.deepEqual([...new Uint32Array(buffer, 20 + size, 2)], [length - size - 28, 0x004e4942])
  const start = 28 + size
  const get = i => {
    const {bufferView, componentType} = doc.accessors[i]
    const {byteOffset, byteLength} = doc.bufferViews[bufferView]
    const Type = {5121: Uint8Array, 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array}[componentType]
    assert.equal(byteOffset % 4, 0)
    return [...new Type(buffer, start + byteOffset, byteLength / Type.BYTES_PER_ELEMENT)]
  }
  return { doc, get }
}

function scene() {
  const model = new Group()
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute([0,0,0, 10,0,0, 0,10,0, 10,10,0], 3))
  g.setIndex([0,1,2, 1,3,2, 100,101,102]) // unused stock outside the draw range
  g.setDrawRange(0, 3)
  const part = new Mesh(g, new MeshStandardMaterial())
  model.add(part)
  const camera = new OrthographicCamera(-1, 1, 2, -2, 0.01, 30)
  const settings = {
    width: 540, height: 960, fps: 24, duration: 0.16, offset: 2, upper: 2.159999,
    timeline: { clips: [{ machine: 'gel', layerStart: 0 }] },
    signal: new AbortController().signal, progress() {},
  }
  return {model, part, camera, settings}
}

test('still GLB freezes the zoomed preview camera in metres without an animation track', async () => {
  const {model, camera, settings} = scene()
  camera.zoom = 2
  camera.position.set(10, 20, 30)
  const shot = { timeline: settings.timeline, index: 0, seconds: 2.1, machine: 'gel', tool: 'Nozzle' }
  const {doc} = await inspect(await renderStillGLB({ width: 540, height: 1080, shot, lens: camera }, model, settings.signal))
  const draft = doc.asset.extras.draft
  assert.equal(doc.animations, undefined)
  assert.equal(draft.frames, 1)
  assert.deepEqual(draft.still, { seconds: 2.1, machine: 'gel', tool: 'Nozzle' })
  assert.equal(doc.cameras.length, 1)
  const {xmag, ymag} = doc.cameras[0].orthographic
  assert.deepEqual([xmag, ymag], [.05, .1])
  assert.deepEqual(draft.cameras[0].values, [.2])
  assert.deepEqual(doc.nodes.find(n => n.camera === 0).translation, [1,2,3])
})

test('still GLB keeps earlier ink and ends a P3 broad-nib stroke at the scrubbed tip', async () => {
  const {model, camera, settings} = scene()
  const machine = 'plotter', tool = 'Broad nib'
  const pass = (write, z, color) => ({
    machine, layerStart: 0, write, base: 2, scale: .001,
    shot: { tool, color, speed: 2 },
    points: [{ x: -1, z, time: 0, ink: false }, { x: 1, z, time: 2, ink: true }],
  })
  const clips = [pass(0, -.5, '#ff0000'), pass(2, 0, p3Ink(0, .85, .5))]
  const shot = { timeline: { clips }, index: 1, seconds: 2.625, machine, tool }
  const {doc, get} = await inspect(await renderStillGLB({ ...settings, shot, lens: camera }, model, settings.signal))
  assert.equal(doc.animations, undefined)
  const {attributes} = doc.meshes.find(m => m.name === 'Stroke').primitives[0]
  const positions = get(attributes.POSITION), colors = get(attributes.COLOR_0)
  assert.equal(colors.length, positions.length)
  assert.ok(colors.every(Number.isFinite))
  const earlier = [], xs = [], zs = []
  for (let i = 0; i < positions.length; i += 3) {
    if (positions[i + 2] < -.04) {
      earlier.push(positions[i])
      continue
    }
    xs.push(positions[i])
    zs.push(positions[i + 2])
    assert.ok(colors[i + 1] > colors[i + 2] && colors[i + 2] > colors[i])
  }
  assert.ok(Math.max(...earlier) >= .1, 'earlier pass reaches its endpoint')
  // At 2x speed the second pass has covered 1.25 of 2 decimetres.
  // The blade is centred on the tip and its two corners extend beyond it.
  const end = xs.slice(-4)
  assert.ok(Math.abs((Math.min(...end) + Math.max(...end)) / 2 - .025) < 1e-7)
  const widthMM = (Math.max(...zs) - Math.min(...zs)) * 1000
  assert.ok(Math.abs(widthMM - 3.1 * 1.27 * Math.SQRT1_2) < .01, 'projected width of a 3.1 mm flat chisel')
  assert.ok(Math.abs(end[0] - end[1] + zs.at(-4) - zs.at(-3)) < 1e-7, 'the blade cuts across the paper at 45°')
})

test('GLB follows video timestamps, shot end, projection changes and camera moves in metres', async () => {
  const {model, camera, settings} = scene()
  const attached = new PerspectiveCamera(60, 9/16, 0.005, 60)
  const times = []
  const {doc, get} = await inspect(await renderGLB({ ...settings, sample(seconds, aspect) {
    assert.equal(aspect, 9/16)
    const frame = times.push(seconds) - 1
    camera.top = 2 + frame
    camera.position.x = frame * 10
    return {model, camera: frame < 2 ? camera : attached, index: 0, scene: 0}
  }}))
  assert.deepEqual(times, [2, 2 + 1/24, 2 + 2/24, settings.upper])
  const animation = doc.animations[0], cuts = doc.asset.extras.draft.cameras
  assert.deepEqual(cuts.map(c => [c.first,c.projection]), [[0,'orthographic'],[2,'perspective']])
  assert.deepEqual(cuts[0].values, [.4,.1*6])
  assert.ok(Math.abs(cuts[1].values[1] - Math.PI/3) < 1e-8)
  const move = animation.channels.find(c => c.target.path === 'translation')
  assert.deepEqual(get(animation.samplers[move.sampler].output), [0,0,0, 1,0,0])
})

test('growing prints export just new triangles and hide each block after a material or tool change', async () => {
  const {model, part, camera, settings} = scene()
  let frame = 0
  const {doc, get} = await inspect(await renderGLB({ ...settings, sample() {
    if (frame === 1) part.geometry.setDrawRange(0, 6)
    if (frame === 2) part.material.color.setHex(0xff0000)
    if (frame === 3) part.visible = false
    frame++
    return {model, camera, index: 0, scene: 0}
  }}))
  const nodes = doc.nodes.filter(n => n.mesh !== undefined)
  assert.deepEqual(nodes.map(n => n.extras.draftVisible), [[0,1],[1,1],[2,2]])
  const primitives = doc.meshes.map(m => m.primitives[0])
  assert.deepEqual(primitives.map(p => get(p.indices).length), [3,3,6])
  assert.deepEqual(get(primitives[0].attributes.POSITION), [0,0,0,1,0,0,0,1,0])
  assert.equal(doc.materials.length, 2)
  const {channels,samplers} = doc.animations[0]
  for (const {target, sampler} of channels) {
    if (target.path === 'scale') assert.equal(samplers[sampler].interpolation, 'STEP')
  }
  const hold = channels.find(c => c.target.path === 'translation')
  assert.deepEqual(get(samplers[hold.sampler].input), [0, 3/24])
})

test('deforming parts are captured at each change, shared parts reuse the mesh', async () => {
  const {model, part, camera, settings} = scene()
  model.add(part.clone())
  let frame = 0
  const {doc, get} = await inspect(await renderGLB({ ...settings, sample() {
    part.geometry.setDrawRange(0, 9)
    part.geometry.setIndex([0,1,2, 1,3,2])
    if (frame++ === 2) {
      part.geometry.attributes.position.setX(0, 10)
      part.geometry.attributes.position.needsUpdate = true
    }
    return {model, camera, index: 0, scene: 0}
  }}))
  assert.equal(doc.meshes.length, 2)
  assert.deepEqual(doc.meshes.map(m => get(m.primitives[0].attributes.POSITION)[0]), [0,1])
})

test('cancelled scene export stops before sampling the timeline', async () => {
  const {settings} = scene()
  await assert.rejects(renderGLB({ ...settings, signal: AbortSignal.abort(), sample: assert.fail }), {name:'AbortError'})
})

test('CNC batches keep unchanged triangles across draw range and geometry changes', async () => {
  const {model, part, camera, settings} = scene()
  settings.timeline.clips[0].machine = 'drill'
  part.name = 'MachinedPlate'
  let frame = 0
  const {doc, get} = await inspect(await renderGLB({ ...settings, sample() {
    if (frame === 1) part.geometry.setDrawRange(0, 6)
    if (frame === 2) {
      part.geometry.attributes.position.setY(3, 5)
      part.geometry.attributes.position.needsUpdate = true
    }
    if (frame === 3) part.visible = false
    frame++
    return {model, camera, index: 0, scene: 0}
  }}))
  const patches = doc.nodes.filter(n => n.mesh !== undefined)
  assert.deepEqual(patches.map(n => n.extras.draftVisible).sort(), [[0,2],[1,1],[2,2]])
  const last = patches.find(n => n.extras.draftVisible[0] === 2)
  assert.deepEqual(get(doc.meshes[last.mesh].primitives[0].attributes.POSITION), [1,0,0, 1,.5,0, 0,1,0])
})

test('mirror colours use normalized bytes and a fresh sheet retires the moving tile', async () => {
  const {model, part, camera, settings} = scene()
  settings.timeline.clips = [0,1].map(layerStart => ({machine:'mirror', layerStart}))
  part.name = 'Mirrors'
  part.material.vertexColors = true
  const color = new Float32BufferAttribute(new Float32Array(12), 3)
  part.geometry.setAttribute('color', color)
  part.geometry.setDrawRange(0, 6)
  let frame = 0
  const {doc, get} = await inspect(await renderGLB({ ...settings, sample() {
    color.setXYZ(0, frame === 1 ? .5 : 0, 1, 0)
    const index = frame++ < 2 ? 0 : 1
    return {model, camera, index, scene: index}
  }}))
  const tiles = doc.nodes.filter(n => n.mesh !== undefined)
  assert.deepEqual(tiles.map(n => n.extras.draftVisible), [[0,0],[1,1],[2,3]])
  const id = doc.meshes[tiles[1].mesh].primitives[0].attributes.COLOR_0
  assert.ok(doc.accessors[id].normalized)
  assert.deepEqual(get(id).slice(0,4), [128,255,0,255])
})

test('Blender receives pigment and physical finish in the same compact vertex order', async () => {
  const { model, part, camera, settings } = scene()
  part.material.name = 'Mixed silicone'
  part.material.vertexColors = true
  part.geometry.setIndex([2,0,1])
  part.geometry.setAttribute('color', new Float32BufferAttribute([
    0,0,1,1, .5,0,.5,1, 1,0,0,1, 0,0,0,1,
  ], 4))
  part.geometry.setAttribute('gelFinish', new Float32BufferAttribute([
    .5,0,.5, .625,0,.25, .75,0,.125, 0,0,0,
  ], 3))
  const { doc, get } = await inspect(await renderGLB({
    ...settings, sample: () => ({ model, camera, index: 0, scene: 0 }),
  }))
  const { attributes } = doc.meshes[0].primitives[0]
  assert.deepEqual(get(attributes.COLOR_0), [1,0,0, 0,0,1, .5,0,.5])
  assert.deepEqual(get(attributes._DRAFT_FINISH), [.75,0,.125, .5,0,.5, .625,0,.25])
})
