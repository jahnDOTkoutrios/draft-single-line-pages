import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readVariableSVG } from '../assets/variable-svg.js'
import { penPairs, rotaryPaths } from '../assets/offgrid.js'
import { work } from '../assets/work.js'
import { penExchange } from '../assets/pen-exchange.js'
import { paperRenderer, position } from '../animation/sequence.js'
import { lastDrawing } from '../assets/still.js'

const font = name => readFileSync(new URL('../assets/fonts/' + name + '.svg', import.meta.url), 'utf8')
const variable = readVariableSVG(font('Offgrid-Variable'))
const glyphs = svg => Object.fromEntries([...svg.matchAll(/unicode="&#x([A-F0-9]+);" [^>]*?d="([^"]+)"/g)]
  .map(([, code, d]) => [String.fromCodePoint(parseInt(code, 16)), d]))
const regular = glyphs(variable.instance({ wdth: 0 }))
const box = (text, offgrid = regular) => ({
  scale: .001, offgrid,
  solidGlyphs: () => [...text].map(ch => ({ key: 'svg1:' + ch, x: -.3, z: -.35 })),
})
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' != ' + b)
const start = (text = 'O') => {
  const job = work('plotter', '#005fff', '#ff0000')
  job.start(box(text))
  return job
}

test('every Offgrid letter and number has the stroke count of the Single reference', () => {
  const single = glyphs(font('Offgrid'))
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') {
    const paths = rotaryPaths(box(ch))
    assert.equal(paths.length, single[ch].split('M').length - 1, ch)
    assert.ok(paths.every(p => p.every(q => !q.nib.solo)))
  }
})

test('every Offgrid stroke is visited once at the indicated width, including X, K and accents', () => {
  for (const wdth of [0, 38, 100, 157, 200]) {
    const offgrid = glyphs(variable.instance({ wdth }))
    assert.ok(Object.keys(offgrid).length >= 154)
    for (const [ch, d] of Object.entries(offgrid)) {
      const strokes = d.split(/(?=M)/)
      const pairs = penPairs(ch, strokes.length)
      assert.deepEqual(pairs.flat().sort((a,b) => a-b), strokes.map((_,i) => i), ch)
      const paths = rotaryPaths(box(ch, offgrid))
      for (const [i, ids] of pairs.entries()) {
        const path = paths[i]
        assert.ok(path.every(p => Number.isFinite(p.x+p.z) && Math.hypot(p.nib.x, p.nib.z) > .028), ch)
        for (const [j, id] of ids.entries()) {
          const numbers = strokes[id].match(/-?[\d.]+/g).map(Number)
          const side = 2*j - 1
          for (const k of [0, -1]) {
            const p = path.at(k)
            near(p.x + side*p.nib.x, -.3 + .001*numbers.at(k*2))
            near(p.z + side*p.nib.z, .35 - .001*numbers.at(k*2+1))
          }
        }
      }
    }
  }
})

test('the twin holder turns through circles, raises pen 2 for accents and parks horizontally', () => {
  const job = start('OÄ')
  const clip = job.timeline.clips[0]
  const tips = clip.points.filter(p => p.ink).map(p => p.nib)
  for (const axis of ['x','z']) for (const sign of [-1,1])
    assert.ok(tips.some(n => sign * n[axis] > .034))
  assert.ok(tips.at(-1).solo)
  for (let i = 1; i < clip.points.length; i++) {
    const a = clip.points[i-1], b = clip.points[i]
    const p = position(clip, (a.time+b.time)/2)
    if (b.ink) {
      near(p.x - p.nib.x, (a.x - a.nib.x + b.x - b.nib.x)/2)
      near(p.z + p.nib.z, (a.z + a.nib.z + b.z + b.nib.z)/2)
    } else assert.ok(Math.hypot(p.nib.x,p.nib.z) > .028)
  }
  assert.equal(clip.points.at(-1).nib.z, 0)
  assert.equal(job.advance(0, true).nib, undefined)
})

