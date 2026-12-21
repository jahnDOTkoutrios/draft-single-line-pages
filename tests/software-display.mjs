import test from 'node:test'
import assert from 'node:assert/strict'
import { softwareRenderer } from '../animation/software.js'
import { Color, Group, Mesh, MeshStandardMaterial, OrthographicCamera, PlaneGeometry } from '../animation/vendor.js'

// Record canvas resets and raster sizes without allocating a 4K framebuffer.
function display(t, coarse = false) {
  const sizes = [], draws = [], writes = []
  let resets = 0
  function makeCanvas() {
    const canvas = {
      set width(v) { this.w = v; resets++ },
      get width() { return this.w },
      set height(v) { this.h = v; resets++ },
      get height() { return this.h },
      getContext: () => ctx,
    }
    const gradient = () => ({ addColorStop() {} })
    const ctx = {
      createImageData(width, height) {
        sizes.push([width, height])
        return { width, height, data: new Uint8ClampedArray(4) }
      },
      putImageData(pixels) { writes.push([canvas, pixels]) },
      drawImage(...args) { draws.push(args) },
      createLinearGradient: gradient, createRadialGradient: gradient,
      fillRect() {}, save() {}, restore() {}, translate() {}, scale() {}, rotate() {},
    }
    return canvas
  }
  globalThis.document = { createElement: makeCanvas }
  globalThis.matchMedia = () => ({ matches: coarse })
  t.after(() => {
    delete globalThis.document
    delete globalThis.matchMedia
  })
  const canvas = makeCanvas(), paper = makeCanvas()
  const renderer = softwareRenderer(canvas, paper)
  const scene = new Group(), holder = new Group()
  holder.name = 'Workhead'
  scene.add(holder)
  const camera = new OrthographicCamera(-1, 1, 1, -1, .01, 60)
  return { ...renderer, scene, camera, canvas, paper, sizes, writes, draws, resets: () => resets }
}

test('moving fallback keeps desktop detail and reuses raster buffers at a stable size', t => {
  const view = display(t)
  // The original 1570 × 1183 CSS pixel viewport at 2x after caller sizing.
  for (let frame = 0; frame < 3; frame++) {
    view.setSize(1313, 990, true, 'draft')
    view.render(view.scene, view.camera)
  }
  assert.deepEqual(view.sizes, [[1313, 990]])
  assert.equal(view.resets(), 2)
  assert.equal(view.writes.at(-1)[0], view.canvas)
  assert.equal(view.writes.at(-1)[1], view.writes[0][1])
})

test('touch playback limits CPU raster cost and restores the full canvas on pause', t => {
  const view = display(t, true)
  for (let frame = 0; frame < 3; frame++) {
    view.setSize(780, 1688, true, 'draft')
    view.render(view.scene, view.camera)
  }
  const [[w, h]] = view.sizes
  assert.ok(w >= 390 && h >= 844 && w * h < 451000)
  assert.equal(view.sizes.length, 1)
  assert.equal(view.resets(), 4)
  assert.deepEqual(view.draws.at(-1).slice(1), [0, 0, 780, 1688])
  view.setSize(780, 1688, false, 'draft')
  view.render(view.scene, view.camera)
  assert.deepEqual(view.sizes.at(-1), [780, 1688])
  assert.equal(view.writes.at(-1)[0], view.canvas)
})

test('moving ink samples between adjacent texels instead of snapping to one colour', t => {
  const { scene, camera, paper, render, setSize, writes } = display(t)
  paper.width = 2
  paper.height = 1
  paper.getContext().getImageData = () => ({ data: new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 255]) })
  const page = new Group()
  page.name = 'A4'
  const sheet = new Mesh(new PlaneGeometry(2, 2), new MeshStandardMaterial())
  sheet.name = 'A4_2'
  sheet.material.map = { image: paper }
  page.add(sheet)
  scene.add(page)
  camera.position.z = 2
  setSize(1, 1, true, 'draft')
  render(scene, camera, null, true)
  const [red, , blue] = writes[0][1].data
  assert.equal(red, blue)
  assert.ok(Math.abs(red - 128) < 2)
})

test('stills retain supersampling, native 4K and requested output dimensions', t => {
  const view = display(t)
  for (const quality of ['high', 'ultra', 'draft']) view.setSize(320, 180, false, quality)
  assert.deepEqual(view.sizes, [[640, 360], [960, 540], [320, 180]])
  view.setSize(4096, 2896, false, 'ultra')
  assert.deepEqual(view.sizes.at(-1), [4096, 2896])
  assert.deepEqual([view.canvas.width, view.canvas.height], [4096, 2896])
})

test('overhead plotter reuses cached layers and leaves the angled raster intact', t => {
  const view = display(t)
  const { scene, camera, paper } = view
  scene.userData.machine = 'plotter'
  const page = new Group(), nib = new Group(), barrel = new Group()
  page.name = 'A4'
  nib.name = 'Steel_nib'
  barrel.name = 'Barrel'
  barrel.material = { color: new Color() }
  scene.add(page)
  scene.getObjectByName('Workhead').add(nib, barrel)
  view.setSize(2048, 1536, true)
  view.render(scene, camera)
  const original = view.writes.at(-1)[1]
  camera.rotation.x = -Math.PI / 2
  view.render(scene, camera)
  const resets = view.resets()
  view.setSize(2048, 1536, true)
  view.render(scene, camera)
  assert.equal(view.draws.filter(([source]) => source === paper).length, 2)
  assert.equal(view.sizes.length, 5)
  camera.rotation.x = 0
  view.render(scene, camera)
  assert.equal(view.resets(), resets)
  assert.equal(view.writes.at(-1)[1], original)
})
