import { font } from '../animation/draft.js'
import { styleKey } from './type.js?v=21'

const draft = [
  { id: 'original', label: 'Original' },
  { id: 'geometric', label: 'Geometric' },
  { id: 'modular', label: 'Modular' },
]
const chesa = [
  { id: 'chesa-regular', label: 'Regular', file: 'Chesa-Regular' },
  { id: 'chesa-serif', label: 'Serif', file: 'Chesa-Serif' },
]
const variable = { id: 'variable', file: 'Offgrid-Thin-Thin-Variable' }
const collections = { mono: draft, proportional: draft, chesa }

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
}

export function fontPicker(selectFont, selectStyle) {
  const families = el('familyChoices')
  const choices = el('styleChoices')
  const custom = el('customFamily')
  const trigger = el('typeStyle')
  const label = el('typeLabel')
  const remembered = new Map()
  let group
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
    const faces = collections[group] ?? []
    choices.style.setProperty('--rows', faces.length)
    for (const face of faces) {
      const row = document.createElement('button')
      row.type = 'button'
      row.tabIndex = -1
      row.value = face.id
      row.setAttribute('role', 'menuitemradio')
      row.innerHTML = '<svg aria-hidden="true"><path/></svg><span></span>'
      row.lastElementChild.textContent = face.label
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
      if (row.value === variable.id) return choose(row.value, variable)
      const list = collections[row.value]
      choose(row.value, remembered.get(list) ?? list[0])
    }
  }
  custom.onclick = () => selectFont('custom')

  function update(id, name, style) {
    const uploaded = id === 'custom'
    const family = chesa.some(face => face.id === id) ? 'chesa' : id
    if (family !== group) populate(family)
    const list = collections[group]
    const face = list?.find(item => item.id === (list === draft ? style : id))
    if (uploaded) {
      custom.hidden = false
      custom.firstElementChild.textContent = custom.title = name
    } else if (face) remembered.set(list, face)
    for (const row of families.children) row.setAttribute('aria-checked', String(!uploaded && row.value === group))
    for (const row of choices.children) row.setAttribute('aria-checked', String(!uploaded && row.value === face?.id))
    custom.setAttribute('aria-checked', String(uploaded))
    label.classList.toggle('custom', uploaded)
    label.classList.toggle('solo', !face)
    el('familyName').textContent = group === 'chesa' ? 'Chesa' : name
    el('styleName').textContent = face?.label ?? ''
    const full = !uploaded && list === draft ? 'Draft ' + name + ' · ' + face.label : name
    trigger.setAttribute('aria-label', 'Typeface and style, ' + full)
  }

  // Follow the two columns, then let the standard menu keys handle the list.
  families.addEventListener('keydown', event => {
    const rows = [...families.children]
    const i = rows.indexOf(event.target)
    const across = i % 2 === 0 ? i + 1 : i - 1
    const next = { ArrowLeft: across, ArrowRight: across, ArrowUp: i - 2, ArrowDown: i + 2 }[event.key]
    let target = rows[next]
    if (next >= rows.length) {
      target = choices.firstElementChild ?? (!custom.hidden ? custom : el('loadFont'))
      if (group === variable.id && i === 3) target = el('fontAxis')
    }
    if (!target) return
    event.preventDefault()
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'nearest' })
  })
  update('mono', 'Mono', trigger.value)
  return { update }
}
