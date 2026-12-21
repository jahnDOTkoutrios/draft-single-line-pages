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

const words = document.querySelector('#words')
const sets = new Set()
let lines = 0
const aliases = { '‘': "'", '⌀': 'Ø', '−': '-' }

export function readText() {
  const text = [...words.value.normalize('NFC').trim().replace(/\s/g, ' ')]
    .map((ch) => aliases[ch] ?? ch)
    .join('')
  const missing = [...new Set([...text].filter((ch) => ch !== ' ' && !Object.hasOwn(font.strokes, ch)))]
  return { text, missing }
}

function measure(text, form, amount) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity,
    x = 0
  const cells = []
  for (const ch of text) {
    if (ch !== ' ') {
      let key = ch
      for (const set of sets) {
        if (font.strokes[ch + '.' + set]) {
          key = ch + '.' + set
          break
        }
      }
      const [x0, y0, x1, y1] = form ? gelBounds(key, form, amount) : font.bounds[key]
      x = gelSpacing(form, x0, x, right)
      cells.push({ key, x })
      left = Math.min(left, x + x0)
      right = Math.max(right, x + x1)
      top = Math.min(top, y0)
      bottom = Math.max(bottom, y1)
    }
    x += font.advance[ch] ?? 630
  }
  return { text, cells, top, center: (left + right) / 2, width: right - left, height: bottom - top, form, amount }
}

// For a specified line count, minimise the sum of squared line widths.
function balanced(text, count, measure) {
  const tokens = [...text.matchAll(/\S+/gu)]
  const rows = new Map()
  let prev = [{ cost: 0, lines: [] }]
  const layouts = []
  for (let i = 1; i <= (count || tokens.length); i++) {
    const next = []
    for (let end = i; end <= tokens.length - (count ? count - i : 0); end++) {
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
    if (next[tokens.length]) layouts.push(next[tokens.length].lines)
  }
  return layouts
}

function fit(rows) {
  const w = Math.max(...rows.map((row) => row.width))
  const h = rows.reduce((sum, row) => sum + row.height, (rows.length - 1) * 195)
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

export function layout(text, anchor, size, form = gelForm, amount = gelAmount) {
  const count = Math.min(lines, text.match(/\S+/gu).length)
  const row = line => measure(line, form, amount)
  const box = count ? fit(balanced(text, count, row)[0]) : auto(text, row)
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
        glyphs.push({ key: cell.key, x: origin.x+width/2+(cell.x-row.center)*scale, z: z-row.top*scale })
      z += (row.height+195)*scale
    }
    return glyphs
  }
  function paths() {
    const result = []
    let z = origin.z + box.pad * scale
    for (const row of box.rows) {
      for (const cell of row.cells)
        for (const path of font.strokes[cell.key])
          result.push(
            trace(path).map((p) => ({
              x: origin.x + width / 2 + (cell.x - row.center + p.x) * scale,
              z: z + (p.y - row.top) * scale,
            })),
          )
      z += (row.height + 195) * scale
    }
    return result
  }
  return { origin, width, height, size, scale, paths, solidGlyphs, lines: box.rows.map((row) => row.text) }
}

