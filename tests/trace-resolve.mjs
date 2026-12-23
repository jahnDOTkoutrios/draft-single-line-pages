import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MeshStandardMaterial } from '../animation/vendor.js'
import { finishSample, tracedSilicone, tracedMedium, tracedFilament } from '../animation/pathtrace.js'
import { polishedSilicone } from '../animation/silicone.js'
import { ShaderChunk } from '../animation/studio-deps.js'
import { balanceLights, createResolve, exportGeometry, filterRadius, tileWindow, transmissionShader } from '../animation/trace-resolve.js'

test('the pinned tracer handles exit rays and applies the diffuse fraction once', () => {
  const bundle = readFileSync(new URL('../animation/pathtracer-deps.js', import.meta.url), 'utf8')
  const shader = transmissionShader(bundle.slice(bundle.indexOf('float iorRatioToF0')))
  assert.ok(shader.includes('pow( abs( 1.0 - eta ) / ( 1.0 + eta ), 2.0 )'))
  assert.ok(shader.includes('transFactor = ( 1.0 - surf.transmission )'))
  assert.ok(!shader.includes('color *= 1.0 - surf.transmission;'))
  assert.ok(shader.includes('max( 0.075, fEstimate )'))
  assert.ok(shader.includes('vec3 radiance = gl_FragColor.rgb;'))
})

