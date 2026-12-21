const worldViews = new Set(['Studio', 'Overhead', 'Low angle'])
const views = new Set([...worldViews, 'Follow pen', 'Pen mount'])
const easings = new Set(['smooth', 'linear', 'in', 'out', 'cut'])
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export function pose({ camera, yaw, tilt, zoom }) {
  const mounted = camera === 'Pen mount'
  return {
    camera,
    yaw: clamp(yaw, mounted ? -70 : -180, mounted ? 70 : 180),
    tilt: clamp(tilt, 5, mounted ? 40 : 90),
    zoom: clamp(zoom, 25, 600),
  }
}

// Normalize once for import or editing. A replacement at the same time wins.
export function cleanKeys(raw) {
  if (!Array.isArray(raw)) return []
  const keys = new Map()
  for (const key of raw) {
    if (!views.has(key?.camera) || ![key.at, key.yaw, key.tilt, key.zoom].every(Number.isFinite)) continue
    const at = clamp(key.at, 0, 1)
    if (keys.size >= 100 && !keys.has(at)) continue
    const ease = easings.has(key.ease) ? key.ease : 'smooth'
    const boundary = key.scene === true ? { scene: true, paper: key.paper === true } : {}
    keys.set(at, { at, ...pose(key), ease, ...boundary })
  }
  return [...keys.values()].sort((a, b) => a.at - b.at)
}

// The shot itself owns frame zero. Older projects could also contain a
// key at zero or switch between fixed, tracking and mounted cameras mid-shot.
export function importKeys(shot, raw) {
  const keys = cleanKeys(raw)
  if (keys[0]?.at === 0) Object.assign(shot, pose(keys.shift()))
  let camera = shot.camera
  for (const key of keys) {
    if (camera !== key.camera && !(worldViews.has(camera) && worldViews.has(key.camera))) {
      if (!key.scene) key.paper = shot.paper
      key.scene = true
    }
    if (key.scene) camera = key.camera
  }
  return keys
}

// Frame numbers include the implicit first frame. Keep the shot-relative
// times on disk so retiming the drawing also retimes every camera move.
export function cameraScenes(shot) {
  const scenes = [{ start: shot, at: 0, end: 1, first: 0, keys: [] }]
  shot.keys.forEach((key, index) => {
    const current = scenes.at(-1)
    if (key.scene) {
      current.end = key.at
      scenes.push({ start: key, at: key.at, end: 1, first: index + 1, keys: [] })
    } else current.keys.push(key)
  })
  return scenes
}

// Change the view once for the scene, preserving relative camera motion.
export function changeView(scene, next) {
  const base = scene.start
  for (const key of scene.keys) {
    Object.assign(key, pose({
      camera: next.camera,
      yaw: next.yaw + key.yaw - base.yaw,
      tilt: next.tilt + key.tilt - base.tilt,
      zoom: next.zoom * key.zoom / base.zoom,
    }))
  }
  Object.assign(base, pose(next))
}

// Sample sorted keys in shot-relative time, including pre-roll and hold.
export function poseAt(shot, fraction) {
  const time = Number.isFinite(fraction) ? clamp(fraction, 0, 1) : 0
  let from = shot
  let start = 0
  for (const key of shot.keys ?? []) {
    // Time can lose precision when converting a global playhead back to a fraction.
    if (time + 1e-9 >= key.at) {
      from = key
      start = key.at
      continue
    }

    const sameRig = from.camera === key.camera || (worldViews.has(from.camera) && worldViews.has(key.camera))
    if (key.scene || !sameRig || key.ease === 'cut' || time <= start) return pose(from)

    const progress = (time - start) / (key.at - start)
    let t = progress
    if (key.ease === 'in') t = progress ** 2
    else if (key.ease === 'out') t = 1 - (1 - progress) ** 2
    else if (key.ease !== 'linear') t = progress * progress * (3 - 2 * progress)
    const initial = pose(from)
    const target = pose(key)
    let turn = target.yaw - initial.yaw
    if (Math.abs(turn) > 180) turn -= Math.sign(turn) * 360
    let yaw = initial.yaw + turn * t
    if (Math.abs(yaw) > 180) yaw -= Math.sign(yaw) * 360
    return {
      camera: initial.camera,
      yaw,
      tilt: initial.tilt + (target.tilt - initial.tilt) * t,
      zoom: initial.zoom + (target.zoom - initial.zoom) * t,
    }
  }
  return pose(from)
}

// Blend the two tool views independently so an interrupted move can turn
// toward any stop while the focus continues to track the live tool.
export function interpolateView(from, target, fraction) {
  const t = fraction * fraction * (3 - 2 * fraction)
  const mix = (a, b) => a + (b - a) * t
  const turn = ((target.yaw - from.yaw) % 360 + 540) % 360 - 180
  const mounted = mix(from.mounted ?? Number(from.camera === 'Pen mount'), Number(target.camera === 'Pen mount'))
  return {
    yaw: from.yaw + turn * t, tilt: mix(from.tilt, target.tilt), zoom: mix(from.zoom, target.zoom),
    panX: mix(from.panX ?? 0, target.panX ?? 0), panY: mix(from.panY ?? 0, target.panY ?? 0),
    follow: mix(from.follow ?? Number(from.camera === 'Follow pen'), Number(target.camera === 'Follow pen')),
    mounted,
    camera: mounted > 0.001 ? 'Pen mount' : undefined,
  }
}

// Overhead drags translate in screen space. Other views orbit their own pivot.
export function dragView(view, dx, dy, width, height, visibleHeight = height) {
  if (view.camera === 'Overhead') return {
    panX: clamp((view.panX ?? 0) - dx / width, -0.45, 0.45),
    panY: clamp((view.panY ?? 0) + dy / height, -0.45, 0.45),
  }
  const mounted = view.camera === 'Pen mount'
  const k = (mounted ? 85 : 218) / Math.min(width, visibleHeight)
  const yaw = view.yaw - dx * k
  return {
    yaw: mounted ? clamp(yaw, -70, 70) : ((yaw % 360 + 540) % 360) - 180,
    tilt: clamp(view.tilt + dy * k, 5, mounted ? 40 : 90),
  }
}

// A move belongs to the incoming shot. Stop before its first explicit key.
export function shotTransition(previous, section, fraction) {
  if (!previous || !section.shot.transition) return null
  const shot = section.shot
  const end = Math.min(shot.transition / (section.end - section.start), shot.keys[0]?.at ?? 1)
  if (fraction >= end) return null
  const from = poseAt(previous.shot, 1)
  const paper = previous.shot.keys.findLast(key => key.scene)?.paper ?? previous.shot.paper
  const target = poseAt(shot, fraction)
  const progress = fraction / end
  const t = progress * progress * (3 - 2 * progress)
  return {
    ...interpolateView(from, target, progress),
    paper: Number(!!paper) * (1 - t) + Number(!!shot.paper) * t,
    fromCamera: from.camera,
    remaining: 1 - t,
  }
}
