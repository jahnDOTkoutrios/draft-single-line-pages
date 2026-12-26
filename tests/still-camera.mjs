import test from 'node:test'
import assert from 'node:assert/strict'
import { imageBox, moveStill, stillCamera, zoomStill } from '../assets/still-camera.js'
import { paperRenderer } from '../animation/sequence.js'

const surface = { camera: 'Overhead', surfaceOnly: true, yaw: 0, tilt: 90, zoom: 100 }
const start = { yaw: 20, tilt: 45, zoom: 100 }

test('dragging orbits, Shift pans, and neither edits the live camera', () => {
  const angle = moveStill(start, 100, 50, 800, 400)
  assert.deepEqual(angle, { yaw: -34.5, tilt: 72.25, zoom: 100 })
  assert.deepEqual(moveStill(angle, 100, 50, 800, 400, true), { ...angle, panX: -.125, panY: .125 })
  assert.deepEqual(start, { yaw: 20, tilt: 45, zoom: 100 })
  const mount = moveStill({ ...start, camera: 'Pen mount' }, 2000, 2000, 800, 400)
  assert.deepEqual([mount.yaw, mount.tilt], [-70, 40])
})

test('letterboxing does not affect cursor-anchored zoom', () => {
  const rect = { left: 40, top: 20, width: 800, height: 300 }
  const box = imageBox(rect, { width: 1200, height: 600 })
  assert.deepEqual(box, { width: 600, height: 300, cx: 440, cy: 170 })
  const zoom = zoomStill(start, 2, .25, -.125)
  assert.deepEqual(zoom, { ...start, zoom: 200, panX: .25, panY: -.125 })
  assert.deepEqual(zoomStill(zoom, .5, .25, -.125), { ...start, panX: 0, panY: 0 })
})

test('a Surface crop never exposes the space beyond the sheet', () => {
  assert.equal(zoomStill(surface, .5), surface)
  assert.equal(moveStill(surface, 10, 15, 100, 100), surface)
  const cropped = moveStill(zoomStill(surface, 4), 500, 500, 100, 100)
  assert.deepEqual([cropped.panX, cropped.panY], [-1.5, 1.5])
  const full = zoomStill(cropped, .1, -.4, -.2)
  assert.equal(full.zoom, 100)
  assert(full.panX === 0 && full.panY === 0)
})

test('Surface rerenders original paths with the same scale and pan at both resolutions', () => {
  const crop = { ...surface, zoom: 200, panX: .125, panY: -.25 }
  const timeline = { bed: { width: 4, depth: 2 }, clips: [{ machine: 'plotter', layerStart: 0, dabs: [] }] }
  for (const w of [1280, 4096]) {
    let transform
    const context = {
      setTransform(...args) { transform = args },
      fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, save() {}, restore() {},
    }
    const paper = { getContext: () => context }
    paperRenderer(paper, w, 'srgb', crop)(timeline, 0, { time: 0 })
    assert.deepEqual(transform, [w / 2, 0, 0, w / 2, w * .375, w * .125])
  }
})

test('trackpad pinch, wheel and drag do not cycle the view, taps do, and closing removes listeners', () => {
  let view = start, clicks = 0
  const screen = new EventTarget()
  screen.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 320 })
  screen.setPointerCapture = () => {}
  const session = new AbortController()
  stillCamera(screen, session.signal, {
    current: () => view, frame: () => ({ width: 1280, height: 640 }),
    change: next => { view = next }, cycle: () => clicks++, reset: () => { view = start },
  })
  const send = (type, fields) => screen.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), {
    button: 0, detail: 1, pointerId: 1, clientX: 320, clientY: 160, ...fields,
  }))
  assert.equal(send('wheel', { deltaX: 0, deltaY: -40, ctrlKey: true }), false)
  assert(view.zoom > 100)
  send('keydown', { key: '0' })
  send('gesturestart')
  send('gesturechange', { scale: 1.5 })
  send('gestureend')
  assert.equal(view.zoom, 150)
  send('pointerdown')
  send('pointermove', { clientX: 440 })
  send('pointerup')
  send('click')
  assert.notEqual(view.yaw, start.yaw)
  assert.equal(clicks, 0)
  send('pointerdown')
  send('pointerup')
  send('click')
  assert.equal(clicks, 1)
  session.abort()
  send('click')
  assert.equal(clicks, 1)
})
