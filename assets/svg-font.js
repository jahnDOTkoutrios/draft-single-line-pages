import { ClipperLib as C, svgpath } from './svg-font-deps.js'
import { registerFamily, selectFamily } from './families.js'
import { trace } from '../animation/sequence.js?v=21'

let serial = 0

// Only the gel printer needs filled outlines. Build them on first use.
function solid(paths) {
  const tool = new C.ClipperOffset(2, 0.75)
  for (const path of paths) {
    const pts = trace(path).map(({ x, y }) => ({ X: Math.round(x), Y: Math.round(y) }))
    const closed = pts.length > 3 && pts[0].X === pts.at(-1).X && pts[0].Y === pts.at(-1).Y
    tool.AddPath(pts, C.JoinType.jtRound, closed ? C.EndType.etClosedLine : C.EndType.etOpenRound)
  }
  const rings = []
  tool.Execute(rings, 37)
  return C.Clipper.CleanPolygons(rings, .7).filter(p => p.length > 2).map(p => p.map(({ X, Y }) => [X, Y]))
}

function metric(el, name, fallback) {
  const n = Number(el?.getAttribute(name) ?? fallback)
  if (!Number.isFinite(n)) throw new Error('Invalid SVG font metrics.')
  return n
}

function glyphPaths(d, scale, ch, pen) {
  if (d.length > 120000) throw new Error('A glyph is too complex to plot.')
  const path = svgpath(d)
  if (path.err) throw new Error('Invalid SVG path in ' + ch)
  if (path.segments.length > 4096) throw new Error('A glyph is too complex to plot.')
  path.abs().unshort().unarc()
  // SVG fonts use y-up em coordinates. Grouped Draft paths are already
  // drawn in the plotter’s 1000-unit coordinate system, baseline at 700.
  if (scale) path.scale(scale, -scale).translate(0, 700)
  const normalized = path.round(3).toString()
  if (path.segments.some(s => s.slice(1).some(v => !Number.isFinite(v) || Math.abs(v) > 8000)))
    throw new Error('Unsupported coordinates in ' + ch)
  const parts = normalized.split(/(?=M)/)
  if (parts.length > 256) throw new Error('Too many strokes in ' + ch)
  let length = 0
  const paths = parts.filter(part => {
    pen.setAttribute('d', part)
    const size = pen.getTotalLength()
    length += size
    return size > .05
  })
  if (!paths.length) return null
  pen.setAttribute('d', paths.join(' '))
  const { x, y, width, height } = pen.getBBox()
  if (length > 30000 || Math.max(width, height) > 3000 || !Number.isFinite(x + y + width + height + length))
    throw new Error('Unsupported glyph dimensions in ' + ch)
  return { paths, box: [x, y, x + width, y + height] }
}

export function installSVG(source, id = 'custom') {
  if (typeof source !== 'string' || source.length > 8 * 1024 * 1024)
    throw new Error('Choose an SVG font under 8 MB.')
  // Ignore a standard SVG doctype. Reject internal subsets, references
  // and active content. No element from this document enters the page.
  const data = source.replace(/<!DOCTYPE\s+svg\b[^\[>]*>/i, '')
  if (/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|<(?:[\w.-]+:)?(?:script|image|foreignObject|use|style)\b/i.test(data))
    throw new Error('Use a plain SVG font without scripts or linked content.')
  const xml = new DOMParser().parseFromString(data, 'application/xml')
  if (xml.querySelector('parsererror')) throw new Error('This SVG is not valid XML.')
  const font = xml.querySelector('font')
  const face = font?.querySelector('font-face')
  const items = font ? font.querySelectorAll('glyph[unicode]') : xml.querySelectorAll('g[id^=uni]')
  if (!items.length) throw new Error('Choose an SVG font with Unicode glyphs, not a drawing.')
  if (items.length > 4096) throw new Error('Please choose a subset of up to 4,096 glyphs.')
  const upm = metric(face, 'units-per-em', 1000)
  if (upm < 1) throw new Error('Invalid units per em.')
  const scale = 1000 / upm
  const defaultWidth = metric(font, 'horiz-adv-x', .63 * upm)
  const name = (face?.getAttribute('font-family') || font?.id || xml.querySelector('title')?.textContent || '').trim().slice(0, 80) || 'SVG font'
  const offgrid = id === 'variable' ? {} : null
  const strokes = {}, bounds = {}, advance = { ' ': defaultWidth * scale }, outlines = {}
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  const pen = document.createElementNS(ns, 'path')
  svg.style.cssText = 'position:absolute;visibility:hidden;width:0;height:0;pointer-events:none'
  svg.append(pen)
  document.body.append(svg)
  try {
    for (const item of items) {
      if (!font && !/^uni[0-9a-f]{4,6}$/i.test(item.id)) continue
      const ch = font ? item.getAttribute('unicode') : String.fromCodePoint(parseInt(item.id.slice(3), 16))
      if ([...ch].length !== 1 || Object.hasOwn(strokes, ch)) continue
      const width = metric(item, 'horiz-adv-x', defaultWidth) * scale
      if (width < 0 || width > 5000 || !Number.isFinite(width)) throw new Error('Unsupported glyph width.')
      advance[ch] = width
      if (!ch.trim()) continue
      const d = font ? item.getAttribute('d') : [...item.querySelectorAll('path')].map(p => p.getAttribute('d')).join(' ')
      if (!d) continue
      const glyph = glyphPaths(d, font && scale, ch, pen)
      if (!glyph) continue
      if (offgrid) offgrid[ch] = d
      strokes[ch] = glyph.paths
      bounds[ch] = glyph.box
      let rings
      Object.defineProperty(outlines, ch, { get: () => rings ??= solid(glyph.paths) })
    }
  } finally {
    svg.remove()
  }
  const chars = Object.keys(strokes)
  if (!chars.length) throw new Error('No drawable single-character paths in this font.')
  if (!(advance[' '] > 0 && advance[' '] <= 5000)) advance[' '] = 330
  // Commit only after all glyphs have passed validation. Existing ink can
  // still refer to the previous custom font by its original glyph keys.
  registerFamily(id, name, 'svg' + (++serial) + ':', { strokes, bounds, advance, outlines, offgrid })
  selectFamily(id)
  return ['Draft Single Line', 'Aa Bb Cc', 'ABC', 'abc', '0123']
    .find(s => [...s].every(ch => ch === ' ' || strokes[ch])) || chars.slice(0, 8).join('')
}
