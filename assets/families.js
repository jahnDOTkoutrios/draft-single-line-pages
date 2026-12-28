// The renderer retains glyph keys for overprints and cached gel meshes.
// Namespace new drawings instead of replacing a live drawing in place.
import { font } from '../animation/draft.js'
import { outlines } from '../animation/gel-outlines.js'
import { proportional } from './proportional.js'

const mono = { prefix: '', name: 'Mono', advance: font.advance }
const families = new Map([['mono', mono]])
let active = mono
export const offgridSource = () => active.offgrid
export const familyName = () => active.name
export const familyKey = key => active.prefix + key

// Family tables use local glyph names. Only alternates whose widths differ
// from the base character have their own entry.
export function advance(ch, key = familyKey(ch)) {
  return active.advance[key.slice(active.prefix.length)] ?? active.advance[ch] ?? 630
}

// Each committed axis position gets fresh keys. Only actual ink needs to
// survive the next import. A drag or a keyboard repeat must not pin the
// full set of paths for every previous position.
export function keepPrintedGlyphs(box) {
  if (!active.unused) return
  for (const { key } of box.solidGlyphs()) active.unused.delete(key)
}

export function registerFamily(id, name, prefix, data) {
  // Replacing one variable face must leave the other faces and the
  // user's uploaded font available, including any earlier printed ink.
  for (const key of families.get(id)?.unused ?? []) {
    delete font.strokes[key]
    delete font.bounds[key]
    delete outlines[key]
  }
  const unused = id === 'proportional' ? null : new Set()
  for (const [ch, paths] of Object.entries(data.strokes)) {
    if (!paths.length) continue
    const key = prefix + ch
    font.strokes[key] = paths
    font.bounds[key] = data.bounds[ch]
    // Defer any costly solid construction until this glyph is used in gel.
    const getter = Object.getOwnPropertyDescriptor(data.outlines, ch)?.get
    Object.defineProperty(outlines, key, { get: getter ?? (() => data.outlines[ch]), configurable: true })
    unused?.add(key)
  }
  families.set(id, { prefix, name, advance: data.advance, offgrid: data.offgrid, unused })
}

export function selectFamily(id) {
  if (id === 'proportional' && !families.has(id))
    registerFamily(id, 'Text', 'prop:', proportional)
  if (!families.has(id)) throw new Error('Unknown font')
  active = families.get(id)
}
