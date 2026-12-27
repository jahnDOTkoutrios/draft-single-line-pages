import { readVariableSVG } from './variable-svg.js?v=1'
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
const variable = { id: 'variable', file: 'Offgrid-Variable' }
const single = { id: 'offgrid-single', label: 'Single', file: 'Offgrid' }
const widths = ['Regular', 'Mid', 'Wide'].map((label, i) => ({
  id: String(100 * i), label, width: 100 * i, file: variable.file,
}))
const offgrid = [single, ...widths]
const collections = { mono: draft, proportional: draft, chesa, variable: offgrid }
let widthSource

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
  let drawing = text
  if (face.width != null) {
    widthSource ??= readVariableSVG(text)
    drawing = widthSource.instance({ wdth: face.width }, ['g'])
  }
  const doc = new DOMParser().parseFromString(drawing, 'image/svg+xml')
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
  const styles = el('faceStyle')
  const axis = el('fontAxis')
  const remembered = new Map()
  let group, active
  function choose(family, face) {
    if (face.width != null) {
      selectFont(variable.id, () => source(variable.file), { wdth: face.width })
    } else if (face.file) selectFont(face.id, () => source(face.file))
    else {
      selectFont(family)
      selectStyle(family, face.id)
    }
  }
  function populate(family) {
    group = family
    choices.replaceChildren()
    const faces = collections[group] ?? []
    styles.hidden = !faces.length
    choices.setAttribute('aria-label', family === variable.id ? 'Offgrid style' : 'Letter style')
    for (const face of faces) {
      const row = document.createElement('button')
      row.type = 'button'
      row.tabIndex = -1
      row.value = face.id
      row.setAttribute('role', 'menuitemradio')
      row.innerHTML = '<svg aria-hidden="true"><path/></svg><span></span>'
      row.lastElementChild.textContent = face.label
      if (face.width != null) {
        const number = document.createElement('span')
        number.textContent = face.id
        row.append(number)
      } else if (face === single) row.setAttribute('aria-label', 'Offgrid Single')
      else if (face.file) row.setAttribute('aria-label', face.file.replaceAll('-', ' '))
      // If a preview failed, reuse the selection's retry for its thumbnail.
      // The font loader reports any selection error in the hint.
      const draw = () => preview(row, face).catch(() => {})
      row.onclick = () => {
        choose(family, face)
        if (!row.querySelector('path').hasAttribute('d')) draw()
      }
      choices.append(row)
      draw()
    }
  }
  for (const row of families.children) {
    row.onclick = () => {
      const list = collections[row.value]
      choose(row.value, remembered.get(list) ?? (list === offgrid ? variable : list[0]))
    }
  }
  custom.onclick = () => selectFont('custom')

  function update(id, name, style) {
    active = id
    const uploaded = id === 'custom'
    const family = id === single.id ? variable.id : chesa.some(face => face.id === id) ? 'chesa' : id
    if (family !== group) populate(family)
    const list = collections[group]
    const face = list?.find(item => item.id === (list === draft ? style : id))
    if (uploaded) {
      custom.hidden = false
      custom.firstElementChild.textContent = custom.title = name
    } else if (id === variable.id) remembered.set(list, variable)
    else if (face) remembered.set(list, face)
    for (const row of families.children) row.setAttribute('aria-checked', String(!uploaded && row.value === group))
    custom.setAttribute('aria-checked', String(uploaded))
    label.classList.toggle('custom', uploaded)
    const familyLabel = list === draft ? 'Draft ' + name : group === 'chesa' ? 'Chesa' : name
    el('familyName').textContent = familyLabel
    trigger.setAttribute('aria-label', 'Typeface, ' + familyLabel)
    if (face) showStyle(face)
  }

  function showStyle(face) {
    for (const row of choices.children) row.setAttribute('aria-checked', String(row.value === face?.id))
    const title = face?.label ?? 'Custom'
    el('styleName').textContent = title
    styles.setAttribute('aria-label', choices.getAttribute('aria-label') + ', ' + title)
  }
  function syncWidth() {
    if (active === variable.id) showStyle(widths.find(item => item.width === axis.valueAsNumber))
  }
  axis.addEventListener('axisrefresh', syncWidth)
  update('mono', 'Mono', trigger.value)
  return { update }
}
