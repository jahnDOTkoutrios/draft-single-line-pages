// The renderer retains glyph keys for overprints and cached gel meshes.
// Namespace new drawings instead of replacing a live drawing in place.
import { font } from '../animation/draft.js'
import { outlines } from '../animation/gel-outlines.js'
import { proportional } from './proportional.js'

const mono = { prefix: '', name: 'Mono', advance: font.advance }
const families = new Map([['mono', mono]])
let active = mono
export const familyName = () => active.name
export const advance = ch => active.advance[ch] ?? 630
export const familyKey = key => active.prefix + key

export function registerFamily(id, name, prefix, data) {
  for (const [ch, paths] of Object.entries(data.strokes)) {
    if (!paths.length) continue
    const key = prefix + ch
    font.strokes[key] = paths
    font.bounds[key] = data.bounds[ch]
    // Defer any costly solid construction until this glyph is used in gel.
    Object.defineProperty(outlines, key, { get: () => data.outlines[ch] })
  }
  families.set(id, { prefix, name, advance: data.advance })
}

export function selectFamily(id) {
  if (id === 'proportional' && !families.has(id))
    registerFamily(id, 'Proportional', 'prop:', proportional)
  if (!families.has(id)) throw new Error('Unknown font')
  active = families.get(id)
}
