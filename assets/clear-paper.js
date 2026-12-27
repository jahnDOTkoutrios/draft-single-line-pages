// The live paper is also the texture sampled by the software and WebGL rigs.
// Slide the entire new sheet, registration marks included, in its own pixels.
function feed(paper, change, edge) {
  const { width, height } = paper
  const ctx = paper.getContext('2d')
  const depth = Math.ceil(height * .026)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  // Restore the narrow strip under the last shadow before shading the next.
  // Everything else ahead of the edge still holds the original passes.
  if (change.strip) ctx.putImageData(change.strip, 0, change.edge)
  ctx.drawImage(change.sheet, 0, edge - height)
  const h = Math.min(depth, height - edge)
  change.strip = ctx.getImageData(0, edge, width, h, ctx.getContextAttributes?.())
  change.edge = edge
  const shadow = ctx.createLinearGradient(0, edge, 0, edge + depth)
  shadow.addColorStop(0, 'rgba(46, 39, 29, .31)')
  shadow.addColorStop(.09, 'rgba(46, 39, 29, .17)')
  shadow.addColorStop(.42, 'rgba(46, 39, 29, .055)')
  shadow.addColorStop(1, 'rgba(46, 39, 29, 0)')
  ctx.fillStyle = shadow
  ctx.fillRect(0, edge, width, h)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, edge - 1, width, 1)
  ctx.restore()
  paper.version++
  paper.dirty = { l: 0, t: 0, w: width, h: edge + h }
}

export function changingPaper(paper, makeRenderer, request) {
  const render = makeRenderer(paper)
  let marked = false, change

  function paint(timeline, index, point, now) {
    // Only the idle, newly cleared timeline can animate. A new pass, machine
    // assembly or still export goes straight through the normal renderer.
    if (change && change.timeline === timeline && Number.isFinite(now)) {
      change.start ??= now
      const t = Math.min(1, (now - change.start) / 570)
      const edge = Math.round(paper.height * (1 - (1 + 3 * t) * (1 - t) ** 3))
      if (edge < paper.height) {
        request()
        if (edge <= (change.edge ?? 0)) return false
        if (!change.sheet) {
          change.sheet = paper.ownerDocument.createElement('canvas')
          makeRenderer(change.sheet)(timeline, index, point)
        }
        feed(paper, change, edge)
        return true
      }
    }
    if (change) {
      change = null
      request() // Let the idle rig restore full quality after the final frame.
    }
    // The live renderer still remembers the old timeline. Its normal reset
    // now produces exactly the same sheet as an instantaneous clear.
    const updated = render(timeline, index, point)
    const clip = timeline.clips[index]
    marked = clip.machine === 'plotter' && timeline.clips.some((pass, i) =>
      i >= clip.layerStart && i <= index && pass.dabs?.[0]?.time <= (i === index ? point.time : Infinity))
    return updated
  }

  // Called just after state.clear(), while the last rendered ink is intact.
  paint.clear = ({ machine, timeline }, reduced) => {
    if (reduced || machine !== 'plotter') change = null
    else if (change) change.timeline = timeline
    else if (marked) change = { timeline }
    marked = false
  }
  Object.defineProperty(paint, 'moving', { get: () => !!change })
  return paint
}
