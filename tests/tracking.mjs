import test from 'node:test'
import assert from 'node:assert/strict'
import { selectFamily } from '../assets/families.js'
import { area } from '../assets/placement.js'
import { layout } from '../assets/type.js'
import { gelBounds } from '../animation/gel-print.js'
import { gelProfiles } from '../animation/gel-profiles.js'

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' should equal ' + expected)
const compose = (text, options) => layout(text, null, 100, null, undefined, options)

test('tracking adds to each advance, including spaces, with no trailing gap', () => {
  for (const [family, i, a, space] of [['mono', 630, 630, 630], ['proportional', 238, 640, 270]]) {
    selectFamily(family)
    for (const style of ['original', 'geometric', 'modular']) {
      const base = compose('iA i', { lines: 1, style })
      for (const tracking of [-100, 0, 35, 300]) {
        const box = compose('iA i', { lines: 1, style, tracking })
        const [first, second, last] = box.solidGlyphs()
        near((second.x - first.x) / box.scale, i + tracking)
        near((last.x - first.x) / box.scale, i + a + space + 3 * tracking)
        near(box.width / box.scale, base.width / base.scale + 3 * tracking)
        assert.equal(box.canTrack, true)
      }
    }
  }
  selectFamily('mono')
})

test('only rows with multiple drawn characters can use tracking', () => {
  assert.equal(compose('A').canTrack, false)
  assert.equal(compose('A B', { lines: 2 }).canTrack, false)
  assert.equal(compose('A B', { lines: 1 }).canTrack, true)
  assert.equal(compose('AB C', { lines: 2 }).canTrack, true)
  assert.deepEqual(compose('A', { tracking: 300 }).solidGlyphs(), compose('A').solidGlyphs())
})

test('spacing sliders preserve automatic and balanced line breaks', () => {
  const text = 'Draft Single Line WiFi 11'
  for (const family of ['mono', 'proportional']) {
    selectFamily(family)
    for (const lines of [0, 1, 2, 3]) {
      const base = compose(text, { lines })
      for (const tracking of [-100, 300]) {
        for (const gap of [0, 450]) {
          assert.deepEqual(compose(text, { lines, tracking, gap }).lines, base.lines)
        }
      }
    }
  }
  selectFamily('mono')
})

test('the pen follows the same tracked origins as the guide and keeps its prepared pass', t => {
  // Sample the straight bar in lieu of the browser's SVG path API.
  globalThis.document = {
    createElementNS: () => ({
      setAttribute: (_, d) => assert.equal(d, 'M315 37V793'),
      getTotalLength: () => 756,
      getPointAtLength: distance => ({ x: 315, y: 37 + distance }),
    }),
  }
  t.after(() => { delete globalThis.document })
  const options = { lines: 1, tracking: 125 }
  const box = compose('||', options)
  options.tracking = 0
  const [a, b] = box.solidGlyphs()
  near((b.x - a.x) / box.scale, 755)
  const [first, second] = box.paths()
  for (const [i, p] of first.entries()) {
    near(second[i].x - p.x, b.x - a.x)
    near(second[i].z, p.z)
  }
})

test('tight and loose gel text stays on the bed with clearance for individual twists', () => {
  for (const form of Object.keys(gelProfiles)) {
    for (const tracking of [-100, 300]) {
      const box = layout('MW', { x: 10, z: -10 }, 100, form, undefined, { tracking })
      near(box.origin.z, area.top)
      near(box.origin.x + box.width, area.left + area.width)
      assert.ok(box.width <= area.width + 1e-8 && box.height <= area.height + 1e-8)
      if (form === 'twist') {
        const [m, w] = box.solidGlyphs()
        const clearance = (w.x - m.x) / box.scale + gelBounds(w.key, form)[0] - gelBounds(m.key, form)[2]
        assert.ok(clearance >= 26 - 1e-8)
      }
    }
  }
})
