import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BufferGeometry, Float32BufferAttribute } from '../animation/vendor.js'
import { balanceLights, exportGeometry, tileWindow } from '../animation/trace-resolve.js'

test('the bundled tracer supports balanced studio lighting and full-image sampling', () => {
  const shader = readFileSync(new URL('../animation/pathtracer-deps.js', import.meta.url), 'utf8')
  const material = { uniforms: {}, fragmentShader: shader, setDefine() {} }
  const origin = balanceLights(material)
  assert.ok(origin)
  assert.equal(origin, material.uniforms.traceOrigin.value)
  assert.match(material.fragmentShader, /rng_initialize\(pixelXY, seed\)/)
  assert.match(material.fragmentShader, /lightId < float\(lights.count\)/)
  assert.match(material.fragmentShader, /float\(lights.count\), emitterUV/)
})

test('incompatible tracer shaders keep the unmodified PCG path', () => {
  const material = {
    fragmentShader: 'void main() {}',
    setDefine(key, value) { assert.deepEqual([key, value], ['RANDOM_TYPE', 0]) },
  }
  assert.equal(balanceLights(material), undefined)
  assert.equal(material.fragmentShader, 'void main() {}')
})

test('RGB mill vertices become opaque RGBA without changing the live mesh', () => {
  const geometry = new BufferGeometry()
  geometry.setAttribute('color', new Float32BufferAttribute([1, 0.5, 0.25, 0.75, 1, 1], 3))
  const converted = exportGeometry(geometry)
  assert.deepEqual([...converted.attributes.color.array], [1, 0.5, 0.25, 1, 0.75, 1, 1, 1])
  assert.equal(geometry.attributes.color.itemSize, 3)
  assert.equal(exportGeometry(converted), converted)
})

test('mid-buffer silicone and cut faces keep only their visible triangles', () => {
  const geometry = new BufferGeometry().setIndex([0, 0, 0, 1, 2, 3, 0, 0, 0])
  geometry.setDrawRange(3, 3)
  const copy = exportGeometry(geometry)
  assert.deepEqual([...copy.index.array], [1, 2, 3])
  assert.deepEqual(copy.drawRange, {start: 0, count: 3})
  assert.equal(geometry.index.count, 9)
  assert.equal(geometry.drawRange.start, 3)
})

test('the denoising margin spans all filter taps without extending past image edges', () => {
  for (const [width, height] of [[4096, 2896], [2160, 3840], [1080, 720]]) {
    const cols = Math.ceil(width / 1280), rows = Math.ceil(height / 1280)
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = Math.floor(width * i / cols), y = Math.floor(height * j / rows)
      const w = Math.floor(width * (i + 1) / cols) - x
      const h = Math.floor(height * (j + 1) / rows) - y
      const { left, top, bottom, tw, th } = tileWindow(x, y, w, h, width, height)
      assert.equal(x - left, Math.max(0, x - 14))
      assert.equal(y - top, Math.max(0, y - 14))
      assert.equal(x - left + tw, Math.min(width, x + w + 14))
      assert.equal(y - top + th, Math.min(height, y + h + 14))
      assert.equal(th - h - top, bottom)
    }
  }
})

test('packed keycap UVs retain the red and black atlas coordinates when merged', () => {
  const geometry = new BufferGeometry().setIndex([0, 1, 2])
  const Uint16Attribute = geometry.index.constructor
  const uv = new Uint16Attribute([0, 65535, 58982, 45875, 65535, 0], 2, true)
  geometry.setAttribute('uv', uv)
  const copy = exportGeometry(geometry)
  const converted = copy.attributes.uv
  assert.ok(converted.array instanceof Float32Array)
  assert.equal(converted.normalized, false)
  assert.equal(converted.getY(0), 1)
  assert.ok(Math.abs(converted.getX(1) - 58982 / 65535) < 1e-6)
  assert.equal(geometry.attributes.uv, uv)
})
