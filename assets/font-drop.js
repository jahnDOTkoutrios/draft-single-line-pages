import { familyName } from './families.js'
import { axisControls } from './font-axes.js?v=5'
import { readVariableSVG } from './variable-svg.js?v=1'

// Some Segmentor positions have 47,011 units of strokes in a single
// glyph. Keep the plotter's 30,000-unit limit and use one scale for all
// positions, including the live drag preview. Preserve the file's own em.
function fitSegmentor(source, values) {
  const face = /(<font-face font-family="[^"]*Segmentor[- ]01 Regular Single Line" units-per-em=")1000"/i
  if (!face.test(source)) return source
  let em = 1600
  if (values) {
    // Beyond the A–J simplex each additional full axis can add at most
    // 39,355 units of line length. Allow for just the excess. The same
    // factor is used for a subset preview and a full font installation.
    const total = Object.values(values).reduce((sum, v) => sum + v, 0)
    em += Math.ceil(Math.max(0, total - 1000) * 1.33)
  } else {
    // A static export has no axis values. Use the control polygon as
    // an upper bound on the length of each glyph's pen path.
    for (const glyph of source.matchAll(/ d="([MLC0-9. -]+)"/g)) {
      let length = 0, x, y
      for (const [, cmd, points] of glyph[1].matchAll(/([MLC])([0-9. -]+)/g)) {
        const xy = points.trim().split(/ +/).map(Number)
        for (let i = 0; i < xy.length; i += 2) {
          if (cmd !== 'M') length += Math.hypot(xy[i] - x, xy[i+1] - y)
          x = xy[i]
          y = xy[i+1]
        }
      }
      em = Math.max(em, Math.ceil(length / 29.9))
    }
  }
  return source.replace(face, (_, leading) => leading + em + '"')
}

const el = id => document.getElementById(id)