export function typesetting(edit, size) {
  const el = (id) => document.getElementById(id)
  const toggle = el('type'),
    panel = el('typesetting'),
    button = el('lines'),
    list = el('line-options')
  function refresh() {
    if (!words.value) lines = 0
    if (panel.inert) return
    const { text, missing } = readText()
    const box = text && !missing.length ? layout(text, null, size()) : null
    el('line-value').textContent =
      Math.min(lines, text.match(/\S+/gu)?.length || 0) || (box ? 'Auto (' + box.lines.length + ')' : 'Auto')
    button.disabled = !box
    el('cap-height').textContent = box ? 'Cap ' + (box.scale * 70000).toFixed(1) + ' mm' : ''
    el('breaks').textContent = box?.lines.join('\n') ?? ''
    el('breaks').hidden = !box
  }
  function closeList() {
    list.hidden = true
    button.setAttribute('aria-expanded', 'false')
  }
  function show(open) {
    closeList()
    panel.inert = !open
    toggle.setAttribute('aria-expanded', String(open))
    refresh()
    if (open) el('typeOptions').scrollTop = 0
  }
  toggle.onclick = () => show(panel.inert)
  function focus(index) {
    const option = list.children[index]
    option.focus({ preventScroll: true })
    option.scrollIntoView({ block: 'nearest' })
  }
  button.onclick = () => {
    if (!list.hidden) return closeList()
    const { text } = readText()
    const row = line => measure(line, gelForm, gelAmount)
    const options = [auto(text, row), ...balanced(text, 0, row).map(fit)]
    const selected = Math.min(lines, options.length - 1)
    list.replaceChildren()
    options.forEach((box, i) => {
      const row = document.createElement('button')
      row.tabIndex = -1
      row.setAttribute('role', 'option')
      row.setAttribute('aria-selected', String(selected === i))
      row.textContent = i ? i + (i === 1 ? ' line' : ' lines') : 'Auto (' + box.rows.length + ')'
      const height = document.createElement('span')
      height.textContent = (box.scale * size() * 700).toFixed(1) + ' mm'
      row.append(height)
      row.onclick = () => {
        closeList()
        button.focus({ preventScroll: true })
        if (lines !== i) {
          lines = i
          edit()
        }
      }
      list.append(row)
    })
    button.setAttribute('aria-expanded', 'true')
    list.hidden = false
    focus(selected)
  }
  button.parentElement.onkeydown = (event) => {
    const key = event.key
    if (key === 'Escape' && !list.hidden) {
      event.stopPropagation()
      closeList()
      button.focus()
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key) || button.disabled) return
    event.preventDefault()
    if (list.hidden) button.click()
    const index = [...list.children].indexOf(document.activeElement)
    const end = list.children.length - 1
    focus(key === 'Home' ? 0 : key === 'End' ? end : clamp(index + (key === 'ArrowDown' ? 1 : -1), 0, end))
  }
  for (const [id, label, name] of [
    ['ss04', 'a', 'Single-storey a'],
    ['ss02', 'CDGOQ0€', 'Rounded capitals, zero and euro'],
    ['ss06', 'g', 'Single-storey g'],
    ['ss01', 'ru?+', 'Alternate r, u, question mark and plus'],
    ['ss03', '()', 'Straight-sided parentheses'],
    ['ss09', 'j', 'Straight j'],
  ]) {
    const option = document.createElement('button')
    option.textContent = label
    option.setAttribute('aria-label', name)
    option.setAttribute('aria-pressed', 'false')
    option.style.fontFeatureSettings = '"' + id + '"'
    option.onclick = () => {
      if (!sets.delete(id)) sets.add(id)
      option.setAttribute('aria-pressed', String(sets.has(id)))
      for (const target of [words, el('breaks'), el('symbols')])
        target.style.fontFeatureSettings = [...sets].map((s) => '"' + s + '"').join(', ') || 'normal'
      edit()
    }
    el('alternates').append(option)
  }
  for (const ch of '@&$€£§©%←↑→↓↖↗↘↙↩↪↵⇥⇧⇪⌫🌐±×°Ø•◦⦿…«»“”„’—·Çïıš') {
    const option = document.createElement('button')
    option.textContent = ch
    option.onclick = () => {
      if (words.value.length + ch.length - words.selectionEnd + words.selectionStart > words.maxLength) return
      words.setRangeText(ch, words.selectionStart, words.selectionEnd, 'end')
      edit()
    }
    el('symbols').append(option)
  }
  for (const event of ['pointerdown', 'focusin'])
    document.addEventListener(event, (e) => {
      if (!e.target.closest('.line-picker')) closeList()
      if (!panel.inert && !e.target.closest('#typesetting, #type, #words')) show(false)
    })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.inert) {
      show(false)
      toggle.focus()
    }
  })
  return { refresh, close: () => show(false) }
}
