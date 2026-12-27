import { advance, familyKey } from './families.js'
import { area, placementFrame } from './placement.js'

// Keep the selection around the live ink. Reuse the guide's projected
// paper axes, centre and user scale, even in an angled camera view.
function previewFrame(group) {
  const guide = group.parentNode
  const polygon = guide.querySelector('polygon')
  const grips = guide.querySelectorAll('circle')
  const original = group.getAttribute('transform')
  const points = [...polygon.points].map(p => [p.x, p.y])
  const transform = group.transform.baseVal
  const { a, b, c, d, e, f } = transform.getItem(0).matrix
  const scale = transform.getItem(1).matrix.a
  const start = group.getBBox()
  const centerX = (start.x + start.width / 2) * scale
  const centerZ = (start.y + start.height / 2) * scale
  const fit = box => Math.min(.0033, area.width / box.width, area.height / box.height)
  function corners(coords) {
    polygon.setAttribute('points', coords.join(' '))
    grips.forEach((grip, i) => {
      grip.setAttribute('cx', coords[i][0])
      grip.setAttribute('cy', coords[i][1])
    })
  }
  return {
    update() {
      const box = group.getBBox()
      const s = scale * fit(box) / fit(start)
      const width = s * box.width, height = s * box.height
      const origin = { x: centerX - width / 2, z: centerZ - height / 2 }
      const frame = placementFrame({ origin, width, height },
        (x, z) => [a * x + c * z + e, b * x + d * z + f])
      group.setAttribute('transform', 'matrix(' + frame.matrix.join(' ') + ') scale(' + s + ') translate(' + -box.x + ' ' + -box.y + ')')
      corners(frame.corners)
    },
    restore() {
      group.setAttribute('transform', original)
      corners(points)
    },
  }
}

// The main loader keeps the glyphs used in earlier drawings for later
// overprints. While dragging, change just the paths in the placement guide.
// Their original em origins give us the line breaks and chosen tracking.
function previewGuide(rows) {
  const prefix = familyKey('')
  const lines = []
  const chars = new Set()
  const group = document.querySelector('#guide g')
  const frame = previewFrame(group)
  let spaces
  for (const path of group.children) {
    const key = path.dataset.key
    if (!key?.startsWith(prefix)) continue
    const ch = key.slice(prefix.length)
    const { e: x, f: y } = path.transform.baseVal.getItem(0).matrix
    if (lines.at(-1)?.[0].y !== y) {
      spaces = Array.from(rows[lines.length]?.matchAll(/( *)[^ ]/gu) ?? [], m => m[1].length)
      lines.push([])
    }
    const gap = spaces[lines.at(-1).length] ?? 0
    lines.at(-1).push({ path, ch, x, y, key, gap, advance: advance(ch), d: path.getAttribute('d') })
    chars.add(ch)
  }
  return {
    draw(font, values) {
      const source = font.instance(values, chars)
      const doc = new DOMParser().parseFromString(source, 'application/xml')
      const scale = 1000 / Number(doc.querySelector('font-face')?.getAttribute('units-per-em') || 1000)
      const width = doc.querySelector('font')?.getAttribute('horiz-adv-x')
      const shapes = new Map()
      for (const glyph of doc.querySelectorAll('glyph[unicode][d]')) {
        const ch = glyph.getAttribute('unicode')
        shapes.set(ch, {
          d: glyph.getAttribute('d'),
          advance: scale * Number(glyph.getAttribute('horiz-adv-x') ?? width ?? 630 / scale),
        })
      }
      const space = doc.querySelector('glyph[unicode=" "]')?.getAttribute('horiz-adv-x')
      const spaceDelta = space == null ? 0 : scale * Number(space) - advance(' ')
      for (const line of lines) {
        const delta = item => (shapes.get(item.ch)?.advance ?? item.advance) - item.advance
        let shift = -line.reduce((sum, item) => sum + delta(item) + item.gap * spaceDelta, 0) / 2
        for (const item of line) {
          const { path, key, ch, x, y } = item
          if (path.dataset.key !== key || !shapes.has(ch)) continue
          shift += item.gap * spaceDelta
          path.setAttribute('d', shapes.get(ch).d)
          path.setAttribute('transform', 'translate(' + (x + shift) + ' ' + (y + 700) + ') scale(' + scale + ' ' + -scale + ')')
          shift += delta(item)
        }
      }
      frame.update()
    },
    restore() {
      frame.restore()
      for (const { path, key, x, y, d } of lines.flat()) {
        if (path.dataset.key !== key) continue
        path.setAttribute('d', d)
        path.setAttribute('transform', 'translate(' + x + ' ' + y + ')')
      }
    },
  }
}

