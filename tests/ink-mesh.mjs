import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inkMeshes, inkSheet } from '../animation/ink-mesh.js'
import { movement, pens } from '../animation/sequence.js'
import { doublePen, nibOffset } from '../animation/machines.js'

const line = [{ x: 0, z: 0 }, { x: 1, z: 0 }]
function pass(path = line, options = {}, write = 1, layerStart = 0) {
  const shot = { color: '#005fff', tool: 'Fineliner', speed: 2, ...options }
  const travel = movement(shot, { ...line[0], h: 0.04 }, {}, false, { paths: [path], missing: [], scale: 0.001 })
  return { ...travel, shot, write, layerStart, finish: write + travel.base / shot.speed }
}

function area({ indices, positions, colors }) {
  assert.ok(positions.length === colors.length && positions.every(Number.isFinite))
  assert.ok(colors.every(c => c >= 0 && c <= 1))
  let total = 0
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.subarray(i, i + 3).map(n => n * 3)
    const triangle = (positions[b + 2] - positions[a + 2]) * (positions[c] - positions[a])
      - (positions[b] - positions[a]) * (positions[c + 2] - positions[a + 2])
    assert.ok(triangle > 0, 'triangle should face up')
    total += triangle / 2
  }
  return total
}

test('a frame split on a corner leaves identical ink coverage with no seams or extra end caps', () => {
  const clip = pass([{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 1 }, { x: 2, z: 1 }])
  const timeline = { clips: [clip] }
  const corner = clip.write + clip.points.find(p => p.ink).time / clip.shot.speed
  const [whole] = inkMeshes(timeline, 0, null, clip.finish)
  let previous = null, sum = 0
  for (const t of [clip.write, corner - 0.01, corner, corner + 0.013, clip.finish, clip.finish + 1]) {
    for (const part of inkMeshes(timeline, 0, previous, t)) sum += area(part)
    previous = t
  }
  assert.ok(Math.abs(area(whole) - sum) < 1e-7)
  assert.deepEqual(inkMeshes(timeline, 0, null, clip.write), [])
  assert.deepEqual(inkMeshes(timeline, 0, clip.finish, clip.finish + 1), [])
})

test('one-shot export includes previous overprints only on the current sheet', () => {
  const first = pass(), second = pass(line, { tool: 'Jumbo' }, 2), fresh = pass(line, {}, 3, 2)
  const timeline = { clips: [first, second, fresh] }
  assert.equal(inkSheet(timeline, 1), 0)
  assert.equal(inkSheet(timeline, 2), 2)
  const [early] = inkMeshes(timeline, 0, null, first.finish)
  const [late] = inkMeshes(timeline, 1, first.finish, second.finish)
  assert.deepEqual(inkMeshes(timeline, 1, null, second.write), [early])
  assert.deepEqual(inkMeshes(timeline, 2, null, fresh.write), [])
  assert.ok(late.positions[1] > early.positions[1])
  assert.ok(area(late) > area(early) * 5)
  const [whole] = inkMeshes(timeline, 1, null, second.finish)
  assert.ok(Math.abs(area(whole) - area(early) - area(late)) < 1e-7)
})

test('double fineliner puts each ink under the corresponding tip', () => {
  const clip = pass(line, { tool: doublePen, color2: '#ff0000' })
  const [mesh] = inkMeshes({ clips: [clip] }, 0, null, clip.finish)
  const { positions, colors } = mesh
  for (const side of [-1, 1]) {
    const i = positions.findIndex((x, j) => j % 3 === 0 && Math.abs(x - side * nibOffset.x) < 1e-7
      && Math.abs(positions[j + 2] - side * nibOffset.z) < 1e-7)
    assert.ok(i >= 0)
    assert.ok((colors[i] - colors[i + 2]) * side > 0.6)
  }
  assert.ok(Math.abs(area(mesh) - 2 * pens.Fineliner.width) < 0.0005)
})

