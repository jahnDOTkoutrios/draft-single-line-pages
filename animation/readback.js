// Read native framebuffer values into a matching canvas without a browser
// colour conversion. WebGL rows run upwards, ImageData rows run downwards.
export function copyPixels(gl, output, x, y, width, height, left, bottom) {
  const rgba = new Uint8Array(width * height * 4)
  gl.readPixels(left, bottom, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
  // The export scene has an opaque background even when the bath is empty.
  if (gl.isContextLost() || (rgba[3] === 0 && !rgba.some((v, i) => i % 4 === 3 && v)))
    throw new Error('The graphics device could not read the rendered image.')
  const tile = output.createImageData(width, height),
    stride = width * 4
  for (let line = 0; line < height; line++) {
    const start = (height - 1 - line) * stride
    tile.data.set(rgba.subarray(start, start + stride), line * stride)
  }
  output.putImageData(tile, x, y)
}
