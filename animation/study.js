import { importKeys } from './keyframes.js?v=2'
import { compile, ratios, clamp } from './sequence.js?v=6'

// Match cuts on a single specimen. Change tools on the lifts, including
// the second pass of the print. Fit the tempo after measuring the strokes.
export function study(ratio = '16:9') {
  const [w, h] = ratios[ratio],
    tall = w < h
  const artwork = tall ? '↓\n8\n↑' : '→8←'
  const project = {
    story: 'machines',
    ratio,
    bed: 'Auto',
    quality: 'high',
    width: 420,
    depth: 300,
    shots: [],
  }
  const black = '#171920',
    blue = '#005fff',
    red = '#f93732',
    green = '#00896a',
    violet = '#9e55f6'
  const specifications = [
    ['plotter', 'Marker', 'Jumbo', blue, red, 19],
    ['drill', 'Ball nose', 'Face mill', black, blue, -22],
    ['printer', '0.8 mm', '1.2 mm', violet, red, 25],
    ['sewing', 'Chain', 'Satin', green, blue, -15],
  ]
  const key = (at, camera, yaw, tilt, zoom, ease = 'smooth') => ({ at, camera, yaw, tilt, zoom, ease })
  for (const [machine, tool, emphasis, color, accent, yaw] of specifications) {
    const layers = machine === 'printer' ? 2 : 1
    const shot = {
      machine,
      text: artwork,
      tool,
      color,
      size: tall ? 88 : 86,
      x: 50,
      y: 50,
      alternate: '',
      speed: 1,
      delay: 0.12,
      hold: 0.78,
      fresh: project.shots.length > 0,
      paper: false,
      park: true,
      camera: 'Studio',
      yaw,
      tilt: 39,
      zoom: 103,
      changes: [],
      keys: [
        key(0.18, 'Studio', yaw * 0.62, 50, 123),
        key(machine === 'printer' ? 0.31 : 0.19, 'Follow pen', -yaw, 46, 142, 'cut'),
        key(machine === 'printer' ? 0.195 : 0.36, 'Pen mount', yaw, 24, tall ? 77 : 86, 'cut'),
        key(machine === 'printer' ? 0.305 : 0.58, 'Pen mount', yaw * 0.38, 32, tall ? 86 : 100),
        key(0.59, 'Studio', -yaw * 0.8, 54, 154, 'cut'),
        key(0.84, 'Overhead', 0, 90, tall ? 160 : w / h > 1.4 ? 174 : 149),
      ].sort((a, b) => a.at - b.at),
    }
    if (machine === 'printer') shot.layers = layers
    if (machine === 'drill') shot.cutDepth = 2.1
    if (machine === 'sewing') shot.stitchPitch = 3.1
    project.shots.push(shot)
  }
  for (const clip of compile(project).clips) {
    const { machine, shot, base } = clip
    shot.speed = clamp(base / 4.55, 0.1, 10)
    const [, tool, emphasis, color, accent] = specifications.find((s) => s[0] === machine)
    const strokes = clip.rows.length
      ? clip.rows.map((row) => row[0].hit)
      : clip.points.filter((p, i, all) => p.ink && !all[i - 1].ink)
    for (let i = 0; i < strokes.length; i += 2) {
      if (i === 0) continue
      const center = i % 6 === 2
      shot.changes.push({
        at: Math.max(0, (strokes[i].time - (machine === 'drill' ? 0.15 : 0.025)) / base),
        tool: center ? emphasis : tool,
        color: center ? accent : color,
      })
    }
  }
  for (const shot of project.shots) shot.keys = importKeys(shot, shot.keys)
  return project
}

// Work from the same datum on all three passes. The ball end slides
// through the slots in the second pass without recreating their floors.
export function crossCuts(ratio = '16:9') {
  const [w, h] = ratios[ratio]
  const fit = Math.min(1, w / h / 1.32)
  const view = (at, yaw, tilt, zoom, camera = 'Studio', ease = 'smooth') => ({
    at,
    camera,
    yaw,
    tilt,
    zoom: camera === 'Pen mount' ? zoom : Math.round(zoom * fit),
    ease,
  })
  const pass = (text, size, tool, cutDepth, poses, i) => ({
    machine: 'drill',
    text,
    size,
    x: 50,
    y: 50,
    alternate: '',
    color: '#171920',
    tool,
    cutDepth,
    speed: 1,
    delay: i ? 0 : 0.16,
    hold: i === 2 ? 1.12 : 0.17,
    fresh: !i,
    park: i === 2,
    paper: true,
    changes: [],
    camera: poses[0].camera,
    yaw: poses[0].yaw,
    tilt: poses[0].tilt,
    zoom: poses[0].zoom,
    keys: poses.slice(1),
  })
  const project = {
    ratio,
    quality: 'high',
    bed: 'A4',
    width: 420,
    depth: 300,
    story: 'cross-cuts',
    shots: [
      pass(
        '#',
        36,
        'Face mill',
        1.3,
        [
          view(0, -21, 38, 61),
          view(0.36, 6, 46, 156),
          view(0.46, 20, 29, 100, 'Pen mount', 'cut'),
          view(0.87, 4, 36, 117, 'Pen mount'),
          view(0.89, 0, 90, 168, 'Overhead', 'cut'),
        ],
        0,
      ),
      pass(
        'Ø',
        50,
        'End mill',
        2.5,
        [
          view(0, 0, 90, 168, 'Overhead'),
          view(0.48, -16, 48, 202),
          view(0.52, -23, 34, 114, 'Pen mount', 'cut'),
          view(0.92, -7, 22, 126, 'Pen mount'),
          view(0.94, -23, 32, 214, 'Studio', 'cut'),
        ],
        1,
      ),
      pass(
        '×',
        55,
        'Ball nose',
        0.9,
        [view(0, -23, 32, 214), view(0.38, -6, 37, 206), view(0.78, 18, 40, 224), view(1, 25, 32, 216)],
        2,
      ),
    ],
  }
  for (const [i, c] of compile(project).clips.entries()) c.shot.speed = c.base / [3.1, 3.35, 2.1][i]
  for (const shot of project.shots) shot.keys = importKeys(shot, shot.keys)
  return project
}
