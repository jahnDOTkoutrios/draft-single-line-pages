import test from 'node:test'
import assert from 'node:assert/strict'
import { changingPaper } from '../assets/clear-paper.js'
import { work } from '../assets/work.js'
import { paperRenderer } from '../animation/sequence.js'

const line = { scale: 1, paths: () => [[{ x: -1, z: 0 }, { x: 1, z: 0 }]] }

function canvas() {
  const edges = [], restored = []
  const ctx = {
    save() {}, restore() {}, setTransform() {}, moveTo() {}, lineTo() {}, beginPath() {},
    stroke() {}, fillRect() {}, arc() {}, fill() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    getImageData: (x, y, width, height) => ({ x, y, width, height }),
    putImageData: (strip, x, y) => restored.push([strip.y, y]),
    drawImage(sheet, x, y) { edges.push(y + sheet.height) },
  }
  return { edges, restored, getContext: () => ctx, ownerDocument: { createElement: canvas } }
}

function setup() {
  const paper = canvas()
  const job = work('plotter', '#005fff')
  let requests = 0
  const paint = changingPaper(paper, sheet => paperRenderer(sheet, 1400), () => requests++)
  const frame = (now, finish = false) => paint(job.timeline, job.timeline.clips.length - 1, job.advance(0, finish), now)
  function clear(reduced = false) {
    job.clear()
    paint.clear(job, reduced)
  }
  return { paper, job, paint, frame, clear, requests: () => requests }
}

test('a fresh sheet replaces all passes, even during the approach to another line', () => {
  const { paper, job, paint, frame, clear, requests } = setup()
  job.start(line)
  frame(0, true)
  job.start(line)
  frame(10)
  clear()
  assert.equal(job.running, false)
  assert.equal(job.drawing, null)
  assert.equal(job.timeline.clips.length, 1)
  assert.equal(paint.moving, true)
  const version = paper.version
  frame(20)
  assert.equal(frame(220), true)
  const [edge] = paper.edges
  assert(edge > 0 && edge < paper.height)
  assert.equal(paper.version, version + 1)
  assert.equal(paper.dirty.w, paper.width)
  assert(paper.dirty.h > edge && paper.dirty.h <= paper.height)
  clear() // A second click must not start over.
  assert.equal(frame(320), true)
  assert(paper.edges[1] > edge)
  assert.deepEqual(paper.restored, [[edge, edge]])
  assert.equal(frame(620), true)
  assert.equal(paper.dirty, null)
  assert.equal(paint.moving, false)
  assert.equal(frame(640), false)
  assert(requests() >= 4)
})

test('empty or unmarked sheets, reduced motion and other machines skip the feed', () => {
  const { job, paint, frame, clear, requests } = setup()
  frame(0)
  clear()
  assert.equal(paint.moving, false)
  job.start(line)
  frame(10)
  clear()
  assert.equal(paint.moving, false)
  job.start(line)
  frame(20, true)
  clear(true)
  assert.equal(paint.moving, false)
  assert.equal(frame(30), true)
  job.start(line)
  frame(40, true)
  paint.clear(work('drill', '#000000'), false)
  assert.equal(paint.moving, false)
  assert.equal(requests(), 0)
})

test('starting a print or opening still export immediately restores a canonical texture', () => {
  for (const print of [true, false]) {
    const { paper, job, paint, frame, clear } = setup()
    job.start(line)
    frame(0, true)
    clear()
    frame(10)
    frame(220)
    const version = paper.version
    if (print) job.start(line)
    assert.equal(frame(print ? 240 : undefined, print), true)
    assert.equal(paint.moving, false)
    assert.equal(paper.version, version + 1)
    assert.equal(paper.dirty, null)
    assert.equal(job.timeline.clips[0].dabs.length > 0, print)
    assert.equal(frame(260), false)
    assert.equal(paper.edges.length, 1)
  }
})
