import { U as management } from './engine-chunk.js'
import { Color } from './vendor.js?v=6'

const p3 = 'display-p3'
const linear = 'display-p3-linear'
// Display P3 uses the same D65 white and transfer curve as sRGB, with
// different primaries. See Three.js examples/jsm/math/ColorSpaces.js.
const srgb = management.spaces.srgb
const space = {
  ...srgb,
  primaries: [.68, .32, .265, .69, .15, .06],
  luminanceCoefficients: [.2289746, .6917385, .0792869],
  toXYZ: srgb.toXYZ.clone().set(
    .4865709, .2656677, .1982173,
    .2289746, .6917385, .0792869,
    0, .0451134, 1.0439444,
  ),
  fromXYZ: srgb.fromXYZ.clone().set(
    2.4934969, -.9313836, -.4027108,
    -.829489, 1.7626641, .0236247,
    .0358458, -.0761724, .9568845,
  ),
  outputColorSpaceConfig: { drawingBufferColorSpace: p3 },
}
management.define({
  [p3]: space,
  [linear]: { ...space, transfer: 'linear', workingColorSpaceConfig: { unpackColorSpace: p3 } },
})

// Keep the original CSS colour as the ink identity. Only the hex editor
// and sRGB-only renderers need a clipped approximation.
const inks = new Map()
export function p3Ink(r, g, b) {
  const css = `color(display-p3 ${r} ${g} ${b})`
  const pigment = new Color().setRGB(r, g, b).convertSRGBToLinear()
  const hex = '#' + new Color().setRGB(r, g, b, p3).getHexString()
  inks.set(css, { channels: [r, g, b], pigment, hex })
  return css
}
export const inkHex = value => inks.get(value)?.hex ?? value
export const inkChannels = value => inks.get(value)?.channels
export const inkSpace = () => management.workingColorSpace === linear ? p3 : 'srgb'
export function materialInk(value) {
  const ink = inks.get(value)
  if (!ink) return value
  return inkSpace() === p3 ? ink.pigment : ink.hex
}

// WebKit can upload matching P3 textures directly even when it lacks
// unpackColorSpace. Check the paper and the WebGL drawing buffer together.
export function enableP3(renderer) {
  const gl = renderer.getContext()
  if (!('drawingBufferColorSpace' in gl)) return
  const previous = management.workingColorSpace
  try {
    const probe = document.createElement('canvas').getContext('2d', { colorSpace: p3 })
    if (probe?.getContextAttributes?.().colorSpace !== p3) return
    management.workingColorSpace = linear
    renderer.outputColorSpace = p3
    if (gl.drawingBufferColorSpace === p3) return
  } catch {
    // Older contexts may expose the property but reject the colour space.
  }
  if (management.workingColorSpace !== previous) {
    management.workingColorSpace = previous
    renderer.outputColorSpace = 'srgb'
  }
}
