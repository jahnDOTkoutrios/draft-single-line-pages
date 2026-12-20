import { position } from '../animation/sequence.js?v=15'

// Keep the original timestamps so the cutter, pause point and tool changes
// stay registered. Split an active feed exactly where the dial was turned.
export function setCutDepth(clip, time, value) {
  const tip = position(clip, clip.write + time)
  const next = tip.index + 1
  const future = clip.points.slice(next)
  if (!future.some(p => p.ink)) return clip

  const points = clip.points.slice(0, next)
  if (tip.ink && tip.time > points.at(-1).time) points.push(tip)
  for (const point of future) {
    points.push(point.ink ? { ...point, h: -value / 100 } : point)
  }
  const shot = { ...clip.shot, cutDepth: value }
  return { ...clip, shot, points, cuts: undefined }
}
