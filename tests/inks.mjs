import test from 'node:test'
import assert from 'node:assert/strict'
import { classic, vivid, palette, useClassic, fromHex, toHex, parseHex } from '../assets/inks.js'
import { inkChannels, inkHex, materialInk } from '../animation/ink-color.js'
import { U as management } from '../animation/engine-chunk.js'

test('the viewer defaults to the classic six inks', () => {
  assert.equal(useClassic, true)
  assert.equal(palette, classic)
  assert.deepEqual(Object.keys(palette), ['Black', 'Blue', 'Red', 'Orange', 'Green', 'Violet'])
})

test('the trial palette keeps P3 inks distinct from their sRGB approximations', () => {
  assert.deepEqual(Object.keys(vivid), ['Red', 'Cyan', 'Mint', 'Yellow', 'Grey', 'Black'])
  assert.deepEqual(Object.values(vivid).map(inkHex),
    ['#ff3845', '#00aef6', '#0dea9e', '#ffe400', '#b8b8b8', '#000000'])
  assert.deepEqual(inkChannels(vivid.Cyan), [0, .6706, .9412])
  assert.equal(inkChannels('#00aef6'), undefined)
  assert.equal(materialInk(vivid.Red), '#ff3845')
  assert.equal(materialInk('#ff3845'), '#ff3845')
})

test('wide-gamut materials keep the supplied P3 channels through linear shading', () => {
  const previous = management.workingColorSpace
  try {
    management.workingColorSpace = 'display-p3-linear'
    for (const ink of [vivid.Red, vivid.Cyan, vivid.Mint, vivid.Yellow]) {
      const linear = materialInk(ink)
      const encoded = linear.clone().convertLinearToSRGB().toArray()
      assert.ok(encoded.every((c, i) => Math.abs(c - inkChannels(ink)[i]) < .00001))
      assert.equal('#' + linear.getHexString(), inkHex(ink))
    }
    assert.equal(materialInk('#00aef6'), '#00aef6')
  } finally {
    management.workingColorSpace = previous
  }
})

test('custom inks accept complete RGB values with or without a hash', () => {
  assert.equal(parseHex('  #F3a '), '#ff33aa')
  assert.equal(parseHex('0A02FE'), '#0a02fe')
  assert.equal(parseHex('#012345'), '#012345')
  for (const text of ['', 'ab', '#fff0', 'abcdef00', '#fgf', 'white', '#ab cd ef']) {
    assert.equal(parseHex(text), null)
  }
})

test('the colour field preserves exact swatches and both ends of the hue slider', () => {
  for (const ink of [...Object.values(classic), ...Object.values(vivid).map(inkHex), '#ffffff', '#c4c4c4', '#d21dc9', '#01f001']) {
    assert.equal(toHex(fromHex(ink)), ink)
  }
  for (const h of [0, 360]) assert.equal(toHex({ h, s: 1, v: 1 }), '#ff0000')
  assert.equal(toHex({ h: 180, s: .5, v: 1 }), '#80ffff')
  assert.equal(toHex({ h: 240, s: 1, v: .5 }), '#000080')
  assert.equal(fromHex('#808080', 163).h, 163)
})
