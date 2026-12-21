// Keep the raster preview intact underneath. Only the small display layer
// gets the pending tint and corner marks, never the canvas encoded as PNG.
export function tracePreview(screen, preview, frame) {
  const layer = document.createElement('canvas')
  layer.className = 'tracePreview'
  layer.setAttribute('aria-hidden', 'true')
  layer.width = preview.width
  layer.height = preview.height
  const ctx = layer.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  function reset() {
    ctx.clearRect(0, 0, layer.width, layer.height)
    ctx.fillStyle = 'rgba(20, 24, 30, .14)'
    ctx.fillRect(0, 0, layer.width, layer.height)
  }
  reset()
  screen.append(layer)
  const px = x => Math.round(x * layer.width / frame.width)
  const py = y => Math.round(y * layer.height / frame.height)
  return {
    reset,
    update({ x, y, w, h, image }) {
      // Round shared boundaries once, including on the smaller retry grid.
      const left = px(x), top = py(y), right = px(x + w), bottom = py(y + h)
      const width = right - left, height = bottom - top
      ctx.clearRect(left, top, width, height)
      if (image) {
        ctx.drawImage(image, x, y, w, h, left, top, width, height)
        return
      }
      ctx.save()
      ctx.lineWidth = 3
      ctx.strokeStyle = '#fff'
      ctx.shadowColor = '#0006'
      ctx.shadowBlur = 4
      ctx.beginPath()
      for (const [cx, dx] of [[left + 8, 1], [right - 8, -1]]) {
        for (const [cy, dy] of [[top + 8, 1], [bottom - 8, -1]]) {
          ctx.moveTo(cx + dx * 17, cy)
          ctx.lineTo(cx, cy)
          ctx.lineTo(cx, cy + dy * 17)
        }
      }
      ctx.stroke()
      ctx.restore()
    },
    dispose() {
      layer.remove()
      layer.width = layer.height = 1
    },
  }
}