// In Segmentor 01 the nine independent axes A–I point from the base
// drawing A to drawings B–J. Do not infer these presets from names alone.
const drawings = 'ABCDEFGHIJ'
const tags = Array.from('ABCDEFGHI', ch => ch.repeat(4))
function isSegmentor(font, name) {
  return font.axes.length === 9 && /Segmentor[- _]?01/i.test(name) &&
    tags.every(tag => font.axes.some(a => a.tag === tag && a.min === 0 && a.default === 0 && a.max === 1000))
}

function picker(trigger, menu, columns) {
  function toggle(open) {
    menu.hidden = !open
    trigger.setAttribute('aria-expanded', String(open))
    if (!open) return
    const selected = menu.querySelector('[aria-checked=true]') ?? menu.firstElementChild
    selected.focus({ preventScroll: true })
    selected.scrollIntoView({ block: 'nearest' })
  }
  trigger.onclick = () => toggle(menu.hidden)
  trigger.onkeydown = e => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return
    e.preventDefault()
    toggle(true)
  }
  menu.onkeydown = e => {
    if (e.key === 'Tab' || e.key === 'Escape') {
      if (e.key === 'Escape') e.stopPropagation()
      toggle(false)
      trigger.focus({ preventScroll: true })
      return
    }
    const rows = [...menu.children]
    const i = rows.indexOf(e.target), width = columns()
    const next = { ArrowDown: i + width, ArrowUp: i - width, ArrowLeft: i - 1, ArrowRight: i + 1,
      Home: 0, End: rows.length - 1 }[e.key]
    if (next == null) return
    e.preventDefault()
    rows[(next + rows.length) % rows.length].focus()
  }
  for (const event of ['pointerdown', 'focusin']) document.addEventListener(event, e => {
    if (!menu.hidden && !trigger.contains(e.target) && !menu.contains(e.target)) toggle(false)
  })
  menu.addEventListener('wheel', e => e.stopPropagation(), { passive: true })
  return toggle
}