function dabs(job) {
  const ctx = new Proxy({}, { get: () => () => {} })
  const render = paperRenderer({ getContext: () => ctx }, 800)
  const clip = job.timeline.clips[0]
  render(job.timeline, 0, { time: clip.base })
  return clip.dabs
}

test('both Offgrid sockets leave the same flat 45° impressions as the single holder, without pooling', () => {
  const job = work('plotter', '#005fff', '#ff0000')
  job.change({ tool: 'Broad nib', tool2: 'Broad nib' })
  job.start(box('O'))
  const clip = job.timeline.clips[0]
  const marks = dabs(job)
  assert.equal(new Set(marks.map(d => d.color)).size, 2)
  assert.ok(marks.length > 100)
  for (const d of marks) {
    near((d.r + d.chisel) * Math.SQRT2, .031)
    near((d.r - d.chisel) * Math.SQRT2, .031 * .27)
    assert.equal(d.alpha, 1)
  }
  const single = work('plotter', '#005fff')
  single.change({ tool: 'Broad nib' })
  single.start({ scale: .001, paths: () => [[{x: 0, z: 0}, {x: 1, z: 0}]] })
  const straight = dabs(single)
  assert.ok(straight.every(d => d.r === marks[0].r && d.chisel === marks[0].chisel && d.alpha === 1))

  const t = clip.base * .48
  job.advance(t)
  job.change({ tool2: 'Marker' })
  const changed = dabs(job)
  assert.deepEqual(changed.filter(d => d.time < t), marks.filter(d => d.time < t))
  assert.ok(changed.some(d => d.time > t && !d.chisel && d.alpha < 1))
  assert.ok(changed.some(d => d.time > t && d.chisel))
})

test('live ink and tool changes are independent and replay at the original time on a still seek', () => {
  const job = start('O')
  const original = job.timeline.clips[0]
  const before = dabs(job)
  const t = original.base * .48
  job.advance(t)
  job.change({ tool2: 'Marker', color2: '#00896a' })
  const clip = job.timeline.clips[0]
  assert.equal(clip.points, original.points)
  assert.equal(job.time, t)
  const after = dabs(job)
  const through = d => d.time < t
  assert.deepEqual(after.filter(through), before.filter(through))
  const first = d => d.color === before.find(x=>x.alpha === 1 && x.r === .008).color
  assert.deepEqual(after.filter(first), before.filter(first))
  assert.ok(after.some(d => d.time > t && d.r === .018))
  const point = job.advance(0,true)
  const seek = lastDrawing({ shot: {timeline:job.timeline, index:0, seconds:clip.base}, point })
  assert.equal(seek(.25).shot.tool2, 'Fineliner')
  assert.equal(seek(.75).shot.tool2, 'Marker')
  assert.equal(seek(.75).shot.color2, '#00896a')
  assert.equal(seek(.75).shot.rotary, true)
  assert.equal(seek(.75).shot.tool, 'Fineliner')
})

test('the non-rotary tools and all other machines keep the ordinary drawing', () => {
  const line = [[{x:0,z:0},{x:1,z:0}]]
  for (const machine of ['plotter','drill','printer','sewing','mirror']) {
    const job = work(machine, '#005fff')
    job.start({ ...box('O', machine === 'plotter' ? null : regular), paths: () => line })
    assert.equal(job.drawing.paths, line)
    assert.equal(job.timeline.clips[0].rotary, false)
    assert.ok(job.timeline.clips[0].points.every(p => !p.nib))
  }
})

test('only the changed cartridge lifts at idle, and printing cancels a pending change', () => {
  const a = { machine: 'plotter', rotary: true, tool: 'Marker', tool2: 'Pencil' }
  for (const [slot, field] of [[1,'tool'],[2,'tool2']]) {
    const b = { ...a, [field]: 'Fineliner' }
    const state = penExchange(a,b,null,0)
    assert.equal(state.slot, slot)
    assert.equal(penExchange(b,b,state,.25).slot, slot)
    assert.equal(penExchange(b,{...b,running:true},state,.05), undefined)
  }
  assert.equal(penExchange(a,{...a,rotary:false},null,0).slot, undefined)
})
