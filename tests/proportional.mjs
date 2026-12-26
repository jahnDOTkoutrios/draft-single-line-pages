import test from 'node:test'
import assert from 'node:assert/strict'
import { font } from '../animation/draft.js'
import { gelBounds } from '../animation/gel-print.js'
import { gelProfiles } from '../animation/gel-profiles.js'
import { proportional as p } from '../assets/proportional.js'
import { selectFamily, familyName } from '../assets/families.js'
import { layout, styleKey } from '../assets/type.js'

const original = Object.keys(font.strokes)
const draw = (text,style,mode)=>layout(text,null,100,mode,undefined,{style,lines:1})
test('Text uses round caps with their own advances and keeps the slashed zero', t => {
  const caps = 'OCGDQÇÖÓÒÔØ€'
  const mono = draw(caps, 'original').solidGlyphs()
  selectFamily('proportional')
  t.after(() => selectFamily('mono'))
  for (const ch of 'OCGDQÇÖ€') {
    assert.deepEqual(p.strokes[ch], p.strokes[ch + '.ss02'])
    assert.deepEqual(p.bounds[ch], p.bounds[ch + '.ss02'])
  }
  for (const style of ['original', 'geometric', 'modular']) {
    const row = draw(caps + '0', style)
    const glyphs = row.solidGlyphs()
    const steps = glyphs.slice(1).map((g, i) => Math.round((g.x - glyphs[i].x) / row.scale))
    const trim = style === 'modular' ? 72 : 0
    assert.deepEqual(steps, [862,792-trim,806-trim,688,862,820-trim,862,862,862,862,862,890])
    const o = styleKey('O', style)
    assert.deepEqual(font.bounds[o], [102,21,760,679])
    for (const ch of 'ÖÓÒÔ') assert.equal(font.strokes[styleKey(ch, style)][0], font.strokes[o][0])
    assert.equal(font.strokes[styleKey('0', style)].length, 2)
  }
  assert.equal(p.strokes['G.ss12'].length, 2)
  assert.equal(p.strokes['G.ss13'].length, 1)
  selectFamily('mono')
  assert.deepEqual(draw(caps, 'original').solidGlyphs(), mono)
})
test('Text Modular shortens the C and G flats without changing the semicircle or right spacing', t => {
  selectFamily('proportional')
  t.after(() => selectFamily('mono'))
  for (const [ch, end, bearing] of [['C',632,88], ['Ç',632,116], ['G',648,86]]) {
    const key = styleKey(ch, 'modular')
    const [path] = font.strokes[key]
    assert.ok(path.startsWith('M' + end + ' 21H431C249.2983 21 102 168.2983 102 350'))
    assert.ok(path.endsWith('431 679H' + end + (ch === 'G' ? 'V364H414' : '')))
    const row = layout(ch + 'H', null, 100, null, undefined, {style:'modular', tracking:35})
    const [first, next] = row.solidGlyphs()
    assert.equal(Math.round((next.x - first.x) / row.scale) - font.bounds[key][2], bearing + 35)
  }
})
test('Draft advances survive each style, including spaces and negative sidebearings',()=>{
  const old = draw('ij mW','modular')
  selectFamily('proportional')
  assert.equal(familyName(),'Text')
  assert.deepEqual([...'i mW'].map(k=>p.advance[k]),[238,270,796,898])
  assert.ok(p.bounds.j[0]<0)
  for(const style of ['original','geometric','modular']){
    const r = draw('ii mWj',style)
    const glyphs = r.solidGlyphs()
    assert.deepEqual(glyphs.map(g=>g.key),[...'iimWj'].map(ch=>styleKey(ch,style)))
    assert.deepEqual(glyphs.map(g=>Math.round((g.x-glyphs[0].x)/r.scale)),[0,238,746,1542,2440])
    assert.equal(styleKey('!',style),'prop:!')
    for (const ch of 'Il'){
      const b=draw(ch,style)
      assert.ok(Number.isFinite(b.scale)&&Number.isFinite(b.origin.x))
    }
  }
  assert.deepEqual(old.solidGlyphs().map(g=>g.key),['i.ss13','j.ss13','m.ss13','W.ss13'])
  selectFamily('mono')
  assert.deepEqual(draw('ij mW','modular').solidGlyphs(), old.solidGlyphs())
})
test('the two families have identical coverage and all gel modes have finite extents',()=>{
  assert.deepEqual(Object.keys(p.strokes).sort(),[...original].sort())
  selectFamily('proportional')
  for(const k of original){
    if(k===' ')continue
    assert.deepEqual(font.strokes['prop:'+k],p.strokes[k])
    for(const mode of Object.keys(gelProfiles)){
      const [x,y,r,b]=gelBounds('prop:'+k,mode)
      assert.ok([x,y,r,b].every(Number.isFinite)&&r>x&&b>y,k+' '+mode)
    }
  }
  selectFamily('mono')
})
