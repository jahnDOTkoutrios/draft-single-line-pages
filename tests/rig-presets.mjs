import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { renderGLB } from '../animation/blender.js'
import { catalogue, preload, presetShot, ready, rigPlayer, warm } from '../animation/rig-presets.js'
import { compile, currentClip, position } from '../animation/sequence.js'
import { specimen } from '../animation/specimen.js'

const root = new URL('../animation/', import.meta.url)
const project = name => JSON.parse(readFileSync(new URL(name + '.json', root)))
const fps = 24
const aspect = 16 / 9
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`)

function unpack(file) {
  return file.readUInt16LE() === 0x8b1f ? gunzipSync(file) : file
}

// Inspect the baked source frame map independently of the preview sampler.
function header(id) {
  const bytes = unpack(readFileSync(new URL(`rigs/${id}.rig`, root)))
  return JSON.parse(bytes.subarray(4, 4 + bytes.readUInt32LE()))
}

function localFiles(t) {
  return t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.protocol, 'file:')
    return new Response(readFileSync(url))
  })
}

test('ordinary projects and cancelled exports never request a rig', async t => {
  const fetch = localFiles(t)
  const letters = project('letters')
  assert.equal(letters.formatVersion, 4)
  assert.equal(letters.shots.find(s => s.text === 'slow').alternate, 'ss13')
  await warm([...specimen().shots, ...letters.shots])
  await assert.rejects(warm(project('motion').shots, AbortSignal.abort()), { name: 'AbortError' })
  await assert.rejects(preload('../missing'))
  assert.equal(fetch.mock.callCount(), 0)
})

test('all 30 In Motion takes match the local library and cut exactly on the 848-frame clock', () => {
  const motion = project('motion')
  assert.equal(motion.formatVersion, 5)
  assert.equal(new Set(catalogue.map(rig => rig.id)).size, 30)
  assert.deepEqual(motion.shots, catalogue.map(item => presetShot(item.id)))
  const timeline = compile(motion)
  let frame = 0
  for (const [i, item] of catalogue.entries()) {
    const source = header(item.id)
    assert.equal(source.id, item.id)
    assert.equal(source.name, item.name)
    assert.equal(source.frames.length, item.count)
    assert.equal(source.cameras.length, item.count)
    const clip = timeline.clips[i]
    assert.equal(clip.start, frame / fps)
    assert.equal(currentClip(timeline, frame / fps), i)
    frame += item.count
    assert.equal(currentClip(timeline, (frame - 1) / fps), i)
    assert.equal(clip.end, frame / fps)
  }
  assert.equal(frame, 848)
  assert.equal(timeline.duration, frame / fps)
})

test('a rig isolates adjacent drawing layers, even on the same plotter', () => {
  const rig = { ...presetShot('03'), fresh: false }
  const page = { ...rig, rig: undefined, text: '' }
  const { clips } = compile({ bed: 'A4', shots: [page, rig, page, page] })
  assert.deepEqual(clips.map(c => c.layerStart), [0, 1, 2, 2])
})

test('failed loads can retry and duplicate loads share the same request', async t => {
  const fetch = localFiles(t)
  const shot = presetShot('28')
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 404 }))
  await assert.rejects(preload(shot.rig))
  assert.equal(ready(shot.rig), false)
  // A static host may have already expanded the gzip payload.
  fetch.mock.mockImplementationOnce(async url => new Response(unpack(readFileSync(url))))
  await Promise.all([preload(shot.rig), warm([shot, shot])])
  await preload(shot.rig)
  assert.equal(fetch.mock.callCount(), 2)
  assert.ok(ready(shot.rig))
})

test('camera offsets orbit the focus point without changing the baked pose', async t => {
  localFiles(t)
  const shot = presetShot('04')
  await preload(shot.rig)
  const source = header(shot.rig)
  const { sample } = rigPlayer()
  const point = { time: 1 / fps }
  const original = sample(shot, point, aspect)
  const native = original.rigSample.native
  const src = source.cameras[1]
  assert.equal(native.source, source.frames[1])
  native.matrix.forEach((v, i) => close(v, src.matrix[i]))
  const edited = sample({ ...shot, yaw: 20, tilt: 55, zoom: 150 }, point, aspect)
  const pose = edited.rigSample.native
  assert.notDeepEqual(pose.matrix, native.matrix)
  close(Math.tan(pose.fov / 2), Math.tan(src.fov / 2) / 1.5)
  close(edited.camera.projectionMatrix.elements[9], 2 * aspect * src.shiftY * 1.5)
  // The orbit keeps the same world-space focus point on the machine.
  for (let i = 0; i < 3; i++)
    close(pose.matrix[12+i] - src.focus * pose.matrix[8+i], native.matrix[12+i] - src.focus * native.matrix[8+i])
  assert.deepEqual(sample(shot, point, aspect).rigSample.native, native)
})

test('GLB keeps repeated rig takes separate, with retimed native samples and camera edits', async t => {
  localFiles(t)
  const first = { ...presetShot('03'), speed: 3 }
  const second = { ...first, zoom: 125, delay: 1 / fps, hold: 1 / fps }
  const timeline = compile({ bed: 'A4', shots: [first, second] })
  await warm([first, second])
  const { sample } = rigPlayer()
  const blob = await renderGLB({
    timeline, fps, width: 3840, height: 2160, offset: 0, upper: timeline.duration,
    duration: timeline.duration, signal: new AbortController().signal, progress() {},
    sample(seconds, ratio) {
      const index = currentClip(timeline, seconds)
      const clip = timeline.clips[index]
      return { ...sample(clip.shot, position(clip, seconds), ratio), index, scene: index }
    },
  })
  const glb = Buffer.from(await blob.arrayBuffer())
  const doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)))
  const { frames, rigs, cameras } = doc.asset.extras.draft
  assert.equal(frames, 12)
  assert.deepEqual(cameras.map(c => c.first), [0, 5])
  assert.deepEqual(rigs.map(r => [r.id, r.first]), [['03', 0], ['03', 5]])
  const source = header('03')
  for (const [i, indices] of [[0, 3, 6, 9, 12], [0, 0, 3, 6, 9, 12, 14]].entries()) {
    assert.equal(rigs[i].unit, source.unit)
    assert.deepEqual(rigs[i].samples.map(s => s.source), indices.map(j => source.frames[j]))
    rigs[i].samples.forEach((s, j) => {
      const src = source.cameras[indices[j]]
      s.matrix.forEach((v, k) => close(v, src.matrix[k]))
      close(s.fov, cameras[i].values[j])
      close(Math.tan(s.fov / 2), Math.tan(src.fov / 2) / (i ? 1.25 : 1))
    })
  }
  assert.ok(!doc.nodes.some(node => node.name === 'Draft ink'))
})
