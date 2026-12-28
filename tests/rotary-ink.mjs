import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readVariableSVG } from '../assets/variable-svg.js'
import { work } from '../assets/work.js'
import { renderStillGLB } from '../animation/blender.js'
import { inkMeshes } from '../animation/ink-mesh.js'
import { paperRenderer, pens, position } from '../animation/sequence.js'
import { Group, OrthographicCamera } from '../animation/vendor.js'

// Two parallel passes, with separate accents on Ä. The fixture uses the
// actual Offgrid pairing, time sampling and on-the-fly pen change code.
const pair = 'M0 740L1000 740M0 660L1000 660'
function plot(ch = 'A', path = pair, options = {}) {
  const job = work('plotter', '#0000ff', '#ff0000')
  job.change(options)
  job.start({ offgrid: { [ch]: path }, scale: .001, solidGlyphs: () => [{ key: 'svg:' + ch, x: 0, z: 0 }] })
  const {points} = job.timeline.clips[0]
  const first = points.findIndex(p => p.ink)
  const start = points[first - 1].time
  const end = points[points.findIndex((p, i) => i > first && !p.ink) - 1].time
  return { job, at: fraction => start + fraction * (end - start) }
}

function byInk({positions, colors}) {
  const out = { red: [], green: [], blue: [] }
  for (let i = 0; i < positions.length; i += 3) {
    const [r, g, b] = colors.subarray(i, i + 3)
    const ink = r > g && r > b ? 'red' : g > b ? 'green' : 'blue'
    out[ink].push({ x: positions[i], z: positions[i + 2] })
  }
  return out
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b)
const width = points => Math.max(...points.map(p => p.z)) - Math.min(...points.map(p => p.z))

test('scrubbed GLB contains both real tip paths in metres even after the paper preview has cached ink', async () => {
  const { job, at } = plot('A', pair, { tool2: 'Marker' })
  const ctx = new Proxy({}, { get: () => () => {} })
  paperRenderer({ getContext: () => ctx }, 800)(job.timeline, 0, { time: at(.75) })
  const lens = new OrthographicCamera(-1, 1, 1, -1, .01, 30)
  const shot = { timeline: job.timeline, index: 0, seconds: at(.5), machine: 'plotter', tool: job.tool }
  const file = await renderStillGLB({ width: 800, height: 800, lens, shot }, new Group(), new AbortController().signal)
  const buffer = await file.arrayBuffer()
  const size = new DataView(buffer).getUint32(12, true)
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, size)))
  const { attributes } = doc.meshes.find(m => m.name === 'Stroke').primitives[0]
  function read(i) {
    const view = doc.bufferViews[doc.accessors[i].bufferView]
    return new Float32Array(buffer, 28 + size + view.byteOffset, view.byteLength / 4)
  }
  const { red, blue } = byInk({ positions: read(attributes.POSITION), colors: read(attributes.COLOR_0) })
  for (const [points, z, tool] of [[blue, -.004, 'Fineliner'], [red, .004, 'Marker']]) {
    near(Math.max(...points.map(p => p.x)), .05)
    near(width(points), pens[tool].width / 10)
    near(Math.min(...points.map(p => p.z)) + width(points) / 2, z)
  }
})

test('one socket can change colour and width without interrupting the other ribbon on a frame split', () => {
  const { job, at } = plot()
  job.advance(at(.5))
  job.change({ tool2: 'Marker', color2: '#00ff00' })
  const sample = (from, to) => byInk(inkMeshes(job.timeline, 0, at(from), at(to))[0])
  const first = sample(.1, .4), last = sample(.6, .9)
  near(width(first.red), pens.Fineliner.width)
  near(width(last.green), pens.Marker.width)
  assert.equal(first.green.length + last.red.length, 0)
  for (const frame of [first, last]) near(width(frame.blue), pens.Fineliner.width)
})

test('both ribbons end under their own tip as the real Offgrid O turns', () => {
  const source = readFileSync(new URL('../assets/fonts/Offgrid-Variable.svg', import.meta.url), 'utf8')
  const svg = readVariableSVG(source).instance({ wdth: 100 })
  const path = svg.match(/unicode="&#x4F;" [^>]*?d="([^"]+)"/)[1]
  const { job, at } = plot('O', path)
  let previous = null
  for (const t of [.13, .37, .64, .91].map(at)) {
    const { x, z, nib } = position(job.timeline.clips[0], t)
    const { blue, red } = byInk(inkMeshes(job.timeline, 0, previous, t)[0])
    for (const [points, side] of [[blue, -1], [red, 1]]) {
      assert.ok(points.some(p => Math.hypot(p.x - x - side * nib.x, p.z - z - side * nib.z) < .0001))
    }
    previous = t
  }
})

test('solo accents lift the second tip and rotating the holder leaves the chisel angle fixed', () => {
  const { job } = plot('Ä', pair + 'M200 900L300 900M700 900L800 900', { tool2: 'Broad nib' })
  const { red, blue } = byInk(inkMeshes(job.timeline, 0, null, job.timeline.clips[0].base)[0])
  assert.ok(blue.some(p => p.z < -.19))
  assert.ok(red.every(p => p.z > 0))
  const projected = pens['Broad nib'].width * 1.27 * Math.SQRT1_2
  near(width(red), projected)
  const parallel = plot('A', 'M0 700L1000 700M80 700L1080 700', { tool2: 'Broad nib' }).job
  const ink = byInk(inkMeshes(parallel.timeline, 0, null, parallel.timeline.clips[0].base)[0])
  near(width(ink.red), projected)
})
