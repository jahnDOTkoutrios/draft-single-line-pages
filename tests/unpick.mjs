import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../animation/vendor.js'
import { paperRenderer } from '../animation/sequence.js'
import { work } from '../assets/work.js'
import { unpick } from '../assets/clear-material.js'

const line = z => ({ scale: .001, paths: () => [[{ x: -.35, z }, { x: .35, z }]] })
const blue = '#005fff', red = '#fb362d'

function fabric(t, job, point) {
  // Record the punctures and original thread strokes without a GPU.
  const colors = new Set(), marks = []
  const ctx = new Proxy({
    drawImage() { marks.length = 0; colors.clear() },
    translate(x, z) { marks.push([x, z]) },
    stroke() { if (this.strokeStyle === blue || this.strokeStyle === red) colors.add(this.strokeStyle) },
  }, { get: (object, key) => object[key] ?? (() => {}) })
  const makeCanvas = () => ({ getContext: () => ctx })
  globalThis.document = { createElement: makeCanvas }
  t.after(() => { delete globalThis.document })
  const timeline = job.timeline, index = timeline.clips.length - 1
  const original = new T.CanvasTexture(makeCanvas())
  paperRenderer(original.image, 1400)(timeline, index, point)
  const sheet = new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({ map: original }))
  sheet.name = 'A4_2'
  const fresh = new T.CanvasTexture({ width: original.image.width, height: original.image.height })
  const feed = unpick(sheet, fresh, { shot: { timeline, index, layerStart: 0 }, point })
  t.after(() => feed.dispose())
  const spool = new T.Group()
  spool.rotation.y = -1.6
  function frame(time) {
    const loops = []
    const ramp = (a, b) => Math.max(0, Math.min(1, (time - a) / (b - a)))
    feed.draw({ t: time, parts: { spool }, ramp, attach: mesh => loops.push(mesh) })
    const map = sheet.material.map
    assert.notEqual(map, original)
    feed.restore()
    assert.equal(sheet.material.map, original)
    assert.equal(spool.rotation.y, -1.6)
    return { loops, version: map.image.version }
  }
  return { frame, marks, colors }
}

test('unpick preserves earlier passes while pulling out only the completed portion of the last one', t => {
  const job = work('sewing', blue)
  job.start(line(-.2))
  job.advance(0, true)
  job.change({ tool: 'Satin', color: red })
  job.start(line(.2))
  const point = job.advance(.88)
  const { frame, marks, colors } = fabric(t, job, point)
  const [first, last] = job.timeline.clips
  const hits = last.dabs.filter(d => d.time <= point.time)
  assert.ok(hits.length > 1 && hits.length < last.dabs.length)
  frame(0)
  assert.equal(marks.length, first.dabs.length + hits.length)
  assert.deepEqual([...colors], [blue, red])
  const { loops, version } = frame(.14)
  assert.equal(loops.length, 1)
  assert.equal(loops[0].material.color.getHexString(), red.slice(1))
  assert.ok(marks.length > first.dabs.length && marks.length < first.dabs.length + hits.length)
  assert.equal(frame(.14).version, version)
  frame(.5)
  assert.equal(marks.length, first.dabs.length)
  assert.deepEqual([...colors], [blue])
  assert.equal(frame(.7).loops[0].material.color.getHexString(), blue.slice(1))
  assert.equal(frame(1).loops.length, 0)
  assert.equal(marks.length, 0)
})

test('pulling a satin loop keeps the feet in actual needle holes and the arch above the fabric', t => {
  const job = work('sewing', red)
  job.tool = 'Satin'
  job.start(line(0))
  const { frame, marks } = fabric(t, job, job.advance(0, true))
  const { loops: [loop] } = frame(.14)
  const positions = loop.geometry.attributes.position
  const stitches = job.timeline.clips[0].dabs
  const foot = i => new T.Vector3().fromBufferAttribute(positions, i)
    .lerp(new T.Vector3().fromBufferAttribute(positions, i + 3), .5)
  const start = foot(0), end = foot(positions.count - 6)
  const last = stitches[marks.length - 1].b
  assert.ok(start.distanceTo(new T.Vector3(last.x, .326, last.z)) < 1e-6)
  assert.ok(stitches.some(({ b }) => end.distanceTo(new T.Vector3(b.x, .326, b.z)) < 1e-6))
  loop.geometry.computeBoundingBox()
  assert.ok(loop.geometry.boundingBox.max.y > .38)
  assert.ok(loop.geometry.boundingBox.min.y >= .326 - 1e-6)
})
