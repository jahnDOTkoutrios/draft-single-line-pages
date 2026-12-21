// Only ship machine paths and metrics. The editable masters stay in the source checkout.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { font as previous } from '../animation/draft.js'

const source = process.argv[2]
if (!source) throw new Error('Pass the path to the Draft Single Line source checkout')
const read = name => JSON.parse(readFileSync(join(source, 'src', name + '.json'), 'utf8'))
const font = { bounds: read('bounds'), strokes: read('strokes'), advance: read('advances') }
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
