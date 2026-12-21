import { test } from 'node:test'
import assert from 'node:assert/strict'
import { roundShape } from '../animation/gel-round.js'
import { roundEnvelope, traceBead } from '../animation/trace-gel.js'

// The two strokes of Draft's A, sampled at the ends of its straight lines.
const letter = roundShape('A', path => (path.includes('H481')
  ? [[153,464],[481,464]]
  : [[82,663],[304,37],[330,37],[552,663]]).map(([x,y]) => ({x,y})), 75.6)

// Count surfaces along a ray through the bath. Overlapping capped tubes
// give four crossings where a single deposit should have only two.
function crossings({ pos, indices }, x, z) {
  let total = 0
  for (let k = 0; k < indices.length; k += 3) {
    const a = 3*indices[k], b = 3*indices[k+1], c = 3*indices[k+2]
    const dx = x-pos[a], dz = z-pos[a+2]
    const u = pos[b]-pos[a], v = pos[b+2]-pos[a+2], s = pos[c]-pos[a], t = pos[c+2]-pos[a+2]
    const det = u*t-v*s
    if (!det) continue
    const l = (dx*t-dz*s)/det, r = (dz*u-dx*v)/det
    if (l > 0 && r > 0 && r + l < 1) total++
  }
  return total
}

test('round silicone has one entrance and one exit across both A joins', () => {
  const shape = roundEnvelope(letter)
  for (const x of [154.3, 312.4, 480.3]) assert.equal(crossings(shape,x,462.5), 2)
  assert.equal(crossings(shape,315.7,311.2), 0)
})

test('a narrow gap under an accent keeps the silicone normals facing outward', () => {
  const accent = roundShape('Â', path => (path.includes('H481')
    ? [[153,464],[481,464]]
    : path.includes('H330') ? [[82,663],[304,37],[330,37],[552,663]]
      : [[195,-95],[316,-217],[437,-95]]).map(([x,y]) => ({x,y})), 78.4)
  const { pos, normal, indices } = roundEnvelope(accent)
  for (let k = 0; k < indices.length; k += 3) {
    const a = 3*indices[k], b = 3*indices[k+1], c = 3*indices[k+2]
    const x = pos[b]-pos[a], y = pos[b+1]-pos[a+1], z = pos[b+2]-pos[a+2]
    const X = pos[c]-pos[a], Y = pos[c+1]-pos[a+1], Z = pos[c+2]-pos[a+2]
    for (const i of [a,b,c]) {
      assert.ok((y*Z-z*Y)*normal[i] + (z*X-x*Z)*normal[i+1] + (x*Y-y*X)*normal[i+2] > 0)
    }
  }
})

test('no geometry is allocated before the first drop or for spaces', () => {
  assert.equal(traceBead(letter, 0, new Map(), []), null)
  assert.equal(roundEnvelope({ strips: [] }), null)
})

test('a paused round print has a sealed tip and no future crossbar', () => {
  const count = letter.strips[1][0].end
  const mesh = roundEnvelope(letter, count)
  assert.equal(crossings(mesh, 154.3, 462.5), 2)
  assert.equal(crossings(mesh, 312.4, 462.5), 0)
  assert.ok(mesh.normal.every(Number.isFinite))
  const edges = new Set()
  for (let i = 0; i < mesh.indices.length; i++) {
    const a = mesh.indices[i], b = mesh.indices[i % 3 === 2 ? i - 2 : i + 1]
    const edge = a * mesh.pos.length + b
    assert.notEqual(a, b)
    assert.ok(!edges.has(edge))
    if (!edges.delete(b * mesh.pos.length + a)) edges.add(edge)
  }
  assert.equal(edges.size, 0)
})

test('only completed beads are shared between shots, independent of the live stroke buffer', () => {
  const finished = new Map(), cropped = []
  const original = letter.indices.slice()
  const complete = traceBead(letter, Infinity, finished, cropped)
  const prefix = traceBead(letter, letter.strips[0][1].end, finished, cropped)
  assert.notEqual(prefix, complete)
  assert.equal(cropped.length, 1)
  assert.equal(cropped[0], prefix)
  assert.equal(traceBead(letter, letter.indices.length, finished, cropped), complete)
  assert.deepEqual(letter.indices, original)
  prefix.dispose()
  complete.dispose()
})