export function fontDrop({ changeFamily, words, readText, guide, request }) {
  el('styleOptions').insertAdjacentHTML('beforeend', `
    <div id="fontActions" role="group" aria-label="SVG fonts">
      <button type="button" role="menuitem" id="loadFont" tabindex="-1">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 12V2M6 6l4-4 4 4M3 12v4h14v-4"/></svg>
        Open SVG font…
      </button>
      <button type="button" role="menuitem" id="playSpecimen" tabindex="-1" aria-haspopup="dialog">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3.8 16 10 5 16.2Z" fill="currentColor"/></svg>
        Play Specimen
      </button>
    </div>
  `)
  document.querySelector('main').insertAdjacentHTML('beforeend', `
    <input type="file" id="fontFile" accept=".svg,image/svg+xml" hidden />
    <div id="fontDrop" hidden>Drop an SVG font</div>
  `)
  const upload = el('fontFile')
  const drop = el('fontDrop')
  const blocked = () => !!document.querySelector('dialog[open]')

  // A small alphabet may have no letters in common with the current text.
  // Restore that text on switching back unless the user edited the sample.
  const installed = new Map()
  let proof, previous
  function prepareFontSample(id) {
    if (proof && words.value === proof) words.value = previous
    proof = null
    if (!installed.has(id)) return
    const { text, missing } = readText()
    if (missing.length || !text) {
      previous = words.value
      words.value = proof = installed.get(id).sample
    }
  }

  // A font handed over by Centreline can arrive before the machine exists.
  // Hold its proof until placement is available so the initial automatic
  // pass doesn't draw it underneath the adjustable preview.
  const type = el('type')
  const stage = el('stage')
  let pendingProof
  const ready = new MutationObserver(() => {
    if (type.disabled || stage.inert) return
    ready.disconnect()
    if (pendingProof && !words.value) {
      words.value = pendingProof
      words.dispatchEvent(new Event('input', { bubbles: true }))
    }
    pendingProof = null
    if (stage.classList.contains('placing') || el('draw').disabled || !el('typeLabel').classList.contains('custom')) return
    type.click()
  })

  // Moving an axis installs a new instance without reinitializing the menu.
  let activeId = 'mono'
  const axes = axisControls(getText => loadFont(getText, undefined, activeId, { adjusting: true }), guide)
  let current = 0
  let fontError
  function selectFont(id, getText, preset) {
    if (fontError && el('hint').textContent === fontError) el('hint').textContent = ''
    fontError = null
    // A width chosen from Single must go straight to its target, without
    // briefly installing the previous width or operating an inactive range.
    const entry = installed.get(id)
    const newPosition = preset && Object.entries(preset).some(([tag, value]) => entry?.variable?.values[tag] !== value)
    if (getText && (!entry || newPosition)) return loadFont(getText, undefined, id, { preset })
    // A later choice always wins, even while an earlier file is in flight.
    current++
    if (id === activeId) return
    changeFamily(id)
    activeId = id
    axes.setFont(entry?.variable, familyName())
  }
  async function loadFont(getText, text, id = 'custom', { adjusting, preset } = {}) {
    const ticket = ++current
    try {
      let source = await getText()
      if (ticket !== current) throw new Error('Another font was selected.')
      let variable
      if (!adjusting) {
        variable = readVariableSVG(source)
        if (variable) {
          if (preset) Object.assign(variable.values, preset)
          const { instance, values } = variable
          variable = { ...variable, instance: (position, chars) =>
            fitSegmentor(instance(position, chars), { ...values, ...position }) }
          source = variable.instance(values)
        } else source = fitSegmentor(source)
      }
      // The parser and polygon library are only needed for custom fonts.
      const { installSVG } = await import('./svg-font.js?v=2')
      if (ticket !== current) throw new Error('Another font was selected.')
      if (blocked()) throw new Error('Close the export preview to open a font.')
      changeFamily(id, () => {
        const sample = installSVG(source, id)
        if (!adjusting) installed.set(id, { sample, variable })
        if (typeof text === 'string' && text.trim()) words.value = text.slice(0, 80)
      })
      activeId = id
      if (!adjusting) {
        axes.setFont(variable, familyName())
        ready.disconnect()
        if (variable && (type.disabled || stage.inert)) {
          if (type.disabled) {
            pendingProof = words.value
            words.value = ''
          }
          ready.observe(type, { attributes: true, attributeFilter: ['disabled'] })
          ready.observe(stage, { attributes: true, attributeFilter: ['inert'] })
        }
      }
      return { ok: true, name: familyName() }
    } catch (error) {
      const message = error.message || 'Could not open that SVG font.'
      if (ticket === current) {
        fontError = message
        el('hint').textContent = message
      }
      return { ok: false, error: message }
    }
  }
  const open = file => loadFont(() => {
    if (!file || !/\.svg$/i.test(file.name)) throw new Error('Choose an SVG font file.')
    if (file.size > 8 * 1024 * 1024) throw new Error('Choose an SVG font under 8 MB.')
    return file.text()
  })
  el('loadFont').onclick = () => upload.click()
  el('playSpecimen').onclick = async () => {
    try {
      const { playSpecimen } = await import('./specimen.js?v=5')
      if (!blocked() && !el('styleMenu').inert) playSpecimen(activeId, request)
    } catch {
      el('hint').textContent = 'Could not open the specimen. Try again.'
    }
  }
  upload.onchange = () => {
    if (upload.files.length) open(upload.files[0])
    upload.value = ''
  }

  const isFile = e => e.dataTransfer.types.includes('Files')
  document.addEventListener('dragover', e => {
    if (!isFile(e)) return
    e.preventDefault()
    drop.hidden = blocked()
    e.dataTransfer.dropEffect = drop.hidden ? 'none' : 'copy'
  })
  document.addEventListener('dragleave', e => {
    if (!e.relatedTarget) drop.hidden = true
  })
  document.addEventListener('drop', e => {
    drop.hidden = true
    if (!isFile(e)) return
    e.preventDefault()
    if (!blocked()) open(e.dataTransfer.files[0])
  })
  return { loadFont, selectFont, prepareFontSample }
}
