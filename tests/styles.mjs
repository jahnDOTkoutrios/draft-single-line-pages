import test from 'node:test'
import assert from 'node:assert/strict'
import { layout } from '../assets/type.js'
import { font } from '../animation/draft.js'
import { gelBounds } from '../animation/gel-print.js'
import { gelProfiles } from '../animation/gel-profiles.js'

const keys = Object.keys(font.strokes)
const alphabet = keys.filter(k => /^[\p{Script=Latin}0-9]$/u.test(k))
const styles = [['geometric', '.ss12'], ['modular', '.ss13']]
const render = (text, style, form) => layout(text, null, 100, form, undefined, { style, lines: 1 })

test('the original remains the default. Styles cover the alphabet and digits and preserve symbols', () => {
  const text = 'Cç g6 %↗!'
  const original = render(text).solidGlyphs()
  assert.deepEqual(original, render(text, 'original').solidGlyphs())
  assert.deepEqual(original.map(g => g.key), [...'Cçg6%↗!'])
  assert.equal(alphabet.length, 105)
  for (const [style, suffix] of styles) {
    assert.deepEqual(keys.filter(k => k.endsWith(suffix)).sort(), alphabet.map(k => k + suffix).sort())
    const box = render(text, style)
    const placed = box.solidGlyphs()
    assert.deepEqual(placed.map(g => g.key), ['C', 'ç', 'g', '6'].map(k => k + suffix).concat([...'%↗!']))
    const offsets = result => {
      const glyphs = result.solidGlyphs()
      return glyphs.map(g => Math.round((g.x - glyphs[0].x) / result.scale))
    }
    assert.deepEqual(offsets(box), offsets(render(text)))
  }
})

test('Modular changes only the eleven chosen letters and their linked accents', () => {
  const draws = k => JSON.stringify(font.strokes[k])
  const changes = alphabet.filter(k => draws(k + '.ss12') !== draws(k + '.ss13'))
  assert.deepEqual(changes.sort(), [...'CGSacghmnrsäçáàâÇš'].sort())
  // Reflect the u curve vertically in its own lower-case zone.
  const mirror = path => path.replace(/([MCV])([0-9. ]+)/g, (_, op, coords) =>
    op + coords.split(' ').map((v, i) => op === 'V' || i % 2 ? +(930 - v).toFixed(3) : v).join(' '))
  assert.deepEqual(font.strokes['n.ss13'], font.strokes['u.ss13'].map(mirror))
})

test('the selected alphabet has valid bounds for every gel tool', () => {
  for (const [style, suffix] of styles) {
    for (const mode of Object.keys(gelProfiles)) {
      for (const k of alphabet) {
        const [x, y, right, bottom] = gelBounds(k + suffix, mode)
        assert.ok([x, y, right, bottom].every(Number.isFinite) && right > x && bottom > y, k + suffix + ' ' + mode)
      }
      const box = render('angh rm', style, mode)
      assert.ok(Number.isFinite(box.scale) && box.scale > 0)
      assert.ok(box.solidGlyphs().every(g => g.key.endsWith(suffix)))
    }
  }
})