test('a tool change midway through a path changes the width and pigment of only new geometry', () => {
  const clip = pass([line[0], { x: 0.5, z: 0 }, line[1]],
    { changes: [{ at: 0.5, color: '#f93732', tool: 'Marker' }] })
  const timeline = { clips: [clip] }
  const split = clip.write + clip.points.find(p => p.ink).time / clip.shot.speed
  const [blue] = inkMeshes(timeline, 0, null, split - 0.005)
  const [red] = inkMeshes(timeline, 0, split + 0.005, clip.finish)
  assert.ok(blue.colors[2] > blue.colors[0])
  assert.ok(red.colors[2] < red.colors[0])
  assert.ok(area(red) > area(blue) * 2)
})

test('broad nib varies by direction and the inside of a tight curve stays upright', () => {
  function draw(path, tool) {
    const clip = pass(path, { tool })
    return area(inkMeshes({ clips: [clip] }, 0, null, clip.finish)[0])
  }
  const up = draw([line[0], { x: 1, z: -1 }], 'Broad nib')
  const down = draw([line[0], { x: 1, z: 1 }], 'Broad nib')
  assert.ok(down > up * 3)
  const arc = Array.from({ length: 32 }, (_, i) => ({ x: 0.04 * Math.cos(i / 10), z: 0.04 * Math.sin(i / 10) }))
  assert.ok(draw(arc, 'Jumbo') > 0)
})

test('a chisel sweeps a rectangle with no extra ink at a frame boundary or pen lift', () => {
  const clip = pass(line, { tool: 'Broad nib' })
  const timeline = { clips: [clip] }
  const i = clip.points.findIndex(p => p.ink)
  const start = clip.write + clip.points[i - 1].time / clip.shot.speed
  const end = clip.write + clip.points[i].time / clip.shot.speed
  const width = pens['Broad nib'].width, depth = width * .27
  const [whole] = inkMeshes(timeline, 0, null, clip.finish)
  const expected = width * depth + Math.SQRT1_2 * (width + depth)
  assert.ok(Math.abs(area(whole) - expected) < 1e-7)
  let total = 0, previous = null
  for (const t of [start, (start + end) / 2, end, clip.finish]) {
    for (const part of inkMeshes(timeline, 0, previous, t)) total += area(part)
    previous = t
  }
  assert.ok(Math.abs(total - expected) < 1e-7)
})

test('thread appears at needle contacts and rises above the fabric', () => {
  for (const tool of ['Running', 'Fine', 'Zigzag', 'Chain', 'Satin']) {
    const clip = pass(line, { machine: 'sewing', tool })
    const timeline = { clips: [clip] }
    const contact = clip.write + clip.rows[0][1].hit.time / clip.shot.speed
    assert.deepEqual(inkMeshes(timeline, 0, null, contact - 0.001), [])
    const [mesh] = inkMeshes(timeline, 0, null, contact + 0.001)
    assert.ok(area(mesh) > 0)
    assert.ok(mesh.normals.length === mesh.positions.length && mesh.normals.every(Number.isFinite))
    assert.ok(mesh.positions.some((p, i) => i % 3 === 1 && p > 0.327))
    assert.deepEqual(inkMeshes(timeline, 0, contact + 0.001, contact + 0.002), [])
  }
})

test('Jumbo 2 keeps the nib width all along the diagonal up to the sampled corner', () => {
  const path = [{x: .16727, z: .10904}, {x: -.32748, z: .76871},
    {x: -.33247, z: .776}, {x: .34830, z: .776}]
  const clip = pass(path, {tool: 'Jumbo'})
  const timeline = {clips: [clip]}
  const angle = Math.atan2(path[2].z - path[0].z, path[2].x - path[0].x)
  const first = clip.points.findIndex(p => p.ink)
  const a = clip.points[first-1].time, b = clip.points[first].time
  for (const fraction of [.25, .6, .9]) {
    const t = clip.write + (a + (b - a) * fraction) / clip.shot.speed
    const [{positions: p}] = inkMeshes(timeline, 0, null, t)
    const end = p.length - 3
    const width = (p[end+2] - p[end-10]) * Math.cos(angle) - (p[end] - p[end-12]) * Math.sin(angle)
    assert.ok(Math.abs(width - pens.Jumbo.width) < .001, 'width ' + width)
  }
})