test('high-transmission silicone exports skip the second surface tint and still absorb light through the volume', () => {
  const bundle = readFileSync(new URL('../animation/pathtracer-deps.js', import.meta.url), 'utf8')
  // The bundle has an earlier, commented-out transmissionEval.
  const source = bundle.slice(bundle.indexOf('float iorRatioToF0'))
  const active = shader => shader.replace(/\/\*[\s\S]*?\*\//g, '')
  const bath = active(transmissionShader(source, { silicone: true }))
  const tint = 'color = surf.transmission * surf.color;'
  assert.ok(active(transmissionShader(source)).includes(tint))
  assert.ok(!bath.includes(tint))
  assert.ok(bath.includes('surf.transmission < 0.5 || surf.frontFace || surf.thinFilm ? surf.color : vec3(1.)'))
  assert.ok(bath.includes('transmissionAttenuation( surfaceHit.dist, surf.attenuationColor, surf.attenuationDistance )'))
})

test('silicone transmits colour through its volume without tinting the live material', () => {
  for (const hex of [0xff8000, 0x005fff, 0x171920]) {
    const color = new Color(hex)
    const source = { color, metalness: 0, emissive: color.clone().multiplyScalar(0.065) }
    const [polished, satin, matte] = [0.24, 0.54, 0.86].map(roughness =>
      tracedSilicone({ ...source, roughness }))
    assert.ok(1 > polished.transmission && polished.transmission > satin.transmission)
    assert.ok(satin.transmission > matte.transmission && matte.transmission > 0)
    assert.ok(satin.thickness > 0 && Number.isFinite(satin.attenuationDistance))
    assert.ok(satin.attenuationColor.toArray().every(channel => channel > 0 && channel <= 1))
    assert.equal(satin.vertexColors, false)
    assert.equal(color.getHex(), hex)
    assert.equal(source.emissive.getHex(), color.clone().multiplyScalar(0.065).getHex())
  }
})

test('the bath and covers transmit light without using stochastic alpha', () => {
  const film = tracedMedium('gel')
  assert.equal(film.thickness, 0)
  assert.equal(film.attenuationDistance, Infinity)
  for (const medium of ['acrylic', 'resin', 'frosted']) {
    const cover = tracedMedium(medium)
    assert.equal(cover.side, DoubleSide)
    assert.equal(cover.transparent, false)
    assert.equal(cover.transmission, 1)
    assert.ok(cover.thickness > 0 && Number.isFinite(cover.attenuationDistance))
    assert.ok(cover.ior > 1)
  }
  const shell = tracedMedium('frosted'), cap = tracedMedium('resin')
  assert.ok(shell.roughness > cap.roughness && shell.roughness < 0.1)
  assert.ok(shell.specularIntensity < cap.specularIntensity && cap.specularIntensity < 1)
  assert.equal(film.specularIntensity, 1)
  assert.equal(tracedMedium('acrylic').specularIntensity, 1)
})

test('live gel shades the pigment in the opaque pass beneath the refractive bath', () => {
  const gel = polishedSilicone('#ff7900', true)
  const filament = polishedSilicone('#ff7900')
  assert.equal(gel.transparent, false)
  assert.equal(gel.transmission, 0)
  assert.equal(gel.depthWrite, true)
  assert.equal(gel.vertexColors, true)
  assert.notEqual(gel.customProgramCacheKey(), filament.customProgramCacheKey())
  const shader = { fragmentShader: ShaderChunk.meshphysical_frag }
  gel.onBeforeCompile(shader)
  assert.notEqual(shader.fragmentShader, ShaderChunk.meshphysical_frag)
  assert.equal(gel.color.getHex(), 0xff7900)
})

test('polished filament and gel use the same ray-traced tint, volume and reflection', () => {
  const filament = tracedFilament(polishedSilicone('#ff7900'))
  const gel = tracedSilicone(polishedSilicone('#ff7900', true))
  assert.ok(filament.transmission > .95)
  for (const k of ['color', 'attenuationColor', 'attenuationDistance', 'transmission', 'ior', 'roughness'])
    assert.deepEqual(filament[k], gel[k])
})

test('filament keeps the selected pigment and leaves the live finish intact', () => {
  const source = new MeshStandardMaterial({ color: 0xff7900, metalness: 0.04, roughness: 0.38 })
  const plastic = tracedFilament(source)
  assert.equal(plastic.color.getHex(), 0xff7900)
  assert.equal(plastic.metalness, 0)
  assert.ok(plastic.transmission > 0 && plastic.transmission < 0.25)
  assert.ok(plastic.roughness < source.roughness)
  assert.equal(source.metalness, 0.04)
  assert.equal(source.roughness, 0.38)
})

test('the bundled tracer supports balanced studio lighting and full-image sampling', () => {
  const shader = readFileSync(new URL('../animation/pathtracer-deps.js', import.meta.url), 'utf8')
  const material = { uniforms: {}, fragmentShader: shader, setDefine() {} }
  const origin = balanceLights(material)
  assert.ok(origin)
  assert.equal(origin, material.uniforms.traceOrigin.value)
  assert.match(material.fragmentShader, /rng_initialize\(pixelXY, seed\)/)
  assert.ok(material.fragmentShader.includes('vec2(cell) + rand2(0)'))
  assert.ok(material.fragmentShader.includes('7u + phase'))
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

test('large ray exports widen the shadow filter and tile overlap on all machines', () => {
  for (const [w, h] of [[3840, 2160], [2160, 3840], [4096, 2922]]) {
    const radius = filterRadius(w, h)
    assert.equal(radius, 4)
    const tile = tileWindow(512, 512, 512, 512, w, h, radius)
    assert.deepEqual(tile, { left: 47, top: 47, bottom: 47, tw: 606, th: 606 })
    const edge = tileWindow(w - 512, h - 512, 512, 512, w, h, radius)
    assert.deepEqual(edge, { left: 47, top: 47, bottom: 0, tw: 559, th: 559 })
  }
  assert.equal(filterRadius(1920, 1080), 3)
  assert.equal(filterRadius(960, 540), 2)
})

test('the denoising margin spans all filter taps without extending past image edges', () => {
  for (const [width, height] of [[4096, 2922], [4096, 2896], [2160, 3840], [1080, 720]]) {
    const cols = Math.ceil(width / 1280), rows = Math.ceil(height / 1280)
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = Math.floor(width * i / cols), y = Math.floor(height * j / rows)
      const w = Math.floor(width * (i + 1) / cols) - x
      const h = Math.floor(height * (j + 1) / rows) - y
      const margin = 31
      const { left, top, bottom, tw, th } = tileWindow(x, y, w, h, width, height)
      assert.equal(x - left, Math.max(0, x - margin))
      assert.equal(y - top, Math.max(0, y - margin))
      assert.equal(x - left + tw, Math.min(width, x + w + margin))
      assert.equal(y - top + th, Math.min(height, y + h + margin))
      assert.equal(th - h - top, bottom)
    }
  }
})

test('switching gel and standard shots restores guides and outputs only the final pass', () => {
  const filter = createResolve()
  const target = { texture: {}, clone: () => ({ texture: {}, setSize() {}, dispose() {} }) }
  const ground = new MeshStandardMaterial()
  ground.userData.shadowReceiver = true
  const finish = new MeshStandardMaterial({ roughness: .48 })
  finish.userData.paintedHousing = true
  const rail = new MeshStandardMaterial({ metalness: .81, roughness: .26 })
  const mesh = { isMesh: true, material: ground }
  const sheet = { isMesh: true, name: 'A4_2', material: finish }
  const housing = { isMesh: true, material: finish }
  const metal = { isMesh: true, material: rail }
  const beam = { isMesh: true, material: new MeshStandardMaterial({ metalness: .53, roughness: .32 }) }
  const mirror = { isMesh: true, material: new MeshStandardMaterial({ metalness: .99, roughness: .105 }) }
  const textured = { isMesh: true, material: new MeshStandardMaterial({ metalness: .79, roughness: .24, vertexColors: true }) }
  const plate = { isMesh: true, name: 'MachinedPlate', material: rail }
  const tank = { isMesh: true, visible: true, material: { transmission: 1 } }
  const ruler = { isMesh: true, material: new MeshStandardMaterial({ name: 'Scale' }) }
  const panel = { isMesh: true, material: new MeshStandardMaterial() }
  panel.material.userData.panelInk = true
  const scene = { children: [mesh, tank, housing, sheet, metal, beam, mirror, textured, plate, ruler, panel] }
  const uniforms = { map: {} }
  const passes = [], guides = []
  let current = target
  const renderer = {
    capabilities: { maxSamples: 4 },
    getRenderTarget: () => current,
    setRenderTarget: buffer => { current = buffer },
    render() {
      assert.equal(current.samples, 4)
      guides.push(housing.material)
      const key = part => part.material.customProgramCacheKey()
      assert.notEqual(key(housing), key(metal))
      assert.notEqual(key(housing), key(mesh))
      assert.equal(key(beam), key(metal))
      // Printed panel ink and the plotter scale use the same detail pass,
      // including on the gel machine where paint needs stronger denoising.
      assert.equal(key(ruler), key(panel))
      assert.notEqual(key(panel), key(housing))
      assert.notEqual(key(panel), key(metal))
      assert.notEqual(key(panel), key(sheet))
      assert.notEqual(key(mirror), key(metal))
      assert.notEqual(key(textured), key(metal))
      if (guides.length === 2) {
        assert.equal(key(plate), key(mesh))
        assert.equal(key(sheet), key(mesh))
        assert.notEqual(key(sheet), key(housing))
        assert.notEqual(key(metal), key(housing))
        assert.notEqual(key(metal), key(mesh))
      }
      assert.equal(tank.visible, false)
    },
  }
  const quad = {
    material: { uniforms },
    render() {
      assert.notEqual(current?.texture, uniforms.map.value)
      assert.equal(uniforms.finalPass.value, current === null)
      passes.push(uniforms.stride.value)
    },
  }
  try {
    for (const bath of [true, false, true]) {
      filter.resolve(target, renderer, quad, scene, {}, 8, bath, bath ? 4 : 2)
      assert.equal(uniforms.filterRadius.value, bath ? 4 : 2)
      assert.deepEqual(passes.splice(0), [1, 2, 4, 8, 0])
      assert.equal(current, target)
      assert.equal(mesh.material, ground)
      assert.equal(sheet.material, finish)
      assert.equal(housing.material, finish)
      assert.equal(metal.material, rail)
      assert.equal(tank.visible, true)
    }
    assert.notEqual(guides[0].customProgramCacheKey(), guides[1].customProgramCacheKey())
    assert.equal(guides[0], guides[2])
  } finally {
    filter.dispose()
    ground.dispose()
    finish.dispose()
    rail.dispose()
    beam.material.dispose()
    mirror.material.dispose()
    textured.material.dispose()
    ruler.material.dispose()
    panel.material.dispose()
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

test('GPU waits release their fence on success, cancellation and context loss', async () => {
  const fence = {}
  let disposed = 0
  const gl = {
    TIMEOUT_EXPIRED: 1, WAIT_FAILED: 2, fenceSync: () => fence, flush() {},
    deleteSync(value) { assert.equal(value, fence); disposed++ },
  }
  const waits = [1, 0, 2]
  gl.clientWaitSync = () => waits.shift()
  await finishSample(gl)
  await assert.rejects(finishSample(gl), /graphics device/)
  await assert.rejects(finishSample(gl, AbortSignal.abort()), {name: 'AbortError'})
  assert.equal(disposed, 3)
})
