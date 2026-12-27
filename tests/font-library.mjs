import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { font } from '../animation/draft.js'
import { outlines } from '../animation/gel-outlines.js'
import { advance, familyKey, keepPrintedGlyphs, registerFamily, selectFamily } from '../assets/families.js'
import { readVariableSVG } from '../assets/variable-svg.js'

const read = name => readFileSync(new URL('../assets/fonts/' + name + '.svg', import.meta.url), 'utf8')
const glyphs = svg => svg.match(/<glyph [^>]+\/>/g)

test('Offgrid Thin Thin Width reproduces every path and advance in both static fonts', () => {
  const variable = readVariableSVG(read('Offgrid-Thin-Thin-Variable'))
  assert.deepEqual(variable.axes, [{ tag: 'wdth', name: 'Width', min: 0, default: 0, max: 200 }])
  const regular = glyphs(read('Offgrid-Thin-Thin-Regular'))
  const wide = glyphs(read('Offgrid-Thin-Thin-Wide'))
  assert.equal(regular.length, 156)
  assert.equal(wide.length, regular.length)
  assert.deepEqual(glyphs(variable.instance({})), regular)
  assert.deepEqual(glyphs(variable.instance({ wdth: 200 })), wide)
  const middle = glyphs(variable.instance({ wdth: 100 }))
  assert.equal(middle.length, regular.length)
  assert.match(middle.find(row => row.includes('u0041')), /horiz-adv-x="764"/)
})

test('switching catalogue fonts and replacing a variable or uploaded drawing keeps previous ink', t => {
  t.after(() => selectFamily('mono'))
  function install(id, prefix, width) {
    registerFamily(id, id, prefix, {
      advance: { A: width },
      strokes: { A: ['M0 0L' + width + ' 0'], B: ['M0 0L0 20'] },
      bounds: { A: [0, 0, width, 0], B: [0, 0, 0, 20] },
      outlines: { get A() { return [width] }, get B() { throw Error('unused') } },
    })
    selectFamily(id)
  }
  function printA() {
    keepPrintedGlyphs({ solidGlyphs: () => [{ key: familyKey('A') }] })
  }
  install('custom', 'drop1:', 400)
  printA()
  install('variable', 'thin:', 464)
  printA()
  install('chesa-regular', 'chesa:', 600)
  install('variable', 'wide:', 1064)
  selectFamily('custom')
  assert.equal(advance('A'), 400)
  install('custom', 'drop2:', 500)
  for (const [id, prefix, width] of [
    ['variable', 'wide:', 1064], ['chesa-regular', 'chesa:', 600], ['custom', 'drop2:', 500],
  ]) {
    selectFamily(id)
    assert.equal(advance('A'), width)
    assert.equal(familyKey('A'), prefix + 'A')
    assert.ok(font.strokes[familyKey('B')])
  }
  for (const [prefix, width] of [['drop1:', 400], ['thin:', 464]]) {
    assert.deepEqual(font.strokes[prefix + 'A'], ['M0 0L' + width + ' 0'])
    assert.deepEqual(font.bounds[prefix + 'A'], [0, 0, width, 0])
    assert.deepEqual(outlines[prefix + 'A'], [width])
    for (const table of [font.strokes, font.bounds, outlines])
      assert.equal(Object.hasOwn(table, prefix + 'B'), false)
  }
})
