import test from 'node:test'
import assert from 'node:assert/strict'
import { readVariableSVG, axisValues, masterPlan } from '../assets/variable-svg.js'
import { registerFamily, selectFamily, keepPrintedGlyphs } from '../assets/families.js'
import { font } from '../animation/draft.js'
import { outlines } from '../animation/gel-outlines.js'

const base = '<defs><font><glyph glyph-name="u0020" unicode="&#x20;" horiz-adv-x="250"/>' +
  '<glyph glyph-name="u0067" unicode="&#x67;" horiz-adv-x="500" d="M0 0L100 90"/></font></defs>'
const axes = ['wght','wdth'].map(tag => ({tag, name:tag, min:0, default:0, max:1}))
const data = {axes, values:axisValues(axes), deltas:[
  [32, [3,1000]],
  [103, [1,0,0,0,0,500], [3,2000,0,0,3000,0], [7,0,0,0,1000,0]],
]}
function file(meta = data, newline = '\n') {
  return '<metadata id="centreline-variations-v1">' + JSON.stringify(meta) + '</metadata>' + newline + base
}

test('variable SVG loads with optional line break and preserves the static drawing', () => {
  assert.equal(readVariableSVG(base),null)
  for (const nl of ['\n','\r\n','']) {
    const svg = readVariableSVG(file(data,nl))
    assert.equal(svg.instance({}),base)
    assert.deepEqual(svg.axes,axes)
  }
})

test('two continuous axes including the interaction and spacing', () => {
  const svg = readVariableSVG(file())
  const at = (wght,wdth) => svg.instance({wght,wdth})
  assert.match(at(1,0), /L100 95/)
  assert.match(at(0,.75), /L115 90/)
  assert.match(at(1,1), /horiz-adv-x="520" d="M0 0L140 95"/)
  assert.match(at(1,1), /horiz-adv-x="260"/)
  assert.equal(at(-1,2),at(0,1))
  assert.equal(at(0,0),base)
  assert.doesNotMatch(svg.instance({},'X'),/u0067/)
  assert.match(svg.instance({},'X'),/u0020/)
})

test('malformed axes and mismatched deltas fail before installation', () => {
  for (const bad of [
    file().replace('"wdth"','"wght"'),
    file().replace('103,','101,'),
    file().replace('1000]', '1.5]'),
    file().replace('0,500]', '500]'),
    file().replace('</metadata>',''),
    file()+file()
  ]) assert.throws(()=>readVariableSVG(bad), /Invalid/)
  const many = Array.from({length:32},(_,i)=>({ ...axes[0], tag:String(i).padStart(4,'0') }))
  assert.ok(masterPlan(many,axisValues(many)).regions.length<=96)
})

test('an axis change retires unused keys and preserves plotted strokes and gel outlines', () => {
  function load(prefix) {
    registerFamily('custom', 'Example', prefix, {
      strokes:{a:['M2 0L2 1'],g:['M0 0L1 1']}, advance:{a:100,g:100}, bounds:{a:[2,0,2,1],g:[0,0,1,1]},
      outlines:{get a(){throw Error('unused')},get g(){return ['printed']}},
    })
    selectFamily('custom')
  }
  load('a:')
  keepPrintedGlyphs({solidGlyphs:()=>[{key:'a:g'}]})
  load('b:')
  load('c:')
  for (const key of ['a:a','b:g','b:a']) for (const map of [font.strokes,font.bounds,outlines])
    assert.equal(Object.hasOwn(map,key), false)
  assert.deepEqual(font.strokes['a:g'],['M0 0L1 1'])
  assert.deepEqual(outlines['a:g'],['printed'])
  assert.deepEqual(font.bounds['c:g'],[0,0,1,1])
})
