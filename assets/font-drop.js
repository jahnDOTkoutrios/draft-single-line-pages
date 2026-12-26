import { familyName } from './families.js'

const el = id => document.getElementById(id)

export function fontDrop({ changeFamily, picker, words, readText }) {
  el('styleOptions').insertAdjacentHTML('beforeend', `
    <div id="fontActions" role="group" aria-label="SVG fonts">
      <button type="button" role="menuitem" id="loadFont" tabindex="-1" title="Open or drop an SVG font on the plotter">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 12V2M6 6l4-4 4 4M3 12v4h14v-4"/></svg>
        Open SVG font…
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
  let sample, proof, previous
  function prepareFontSample(id) {
    if (proof && words.value === proof) words.value = previous
    proof = null
    if (id !== 'custom') return
    const { text, missing } = readText()
    if (missing.length || !text) {
      previous = words.value
      words.value = proof = sample
    }
  }

  let current = 0
  async function loadFont(getText, text) {
    const ticket = ++current
    try {
      const source = await getText()
      // The parser and polygon library are only needed for custom fonts.
      const { installSVG } = await import('./svg-font.js?v=1')
      if (ticket !== current) throw new Error('Another font was selected.')
      if (blocked()) throw new Error('Close the export preview to open a font.')
      changeFamily('custom', () => {
        sample = installSVG(source)
        if (typeof text === 'string' && text.trim()) words.value = text.slice(0, 80)
      })
      return { ok: true, name: familyName() }
    } catch (error) {
      const message = error.message || 'Could not open that SVG font.'
      if (ticket === current) {
        if (!el('styleMenu').inert) picker.close()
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
  return { loadFont, prepareFontSample }
}
