import { filamentWidth } from './filament.js?v=2'

// All marks and material patterns use bed coordinates. A scrub or an export
// repeats exactly the deposits that appeared under the moving tool.
export function prepareMarks(clip, penAt) {
  const scale = Math.min(1, (clip.scale || 0.00042) / 0.00042)
  const dots = []
  if (clip.machine === 'printer') {
    for (let i = 1; i < clip.points.length; i++) {
      const b = clip.points[i],
        a = clip.points[i - 1]
      if (!b.ink || b.layer) continue
      const w = filamentWidth(clip, penAt(clip, b.time).tool)
      dots.push({
        type: 'shade',
        a,
        b,
        x: b.x,
        z: b.z,
        time: b.time,
        w,
        r: w + Math.hypot(a.x - b.x, a.z - b.z),
      })
    }
    return dots
  }
  for (const row of clip.rows)
    for (const [i, { hit: b }] of row.entries()) {
      const { tool, color } = penAt(clip, b.time)
      const a = i ? row[i - 1].hit : b
      const len = Math.hypot(a.x - b.x, a.z - b.z)
      const w =
        (tool === 'Fine' ? 0.006 : tool === 'Chain' ? 0.009 : tool === 'Satin' ? 0.013 : 0.011) * scale
      dots.push({
        type: 'thread',
        a,
        b,
        len,
        x: (a.x + b.x) / 2,
        z: (a.z + b.z) / 2,
        r: len / 2 + 0.065 * scale,
        time: b.time,
        w,
        tool,
        color,
      })
    }
  return dots
}
function line(ctx, x, z, xx, zz, w, style) {
  ctx.strokeStyle = style
  ctx.lineWidth = w
  ctx.beginPath()
  ctx.moveTo(x, z)
  ctx.lineTo(xx, zz)
  ctx.stroke()
}
function disk(ctx, x, z, r, style) {
  ctx.fillStyle = style
  ctx.beginPath()
  ctx.arc(x, z, r, 0, Math.PI * 2)
  ctx.fill()
}
export function markSurface(ctx, width, depth, machine, region) {
  const x0 = region ? region.x - region.size / 2 : -width / 2,
    x1 = region ? region.x + region.size / 2 : width / 2
  const z0 = region ? region.z - region.size / 2 : -depth / 2,
    z1 = region ? region.z + region.size / 2 : depth / 2
  const fabric = machine === 'sewing'
  ctx.fillStyle = fabric ? '#f4f4f1' : '#f2f5f6'
  ctx.fillRect(-width, -depth, width * 2, depth * 2)
  const pitch = fabric ? 0.006 : 0.1
  for (let axis = 0; axis < 2; axis++) {
    const l = axis ? x0 : z0,
      h = axis ? x1 : z1
    for (let i = Math.floor(l / pitch); i < h / pitch + 1; i++) {
      const v = i * pitch
      const color = fabric ? (i % 2 ? '#6069732b' : '#4349531d') : i % 5 ? '#60788042' : '#60788066'
      const w = fabric ? 0.0018 : i % 5 ? 0.0017 : 0.0025
      if (axis) line(ctx, v, z0, v, z1, w, color)
      else line(ctx, x0, v, x1, v, w, color)
    }
  }
  if (!fabric)
    for (let i = Math.floor(x0 * 2); i <= x1 * 2; i++)
      for (let j = Math.floor(z0 * 2); j <= z1 * 2; j++) disk(ctx, i / 2, j / 2, 0.006, '#8a949e')
}
function stitch(ctx, { a, b, len, w, color, tool }) {
  ctx.save()
  ctx.translate(a.x, a.z)
  ctx.rotate(Math.atan2(b.z - a.z, b.x - a.x))
  disk(ctx, len, 0, w * 0.76, '#685e4caa')
  if (!len) {
    ctx.restore()
    return
  }
  const chain = tool === 'Chain',
    satin = tool === 'Satin',
    gap = tool === 'Running' || tool === 'Fine'
  const start = gap ? len * 0.18 : 0
  ctx.lineCap = 'round'
  function strand(y, thick) {
    for (const [off, k, style] of [
      [0.22, 1.3, '#30251348'],
      [0, 1.04, color],
      [0.31, 0.32, '#14082250'],
      [-0.2, 0.24, '#ffffff82'],
    ]) {
      ctx.lineWidth = thick * k
      ctx.strokeStyle = style
      ctx.beginPath()
      if (chain) ctx.ellipse(len * 0.56, y + off * thick, len * 0.65, w * 1.29, 0, 0, Math.PI * 2)
      else {
        ctx.moveTo(start, y + off * thick)
        ctx.lineTo(len, y + off * thick)
      }
      ctx.stroke()
    }
  }
  if (satin) {
    for (let j = -2; j <= 2; j++) strand(j * w * 0.49, w * 0.62)
  } else strand(0, w)
  if (!chain && !satin)
    for (let i = start + w * 0.45; i < len; i += w * 0.69)
      line(ctx, i - w * 0.18, -w * 0.31, i + w * 0.21, w * 0.3, w * 0.115, '#ffffff68')
  ctx.restore()
}
export function drawMark(ctx, d) {
  if (d.type === 'thread') stitch(ctx, d)
  else {
    ctx.lineCap = 'round'
    line(
      ctx,
      d.a.x + d.w * 0.12,
      d.a.z + d.w * 0.19,
      d.x + d.w * 0.12,
      d.z + d.w * 0.19,
      d.w * 1.07,
      '#2731440b',
    )
  }
}
