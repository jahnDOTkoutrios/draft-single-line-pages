import test from 'node:test'
import assert from 'node:assert/strict'
import { palette, fromHex, toHex, parseHex } from '../assets/inks.js'

test('custom inks accept complete RGB values with or without a hash', () => {
  assert.equal(parseHex('  #F3a '), '#ff33aa')
  assert.equal(parseHex('0A02FE'), '#0a02fe')
  assert.equal(parseHex('#012345'), '#012345')
  for (const text of ['', 'ab', '#fff0', 'abcdef00', '#fgf', 'white', '#ab cd ef']) {
    assert.equal(parseHex(text), null)
  }
})

test('the colour field preserves exact swatches and both ends of the hue slider', () => {
  for (const ink of [...Object.values(palette), '#000000', '#ffffff', '#c4c4c4', '#d21dc9', '#01f001']) {
    assert.equal(toHex(fromHex(ink)), ink)
  }
  for (const h of [0, 360]) assert.equal(toHex({ h, s: 1, v: 1 }), '#ff0000')
  assert.equal(toHex({ h: 180, s: .5, v: 1 }), '#80ffff')
  assert.equal(toHex({ h: 240, s: 1, v: .5 }), '#000080')
  assert.equal(fromHex('#808080', 163).h, 163)
})
