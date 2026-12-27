import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, OrthographicCamera } from '../animation/vendor.js'
import { machineEntrance, machineExit } from '../assets/assembly.js'
import { slideBatches } from '../assets/assembly-batches.js'

const target = { yaw: 20, tilt: 45, zoom: 100, viewport: { height: .8, center: .5 } }

test('an early machine selection or export finishes the current entrance on its original clock', async () => {
  const arrival = machineEntrance()
  let finish
  const finished = new Promise(resolve => { finish = resolve })
  const playing = arrival.play({
    animate(_, { duration }) {
      return { currentTime: 100, finished, finish() { this.currentTime = duration; finish() } }
    },
  })
  assert.notEqual(arrival.view(target).zoom, target.zoom)
  assert.equal(arrival.finish(), playing)
  await playing
  assert.equal(arrival.view(target).zoom, target.zoom)
})

function sequence(leaving = false) {
  const motion = leaving ? machineExit() : machineEntrance()
  const clock = { currentTime: 0, finished: Promise.resolve() }
  let duration
  motion.play({ animate(_, options) { duration = options.duration; return clock } })
  return {
    duration,
    draw: motion.draw,
    gelLevel: motion.gelLevel,
    at(fraction, view = target) {
      clock.currentTime = fraction * duration
      return motion.view(view)
    },
  }
}

test('gel travels empty and fills and drains on the same reversible parts clock', () => {
  const arrival = sequence(), exit = sequence(true)
  let previous = 0
  for (let i = 0; i <= 100; i++) {
    const t = i / 100
    arrival.at(t)
    exit.at(1 - t)
    const level = arrival.gelLevel()
    assert.ok(level >= previous && level <= 1)
    assert.ok(Math.abs(level - exit.gelLevel()) < 1e-10)
    assert.equal(arrival.gelLevel(0), 0)
    assert.ok(Math.abs(arrival.gelLevel(.4) - level * .4) < 1e-10)
    if (t <= .42) assert.equal(level, 0)
    if (t === .7) assert.ok(level > .4 && level < .6)
    if (t >= .98) assert.equal(level, 1)
    previous = level
  }
})

test('plotter rails seat first, then the carriage and finally the pen, without moving the paper', () => {
  const model = new Group()
  const track = new Group(), carriage = new Group(), pen = new Group(), paper = new Group()
  track.name = 'Track'
  track.position.x = -2
  model.add(track, carriage, pen, paper)
  const parts = { moving: [{ part: carriage, head: true }], pen }
  const entrance = sequence()
  function pose(t) {
    entrance.at(t)
    let heights
    entrance.draw('plotter', model, parts, () => {
      assert.equal(paper.position.length(), 0)
      heights = [track, carriage, pen].map(part => part.position.y)
    })
    assert.equal(track.position.x, -2)
    assert.equal(pen.position.y, 0)
    return heights.map(y => y > 0)
  }
  assert.deepEqual(pose(0), [true, true, true])
  assert.deepEqual(pose(.65), [false, true, true])
  assert.deepEqual(pose(.85), [false, false, true])
  assert.deepEqual(pose(1), [false, false, false])
})

test('the fully opaque parts clear opposite edges on portrait and landscape screens', () => {
  const model = new Group(), rail = new Group(), pen = new Group(), paper = new Group()
  rail.name = 'Track'
  rail.position.x = -2
  model.add(rail, pen, paper)
  for (const [w, h] of [[10, 6], [6, 14]]) {
    const camera = new OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2)
    for (const leaving of [false, true]) {
      const motion = sequence(leaving)
      const pose = motion.at(leaving ? 1 : 0)
      camera.rotation.set(-pose.tilt * Math.PI / 180, pose.yaw * Math.PI / 180, 0, 'YXZ')
      camera.position.set(0, 0, 0)
      camera.translateY(pose.panY * h)
      camera.translateZ(12)
      camera.updateMatrixWorld()
      const screen = node => node.position.clone().project(camera)
      motion.draw('plotter', model, { moving: [], pen }, () => {
        assert.ok(screen(paper).y < -1)
        assert.ok(screen(pen).y > 1)
        assert.ok(screen(rail).x < -1)
      }, camera)
      assert.equal(rail.position.x, -2)
      assert.equal(pen.position.length(), 0)
    }
  }
})

test('the bed, left rail, right rail and pen cross the frame in order and retrace on exit', () => {
  const model = new Group(), pen = new Group(), left = new Group(), right = new Group()
  left.name = 'Track'
  right.name = 'Track001'
  left.position.x = -2
  right.position.x = 2
  model.add(pen, left, right)
  const parts = { moving: [], pen }
  const camera = new OrthographicCamera(-5, 5, 3, -3)
  const enter = sequence(), leave = sequence(true)
  function sample(motion, t) {
    const pose = motion.at(t)
    let locations
    motion.draw('plotter', model, parts, () => {
      const toolY = pen.position.y - pose.panY * (camera.top - camera.bottom)
      locations = [pose.panY, -left.position.x, right.position.x, toolY]
    }, camera)
    return locations
  }
  // At one quarter of the entrance the bed is almost in place. Compare
  // the remaining fraction of each path independently of its length.
  const start = sample(enter, 0), end = sample(enter, .35)
  const mid = sample(enter, .25)
  const [bed, first, second, tool] = mid.map((x, i) => (x - end[i]) / (start[i] - end[i]))
  assert.ok(bed < first && first < second && second < tool)
  assert.ok(first < .03 && second > .05 && tool > .15)
  assert.deepEqual(sample(leave, .75), mid)
})

