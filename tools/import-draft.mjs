// Only ship machine paths and metrics. The editable masters stay in the source checkout.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { font as previous } from '../animation/draft.js'

const source = process.argv[2]
if (!source) throw new Error('Pass the path to the Draft Single Line source checkout')
const read = (name, folder = join(source, 'src')) => JSON.parse(readFileSync(join(folder, name + '.json'), 'utf8'))
const font = { bounds: read('bounds'), strokes: read('strokes'), advance: read('advances') }
const styles = process.argv[3] || join(source, 'source', 'Style Sets')
// Use only the reviewed alphabet. The separate style exports also contain
// punctuation and legacy variants that are not part of these two sets.
const alphabet = Object.keys(font.strokes).filter(k => /^[\p{Script=Latin}0-9]$/u.test(k))
if (alphabet.length !== 105) throw new Error('Review the stylistic set repertoire')
for (const [name, tag] of [['Geometric', 'ss12'], ['Modular', 'ss13']]) {
  const folder = join(styles, name, 'Plotter')
  const strokes = read('strokes', folder), bounds = read('bounds', folder), advance = read('advances', folder)
  for (const ch of alphabet) {
    if ((advance[ch] ?? 630) !== (font.advance[ch] ?? 630)) throw new Error(name + ' advance mismatch on ' + ch)
    const key = ch + '.' + tag
    font.strokes[key] = strokes[ch]
    font.bounds[key] = bounds[ch]
  }
}
for (const key of new Set([...Object.keys(previous.strokes), ...Object.keys(font.strokes)])) {
  const paths = font.strokes[key]
  const box = font.bounds[key]
  if (!Array.isArray(paths) || (key !== ' ' && (!paths.length || box?.length !== 4 || !box.every(Number.isFinite))))
    throw new Error('Incomplete stroke data for ' + key)
}

const root = new URL('../', import.meta.url)
const data = JSON.stringify(font, null, 1)
const version = createHash('sha256').update(data).digest('hex').slice(0, 12)
// Both entry points resolve all imports of the shared font to the same revision.
const pages = ['index.html', 'animation/index.html'].map(name => {
  const file = new URL(name, root)
  const html = readFileSync(file, 'utf8')
  const revision = /draft\.js\?v=[a-f0-9]+/
  if (!revision.test(html)) throw new Error('Missing font import map in ' + name)
  return [file, html.replace(revision, 'draft.js?v=' + version)]
})
writeFileSync(new URL('animation/draft.js', root),
  '// Draft Single Line machine paths and metrics from the Construction master.\nexport const font = ' + data + ';\n')
for (const [file, html] of pages) writeFileSync(file, html)
const changed = Object.keys(font.strokes).filter(k => JSON.stringify(previous.strokes[k]) !== JSON.stringify(font.strokes[k]))
console.log(version, changed.length, 'changed glyphs', changed.join(' '))
