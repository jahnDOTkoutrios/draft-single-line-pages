import test from 'node:test'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { font } from '../animation/draft.js'
import { outlines } from '../animation/gel-outlines.js'
import { advance, familyKey, keepPrintedGlyphs, registerFamily, selectFamily } from '../assets/families.js'
import { readVariableSVG } from '../assets/variable-svg.js'

const read = name => readFileSync(new URL('../assets/fonts/' + name + '.svg', import.meta.url), 'utf8')
const glyphs = svg => svg.match(/<glyph [^>]+\/>/g)

test('an already open plotter can request Offgrid using the previous URL', () => {
  assert.equal(read('Offgrid-Thin-Thin-Variable'), read('Offgrid-Variable'))
})

test('Offgrid Single uses the original static drawing in the font gallery', () => {
  const single = read('Offgrid')
  assert.equal(readVariableSVG(single), null)
  assert.equal(createHash('sha256').update(single).digest('hex'),
    'c1fc6d6a2bfc3c617cbd00e18ac0ed484a8303da3d09e7c923de06e308a94888')
})

test('Offgrid Width reproduces every path and advance in both static fonts', () => {
  const variable = readVariableSVG(read('Offgrid-Variable'))
  assert.deepEqual(variable.axes, [{ tag: 'wdth', name: 'Width', min: 0, default: 0, max: 200 }])
  // Digests of the complete glyph rows in the released v2.5.0 static faces.
  // The plotter ships only the variable font.
  const fingerprint = wdth => {
    const rows = glyphs(variable.instance({ wdth }))
    assert.equal(rows.length, 156)
    return createHash('sha256').update(rows.join('\n') + '\n').digest('hex')
  }
  assert.equal(fingerprint(0), 'eb46ad1e1d56c8b6101b5c470556d6b849e2a189b4d0388941a177cf82aa7606')
  assert.equal(fingerprint(200), '7892d08d51d798efb844e75fe3d6e2e318992732aa5ad45c604ba44d3f0bb160')
  const middle = glyphs(variable.instance({ wdth: 100 }))
  assert.equal(middle.length, 156)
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
  install('offgrid-single', 'single:', 464)
  install('chesa-regular', 'chesa:', 600)
  install('variable', 'wide:', 1064)
  selectFamily('custom')
  assert.equal(advance('A'), 400)
  install('custom', 'drop2:', 500)
  for (const [id, prefix, width] of [
    ['variable', 'wide:', 1064], ['offgrid-single', 'single:', 464],
    ['chesa-regular', 'chesa:', 600], ['custom', 'drop2:', 500],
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