test('ink crossing its own start sits above it with no coplanar caps', () => {
  const clip = pass([...line, {x: .5, z: 1}, line[0]])
  const [{positions}] = inkMeshes({clips:[clip]}, 0, null, clip.finish)
  const heights = []
  for (let i = 0; i < positions.length; i += 3) {
    if (!positions[i] && !positions[i + 2]) heights.push(positions[i + 1])
  }
  assert.ok(Math.max(...heights) - Math.min(...heights) > .00001)
})

test('Shot 13 keeps both sides of the nib through short bevels on 7, 4 and 1', () => {
  // Actual sampled corners in multiples of the Jumbo radius. The ends
  // are long straight legs. All intermediate steps are smaller than a nib.
  const paths = [
    [[0,0], [5.1,0], [5.09,.04], [1.34,7.89]],
    [[0,0], [-4.27,4.71], [-4.3,4.76], [-4.3,5.07], [-4.26,5.09], [1.65,5.09]],
    [[0,0], [2.03,-1.37], [2.09,-1.4], [2.4,-1.4], [2.42,-1.36], [2.42,6.49]],
  ]
  for (const tool of ['Jumbo', 'Marker', 'Fineliner']) {
    const radius = pens[tool].width / 2
    for (const coords of paths) for (const sign of [-1, 1]) {
      const path = coords.map(([x,z]) => ({x: x * radius, z: sign * z * radius}))
      const clip = pass(path, { tool })
      const timeline = { clips: [clip] }
      const [whole] = inkMeshes(timeline, 0, null, clip.finish)
      const steps = clip.points.filter(p => p.ink)
      let previous = null, sum = 0
      for (const step of steps) {
        const time = clip.write + step.time / clip.shot.speed
        for (const mesh of inkMeshes(timeline, 0, previous, time)) sum += area(mesh)
        previous = time
      }
      assert.ok(Math.abs(area(whole) - sum) < 1e-7)
      for (const [i, fraction] of [[0, .92], [path.length - 2, .08]]) {
        const a = path[i], b = path[i + 1]
        const angle = Math.atan2(b.z - a.z, b.x - a.x)
        const start = clip.points[clip.points.indexOf(steps[i]) - 1].time
        const time = clip.write + (start + (steps[i].time - start) * fraction) / clip.shot.speed
        const [{ positions: p }] = inkMeshes(timeline, 0, null, time)
        // Project both edges at the moving cut onto the segment normal.
        for (const side of [-1, 1]) {
          const center = p.length - 9, edge = center + 6 * side
          const reach = (p[edge+2] - p[center+2]) * Math.cos(angle) - (p[edge] - p[center]) * Math.sin(angle)
          assert.ok(Math.abs(reach * side / radius - 1) < .003, tool + ' reach ' + reach / radius)
        }
      }
    }
  }
})

test('overlapping strokes retain separation even on a long line of unrelated glyphs', () => {
  const shot = { color: '#171920', tool: 'Jumbo', speed: 1 }
  const paths = [line, ...Array.from({ length: 60 }, (_, i) =>
    line.map(p => ({x:p.x + 2 * (i + 1), z:0}))), line]
  const travel = movement(shot, { ...line[0], h: .04 }, {}, false, { paths, missing: [], scale: .001 })
  const clip = { ...travel, shot, write: 0, layerStart: 0, finish: travel.base }
  const [{positions}] = inkMeshes({clips:[clip]}, 0, null, clip.finish)
  const heights = new Set()
  for (let i = 0; i < positions.length; i += 3)
    if (positions[i] === 0 && positions[i+2] === 0) heights.add(positions[i+1])
  assert.equal(heights.size, 2)
  assert.ok(Math.min(...heights) + .00007 < Math.max(...heights))
})
