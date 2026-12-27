import { font } from '../animation/draft.js'
import { styleKey } from './type.js?v=21'

// The short name fits the layout strip. The open menu and accessible
// label identify the complete face, even on a narrow phone.
const draft = [
  { id: 'original', label: 'Original' },
  { id: 'geometric', label: 'Geometric' },
  { id: 'modular', label: 'Modular' },
]
const chesa = [
  { id: 'chesa-regular', label: 'Regular', file: 'Chesa-Regular' },
  { id: 'chesa-serif', label: 'Serif', file: 'Chesa-Serif' },
]
const offgrid = [
  { id: 'offgrid', label: 'Single Line', short: 'Line', file: 'Offgrid' },
  { id: 'thin', label: 'Thin Thin', short: 'Thin', file: 'Offgrid-Thin-Thin-Regular' },
  { id: 'wide', label: 'Thin Thin Wide', short: 'Wide', file: 'Offgrid-Thin-Thin-Wide' },
  { id: 'variable', label: 'Thin Thin Variable', short: 'VF', file: 'Offgrid-Thin-Thin-Variable' },
]
const collections = { mono: draft, proportional: draft, chesa, offgrid }

const el = id => document.getElementById(id)
const sources = new Map()
function source(file) {
  if (!sources.has(file)) {
    const url = new URL('./fonts/' + file + '.svg', import.meta.url)
    const request = fetch(url).then(response => {
      if (!response.ok) throw new Error('Could not load ' + file.replaceAll('-', ' ') + '.')
      return response.text()
    }).catch(error => {
      sources.delete(file)
      throw error
    })
    sources.set(file, request)
  }
  return sources.get(file)
}

// Only the built-in SVGs pass through here. Use their actual g for the
// specimen, with the same baseline and optical weight as the Draft samples.
async function preview(row, face) {
  const svg = row.querySelector('svg')
  const path = svg.firstElementChild
  if (!face.file) {
    const key = styleKey('g', face.id)
    path.setAttribute('d', font.strokes[key].join(' '))
    const [left, , right] = font.bounds[key]
    svg.setAttribute('viewBox', [(left + right) / 2 - 650, -370, 1300, 1500].join(' '))
    return
  }
  const text = await source(face.file)
  if (!row.isConnected) return
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml')
  const glyph = doc.querySelector('glyph[unicode="g"]')
  path.setAttribute('d', glyph.getAttribute('d'))
  path.setAttribute('transform', 'translate(0 700) scale(1 -1)')
  const mid = Number(glyph.getAttribute('horiz-adv-x')) / 2
  svg.setAttribute('viewBox', [mid - 650, -370, 1300, 1500].join(' '))
  if (face.file.startsWith('Offgrid-Thin-Thin')) path.setAttribute('stroke-width', '38')
}

export function fontPicker(selectFont, selectStyle) {
  const menu = el('styleMenu')
  const families = el('familyChoices')
  const choices = el('styleChoices')
  const custom = el('customFamily')
  const trigger = el('typeStyle')
  const label = el('typeLabel')
  const remembered = new Map()
  let group, current
  function choose(family, face) {
    if (face.file) selectFont(face.id, () => source(face.file))
    else {
      selectFont(family)
      selectStyle(family, face.id)
    }
  }
  function populate(family) {
    group = family
    choices.replaceChildren()
    for (const face of collections[group]) {
      const row = document.createElement('button')
      row.type = 'button'
      row.tabIndex = -1
      row.value = face.id
      row.setAttribute('role', 'menuitemradio')
      row.innerHTML = '<svg aria-hidden="true"><path/></svg><span></span>'
      row.lastElementChild.textContent = face.label
      if (face.id === 'variable') {
        row.lastElementChild.innerHTML = 'Thin Thin <span>Variable</span><span>VF</span>'
      }
      if (face.file) row.setAttribute('aria-label', face.file.replaceAll('-', ' '))
      row.onclick = () => choose(family, face)
      choices.append(row)
      // Leave the name usable if a preview is unavailable. Selecting
      // that face retries the file and reports any error in the hint.
      preview(row, face).catch(() => row.firstElementChild.replaceChildren())
    }
  }
  for (const row of families.children) {
    row.onclick = () => {
      const list = collections[row.value]
      choose(row.value, remembered.get(list) ?? list[0])
    }
  }
  custom.onclick = () => selectFont('custom')

  function update(id, name, style) {
    const uploaded = id === 'custom'
    const family = uploaded ? group : Object.keys(collections).find(key =>
      key === id || collections[key].some(face => face.id === id))
    if (family !== group) populate(family)
    const list = collections[group]
    const face = list.find(item => item.id === (list === draft ? style : id))
    if (uploaded) {
      custom.hidden = false
      custom.firstElementChild.textContent = custom.title = name
    } else remembered.set(list, face)
    current = id
    for (const row of families.children) row.setAttribute('aria-checked', String(!uploaded && row.value === group))
    for (const row of choices.children) row.setAttribute('aria-checked', String(!uploaded && row.value === face?.id))
    custom.setAttribute('aria-checked', String(uploaded))
    label.classList.toggle('custom', uploaded)
    el('familyName').textContent = uploaded || list === draft ? name : group === 'chesa' ? 'Chesa' : 'Offgrid'
    el('styleName').textContent = face?.short ?? face?.label ?? ''
    const full = !uploaded && list === draft ? 'Draft ' + name + ' · ' + face.label : name
    trigger.setAttribute('aria-label', 'Typeface and style, ' + full)
    placeWidth()
  }

  // Give the built-in variable drawing its live width control even while
  // the font list is open. Reuse the existing slider and reset behavior.
  function placeWidth() {
    const axes = el('fontAxes')
    const inside = current === 'variable' && !menu.inert
    if (inside && axes.parentNode !== el('styleOptions')) custom.before(axes)
    if (!inside && axes.parentNode !== el('lineTools')) el('lineTools').append(axes)
  }
  new MutationObserver(placeWidth).observe(menu, { attributes: true, attributeFilter: ['inert'] })
  menu.addEventListener('keydown', event => {
    if (event.target.closest('#fontAxes')) return
    const column = event.key === 'ArrowRight' ? choices : event.key === 'ArrowLeft' ? families : null
    if (!column) return
    event.preventDefault()
    const next = column.querySelector('[aria-checked=true]') ?? column.firstElementChild
    next.focus({ preventScroll: true })
    next.scrollIntoView({ block: 'nearest' })
  })
  update('mono', 'Mono', trigger.value)
  return { update }
}
