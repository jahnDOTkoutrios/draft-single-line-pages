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
test('Draft advances survive each style, including spaces and negative sidebearings',()=>{
  const old = draw('ij mW','modular')
  selectFamily('proportional')
  assert.equal(familyName(),'Proportional')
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
