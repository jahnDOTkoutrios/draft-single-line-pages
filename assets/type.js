import { advance, familyKey } from './families.js'
import { font } from '../animation/draft.js'
import { clamp, trace } from '../animation/sequence.js?v=20'
import { gelBounds, gelSpacing } from '../animation/gel-print.js?v=9'
import { textFootprint } from '../animation/gel-sweep.js?v=2'
import { area } from './placement.js'

let gelForm = null
let gelAmount
export function setGelForm(value, amount) {
  gelForm = value
  gelAmount = amount
}

export const defaultGap = 195
const aliases = { '‘': "'", '⌀': 'Ø', '−': '-' }

export function readText() {
  const words = document.querySelector('#words')
  const text = [...words.value.normalize('NFC').trim().replace(/\s/g, ' ')]
    .map(ch => Object.hasOwn(font.strokes, familyKey(ch)) ? ch : aliases[ch] ?? ch)
    .join('')
  const missing = [...new Set([...text].filter((ch) => ch !== ' ' && !Object.hasOwn(font.strokes, familyKey(ch))))]
  return { text, missing }
}

// Both the style menu samples and the machines use these same drawings.
export function styleKey(ch, style) {
  const suffix = style === 'modular' ? '.ss13' : style === 'geometric' ? '.ss12' : ''
  const key = familyKey(ch)
  return suffix && Object.hasOwn(font.strokes, key + suffix) ? key + suffix : key
}

function measure(text, form, amount, style, tracking = 0) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity,
    x = 0
  const cells = []
  for (const ch of text) {
    if (ch !== ' ') {
      // Select once, so the placement preview, pen and solid passes share
      // the same paths. Non-alphabetic symbols keep their original drawing.
      const key = styleKey(ch, style)
      const [x0, y0, x1, y1] = form ? gelBounds(key, form, amount) : font.bounds[key]
      x = gelSpacing(form, x0, x, right)
      cells.push({ key, x })
      left = Math.min(left, x + x0)
      right = Math.max(right, x + x1)
      top = Math.min(top, y0)
      bottom = Math.max(bottom, y1)
    }
    // Track between characters, including spaces. The ink bounds above
    // deliberately exclude the unused advance after the last glyph.
    x += advance(ch) + tracking
  }
  return { text, cells, top, center: (left + right) / 2, width: right - left, height: bottom - top, form, amount }
}

// For a specified line count, minimise the sum of squared line widths.
function balanced(text, tokens, count, measure) {
  const rows = new Map()
  let prev = [{ cost: 0, lines: [] }]
  for (let i = 1; i <= count; i++) {
    const next = []
    for (let end = i; end <= tokens.length - (count - i); end++) {
      for (let start = i - 1; start < end; start++) {
        if (!prev[start]) continue
        const last = tokens[end - 1]
        const line = text.slice(tokens[start].index, last.index + last[0].length)
        if (!rows.has(line)) rows.set(line, measure(line))
        const row = rows.get(line)
        const cost = prev[start].cost + row.width ** 2
        if (!next[end] || cost < next[end].cost) next[end] = { cost, lines: [...prev[start].lines, row] }
      }
    }
    prev = next
  }
  return prev[tokens.length].lines
}

function fit(rows, gap = defaultGap) {
  const w = Math.max(...rows.map((row) => row.width))
  const h = rows.reduce((sum, row) => sum + row.height, (rows.length - 1) * gap)
  const { width, height } = textFootprint(w, h, rows[0].form, rows[0].amount)
  return { rows, width, height, pad: (height - h) / 2, scale: Math.min(0.0033, area.width / width, area.height / height) }
}

function auto(text, measure) {
  const tokens = text.split(' ').map((word) => [...word])
  let best
  const seen = new Set()
  for (
    let limit = Math.min(17, Math.max(...tokens.map((word) => word.length)));
    limit <= text.length;
    limit++
  ) {
    const rows = []
    let line = ''
    for (let token of tokens) {
      if (line && [...line].length + 1 + token.length > limit) {
        rows.push(line.trimEnd())
        line = ''
      }
      while (token.length > limit) {
        rows.push(token.slice(0, limit).join(''))
        token = token.slice(limit)
      }
      line += (line ? ' ' : '') + token.join('')
    }
    if (line) rows.push(line.trimEnd())
    const key = rows.join('\n')
    if (seen.has(key)) continue
    seen.add(key)
    const result = fit(rows.filter(Boolean).map(measure))
    if (
      !best ||
      result.scale > best.scale ||
      (result.scale === best.scale && result.rows.length < best.rows.length)
    )
      best = result
  }
  return best
}

export function layout(text, anchor, size, form = gelForm, amount = gelAmount, { lines = 0, gap = defaultGap, tracking = 0, style } = {}) {
  const words = [...text.matchAll(/\S+/gu)]
  // Auto can split long unbroken words at 17 characters. Keep those breaks
  // reachable with the stepper, preferring whole words whenever possible.
  const chunks = [...text.matchAll(/\S{1,17}/gu)]
  const count = Math.min(lines, chunks.length)
  const row = line => measure(line, form, amount, style)
  // Choose breaks at normal spacing so neither slider can rewrap the text.
  // Only remeasure the chosen rows, preserving nozzle clearance as they tighten.
  const wrapped = count ? balanced(text, count > words.length ? chunks : words, count, row) : auto(text, row).rows
  const rows = tracking ? wrapped.map(line => measure(line.text, form, amount, style, tracking)) : wrapped
  const canTrack = rows.some(row => row.cells.length > 1)
  const box = fit(rows, gap)
  const scale = (box.scale * size) / 100
  const width = box.width * scale,
    height = box.height * scale
  const origin = {
    x: anchor ? clamp(anchor.x, area.left, area.left + area.width - width) : area.left + (area.width - width) / 2,
    z: anchor ? clamp(anchor.z, area.top, area.top + area.height - height) : area.top + (area.height - height) / 2,
  }
  function solidGlyphs() {
    const glyphs = []
    let z = origin.z + box.pad * scale
    for (const row of box.rows) {
      for (const cell of row.cells)
        glyphs.push({
          key: cell.key,
          x: origin.x + width / 2 + (cell.x - row.center) * scale,
          z: z - row.top * scale,
        })
      z += (row.height + gap) * scale
    }
    return glyphs
  }
  function paths() {
    // Plot from the same glyph origins as the placement guide and gel passes.
    const result = []
    for (const { key, x, z } of solidGlyphs()) {
      for (const path of font.strokes[key])
        result.push(trace(path).map(p => ({ x: x + p.x * scale, z: z + p.y * scale })))
    }
    return result
  }
  return { origin, width, height, size, scale, paths, solidGlyphs, canTrack, maxLines: chunks.length, lines: box.rows.map((row) => row.text) }
}