export function axisControls(loadFont, guide) {
  const el = id => document.getElementById(id)
  el('lineTools').insertAdjacentHTML('beforeend', `
    <div id="axisSlot"><div id="fontAxes" role="group" aria-label="Variable font" inert>
      <button id="drawingChoice" type="button" aria-haspopup="menu" aria-controls="drawingMenu" aria-expanded="false" hidden>
        <span></span><svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 6 4.5 4 4.5-4"/></svg>
      </button>
      <div id="drawingMenu" role="menu" aria-label="Segmentor drawings" hidden></div>
      <button id="axisChoice" type="button" aria-haspopup="menu" aria-controls="axisMenu" aria-expanded="false">
        <span></span><svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 6 4.5 4 4.5-4"/></svg>
      </button>
      <input id="fontAxis" type="range" aria-keyshortcuts="0" />
      <button id="axisValue" type="button"></button>
      <div id="axisMenu" role="menu" aria-label="Font axes" hidden></div>
      <span id="axisOverlap" role="status" hidden>Over 1000 · Strokes may overlap</span>
    </div></div>
  `)
  const panel = el('fontAxes'), trigger = el('axisChoice'), menu = el('axisMenu')
  const slider = el('fontAxis'), output = el('axisValue')
  let variable, axis, values, preview, frame
  const drawing = el('drawingChoice'), presets = el('drawingMenu')
  const toggle = picker(trigger, menu, () => drawing.hidden ? 1 : 3)
  const togglePresets = picker(drawing, presets, () => 5)
  const label = a => drawing.hidden ? a.name || a.tag : 'Axis ' + a.tag[0]
  const format = new Intl.NumberFormat('en', { useGrouping: false, maximumFractionDigits: 3 })

  function refresh() {
    const n = slider.valueAsNumber
    slider.style.setProperty('--fill', (n - axis.min) / (axis.max - axis.min) * 100 + '%')
    output.textContent = format.format(n)
    output.setAttribute('aria-label', label(axis) + ' ' + output.textContent + ', reset to ' + axis.default)
    output.classList.toggle('changed', n !== axis.default)
    slider.dispatchEvent(new Event('axisrefresh'))
    if (drawing.hidden) return
    const weights = tags.map(tag => tag === axis.tag ? n : values[tag])
    const total = weights.reduce((a, b) => a + b, 0)
    const index = total === 0 ? 0 : total === 1000 && weights.includes(1000) ? weights.indexOf(1000) + 1 : -1
    drawing.firstElementChild.textContent = index < 0 ? 'Custom' : 'Drawing ' + drawings[index]
    for (const row of presets.children) row.setAttribute('aria-checked', String(row.value === drawings[index]))
    el('axisOverlap').hidden = total <= 1000 + 1e-9
    for (const row of menu.children) {
      const i = tags.indexOf(row.value)
      const value = format.format(weights[i])
      row.lastElementChild.textContent = value
      row.setAttribute('aria-label', 'Axis ' + row.value[0] + ', ' + value + ', drawing ' + drawings[i+1])
    }
  }
  function select(a) {
    axis = a
    const name = trigger.firstElementChild
    if (drawing.hidden) name.textContent = label(a)
    else {
      const prefix = document.createElement('span')
      prefix.textContent = 'Axis '
      name.replaceChildren(prefix, a.tag[0])
    }
    trigger.setAttribute('aria-label', label(a))
    trigger.title = label(a) + ' (' + a.tag + ')'
    slider.setAttribute('aria-label', label(a))
    slider.min = a.min
    slider.max = a.max
    slider.step = [a.min, a.max, a.default, values[a.tag]].every(Number.isInteger) &&
      a.max - a.min >= 100 ? '1' : 'any'
    slider.value = values[a.tag]
    // Keep the slider length constant as the number of digits changes.
    const digits = Math.max(String(Math.floor(a.min)).length, String(Math.ceil(a.max)).length)
    output.style.setProperty('--digits', digits + (slider.step === 'any' ? 4 : 0))
    output.title = 'Reset to ' + format.format(a.default)
    for (const row of menu.children) row.setAttribute('aria-checked', String(row.value === a.tag))
    refresh()
  }
  function restore() {
    cancelAnimationFrame(frame)
    frame = null
    preview?.restore()
    preview = null
  }
  let changed = false
  slider.oninput = () => {
    changed = true
    refresh()
    frame ??= requestAnimationFrame(() => {
      frame = null
      try {
        preview ??= previewGuide(guide()?.lines ?? [])
        preview.draw(variable, { ...values, [axis.tag]: slider.valueAsNumber })
      } catch {
        // The shared loader reports validation errors when released.
        restore()
      }
    })
  }
  async function apply(next, target = axis) {
    changed = false
    restore()
    if (variable.axes.every(a => next[a.tag] === values[a.tag])) return select(target)
    const source = variable
    const focused = document.activeElement
    const result = await loadFont(() => source.instance(next))
    if (source !== variable) return
    if (result.ok) values = source.values = next
    select(result.ok ? target : axis)
    // The family picker normally takes focus after a successful import.
    // Keep keyboard adjustment on the range between consecutive steps.
    if (panel.contains(focused) && document.activeElement === el('typeStyle'))
      focused.focus({ preventScroll: true })
  }
  function commit() {
    apply({ ...values, [axis.tag]: slider.valueAsNumber })
  }
  for (const [i, ch] of [...drawings].entries()) {
    const button = document.createElement('button')
    button.type = 'button'
    button.tabIndex = -1
    button.setAttribute('role', 'menuitemradio')
    button.setAttribute('aria-label', 'Drawing ' + ch)
    button.value = button.textContent = ch
    button.onclick = () => {
      togglePresets(false)
      drawing.focus({ preventScroll: true })
      const next = Object.fromEntries(tags.map(tag => [tag, tag === tags[i-1] ? 1000 : 0]))
      apply(next, variable.axes.find(a => a.tag === (tags[i-1] ?? tags[0])))
    }
    presets.append(button)
  }
  function cancel() {
    changed = false
    restore()
    if (variable) select(axis)
  }
  slider.onchange = commit
  // WebKit can cancel the pointer stream as the native thumb takes
  // control, then finish the touch without dispatching a change event.
  slider.onpointercancel = e => { if (e.pointerType !== 'touch') cancel() }
  slider.addEventListener('touchcancel', cancel, { passive: true })
  slider.addEventListener('touchend', () => {
    setTimeout(() => { if (changed && variable) commit() }, 0)
  }, { passive: true })
  output.onclick = slider.ondblclick = () => {
    slider.value = axis.default
    refresh()
    commit()
  }
  slider.onkeydown = e => {
    if (e.key === '0' && !e.ctrlKey && !e.metaKey && !e.altKey) output.click()
  }

  return {
    setFont(font, name) {
      changed = false
      restore()
      toggle(false)
      togglePresets(false)
      menu.replaceChildren()
      drawing.hidden = !font || !isSegmentor(font, name)
      el('axisOverlap').hidden = true
      variable = font
      panel.inert = !font
      if (!font) return
      values = { ...font.values }
      trigger.disabled = font.axes.length === 1
      for (const a of font.axes) {
        const button = document.createElement('button')
        button.type = 'button'
        button.tabIndex = -1
        button.setAttribute('role', 'menuitemradio')
        button.value = a.tag
        button.title = a.tag
        if (drawing.hidden) button.textContent = label(a)
        else {
          button.title = label(a) + ' · Drawing ' + drawings[tags.indexOf(a.tag) + 1]
          button.append(a.tag[0], document.createElement('span'))
        }
        button.onclick = () => {
          select(a)
          toggle(false)
          slider.focus({ preventScroll: true })
        }
        menu.append(button)
      }
      const initial = drawing.hidden ? font.axes[0] : font.axes.find(a => values[a.tag] > 0)
      select(initial ?? font.axes[0])
    },
  }
}