test('returning to the terminal reverses an entrance in place without dimming the stage', () => {
  const motion = machineEntrance(), clock = { currentTime: 600, playbackRate: 1 }
  motion.play({ animate(frames) {
    assert.ok(frames.every(frame => frame.opacity === 1))
    return clock
  } })
  const interrupted = motion.view(target)
  motion.setVisible(false)
  assert.ok(clock.playbackRate < -1)
  assert.deepEqual(motion.view(target), interrupted)
  motion.setVisible(true)
  assert.equal(clock.playbackRate, 1)
})

test('disassembly retraces the parts and camera movement on a faster clock', () => {
  const model = new Group()
  const track = new Group(), carriage = new Group(), pen = new Group()
  track.name = 'Track'
  track.position.x = -2
  model.add(track, carriage, pen)
  const parts = { moving: [{ part: carriage, head: true }], pen }
  const enter = sequence(), leave = sequence(true)
  assert.ok(leave.duration < enter.duration)
  function sample(motion, t) {
    const view = motion.at(t, { ...target, mounted: 1 })
    let positions
    motion.draw('plotter', model, parts, () => {
      positions = model.children.map(node => node.position.toArray())
    })
    return { view, positions }
  }
  for (const t of [0, .125, .25, .5, .75, .875, 1]) {
    assert.deepEqual(sample(leave, t), sample(enter, 1 - t))
  }
})

test('the plotter separates the pen sections and guide rods, then restores the paused pose', () => {
  const model = new Group(), pen = new Group(), nib = new Group(), cap = new Group()
  const guide = new Group(), beam = new Group()
  guide.name = 'X_guide'
  beam.name = 'Crossbar'
  pen.position.x = 1.3
  nib.position.y = .04
  cap.position.y = 1.06
  pen.add(nib, cap)
  model.add(guide, beam, pen)
  const parts = { moving: [{ part: guide }, { part: beam }], pen }
  const leave = sequence(true)
  leave.at(.9)
  leave.draw('plotter', model, parts, () => {
    assert.ok(nib.position.y < .04)
    assert.ok(cap.position.y > 1.06)
    assert.ok(pen.position.y > 0)
    assert.ok(guide.position.z > beam.position.z)
  })
  assert.deepEqual(pen.position.toArray(), [1.3, 0, 0])
  assert.equal(nib.position.y, .04)
  assert.equal(cap.position.y, 1.06)
  assert.equal(guide.position.z, 0)
  assert.equal(beam.position.z, 0)
})

test('a lightmap arriving mid-switch keeps split vertices with their original part', () => {
  const group = new Group(), mesh = new Mesh(), parts = {}
  group.add(mesh)
  mesh.userData.assemblyRanges = [['bearing', 0, 1]]
  let shift
  const move = slideBatches([group], parts, nodes => { shift = nodes[0].position })
  move('bearing')
  function check(source) {
    const geometry = new BufferGeometry()
    const indices = source ?? [0, 1]
    const rest = indices.flatMap(i => [i, 2, 3])
    const position = new Float32BufferAttribute(rest, 3)
    geometry.setAttribute('position', position)
    geometry.userData.assemblySource = source
    mesh.geometry = geometry
    shift.set(0, 1, 0)
    parts.syncAssembly()
    assert.deepEqual([...position.array], indices.flatMap(i => [i, i === 0 ? 3 : 2, 3]))
    assert.equal(mesh.frustumCulled, false)
    shift.set(0, 0, 0)
    parts.syncAssembly()
    assert.deepEqual([...position.array], rest)
    assert.equal(mesh.frustumCulled, true)
  }
  check()
  check([1, 0, 0])
})

test('the printer feed follows the temporary pose and resets even if rendering fails', () => {
  const model = new Group()
  const parts = { panel: new Group(), portal: new Group(), bridge: new Group(),
    shoe: new Group(), spool: new Group(), head: new Group() }
  const feed = []
  parts.connectFeed = () => feed.push(parts.head.position.y)
  const entrance = sequence()
  entrance.at(.4)
  parts.head.position.y = 2
  assert.throws(() => entrance.draw('printer', model, parts, () => {
    assert.ok(feed[0] > 2)
    throw Error('draw interrupted')
  }), /draw interrupted/)
  assert.equal(parts.head.position.y, 2)
  assert.equal(feed.at(-1), 2)
  parts.head.position.y = 3
  entrance.draw('printer', model, parts, () => {})
  assert.equal(feed.at(-1), 3)
})

test('a close-up starts wide and returns to the exact live camera, even mid-transition', () => {
  const entrance = sequence()
  for (const [follow, mounted] of [[1, 0], [0, 1], [.25, .75]]) {
    const camera = { ...target, follow, mounted, zoom: 152 }
    const wide = entrance.at(.5, camera)
    assert.ok(wide.zoom < 100)
    assert.equal(wide.follow + wide.mounted, 0)
    const end = entrance.at(1, camera)
    for (const key of Object.keys(camera)) assert.equal(end[key], camera[key])
  }
})
