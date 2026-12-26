// Centreline's variable SVG convention. The unmodified <font> is the
// selected instance. The optional metadata contains only axis descriptions
// and numeric deltas for matching single-line coordinates and advances.
const marker = /<metadata\s+id\s*=\s*(["'])centreline-variations-v1\1\s*>/
const end = '</metadata>'
const limit = 8 * 1024 * 1024
const invalid = () => { throw Error('Invalid Centreline variation data.') }
const big = () => { throw Error('Variable SVG exceeds 8 MB. Choose fewer characters or simplify the lines.') }
const round = v => Math.round(v * 100) / 100
const digits = /-?\d+(?:\.\d+)?/g

export function axisValues(axes, requested = {}) {
  return Object.fromEntries(axes.map(({tag,min,max,default:d}) => {
    const v = Number.isFinite(requested[tag]) ? requested[tag] : d
    return [tag, Math.max(min, Math.min(max, v))]
  }))
}

// Sparse tensor product. First sample each axis alone, then pairwise
// interactions, then the three-way corners if they fit. This bounds the
// cost for fonts with many axes. Intermediate knots reproduce a non-linear
// axis better than constructing a single end-to-end transform.
export function masterPlan(axes, values) {
  if (!axes.length || axes.length > 32) throw Error('Choose a variable font with 1 to 32 axes.')
  const regions = []
  const knots = axes.map(({tag,min,max,default:d}, i) => {
    const points = new Set([min, d, max, values[tag]])
    if (points.size === 2 && axes.length <= 4) points.add((min + max) / 2)
    const row = [...points].sort((a,b) => a-b)
    row.forEach((x,k) => { if (x !== values[tag]) regions.push([[i,k]]) })
    return row
  })
  const singles = regions.slice()
  for (let degree=2; degree<=3; degree++) {
    const next = []
    for (const r of regions) if (r.length === degree-1) {
      for (const [single] of singles) if (single[0] > r.at(-1)[0]) {
        next.push([...r, single])
      }
    }
    if (next.length + regions.length > 96) break
    regions.push(...next)
  }
  return {knots,regions}
}

function weights(axes, {knots,regions}, current) {
  const basis = axes.map(({tag},i) => {
    const v = current[tag], row = knots[i]
    return row.map((k,j) => v === k ? 1 :
      v < k && j && v > row[j-1] ? (v-row[j-1])/(k-row[j-1]) :
      v > k && j+1 < row.length && v < row[j+1] ? (row[j+1]-v)/(row[j+1]-k) : 0)
  })
  return regions.map(region => region.reduce((w,[i,k]) => w*basis[i][k],1))
}

export function readVariableSVG(source) {
  if (typeof source !== 'string' || !source.includes('centreline-variations-v1')) return null
  if (source.length > limit) big()
  const opening = marker.exec(source)
  if (!opening) return null
  const start = opening.index + opening[0].length
  const until = source.indexOf(end, start)
  if (until < 0 || marker.test(source.slice(start))) invalid()
  const svg = source.slice(0,opening.index) + source.slice(until + end.length).replace(/^\r?\n/, '')
  let data
  try { data = JSON.parse(source.slice(start,until)) } catch { invalid() }
  const {axes,values,deltas} = data || {}
  if (!Array.isArray(axes) || !axes.length || axes.length>32 || !Array.isArray(deltas) ||
      !deltas.length || deltas.length>4096 || !values) invalid()
  const tags = new Set()
  for (const axis of axes) {
    const {tag,name,min,max,default:d} = axis || {}
    if (typeof tag!=='string' || !/^[\x20-\x7e]{4}$/.test(tag) || tags.has(tag) ||
        typeof name!=='string' || name.length>256 || ![min,d,max,values[tag]].every(Number.isFinite) ||
        !(min<max && min<=d && d<=max && min<=values[tag] && values[tag]<=max) ||
        Math.max(Math.abs(min),Math.abs(max))>65536) invalid()
    tags.add(tag)
  }
  const plan = masterPlan(axes,values)
  // Accept only the absolute M/L/C vocabulary written by our encoder.
  // All non-glyph content is passed through the plotter’s regular SVG parser.
  const glyph = /<glyph glyph-name="u([0-9A-F]{4,6})" unicode="&#x([0-9A-F]{1,6});" horiz-adv-x="(-?\d+(?:\.\d+)?)"(?: d="([MLC\d .-]+)")?\/>/g
  const rows = []
  for (const m of svg.matchAll(glyph)) {
    const code = parseInt(m[2],16), path=m[4] || ''
    if (parseInt(m[1],16)!==code || code>0x10ffff || path.length>120000) invalid()
    const nums = [Number(m[3]), ...(path.match(digits)||[]).map(Number)]
    const row = deltas[rows.length]
    if (!Array.isArray(row) || row[0]!==code || row.length>plan.regions.length+1 || !nums.every(Number.isFinite)) invalid()
    let prev=-1
    for (let i=1;i<row.length;i++) {
      const term=row[i]
      if (!Array.isArray(term) || term.length!==nums.length+1 || !Number.isInteger(term[0]) ||
          term[0]<=prev || term[0]>=plan.regions.length ||
          !term.every(n=>Number.isSafeInteger(n) && Math.abs(n)<1e8)) invalid()
      prev=term[0]
    }
    rows.push({code,nums,row,path})
  }
  if (rows.length!==deltas.length) invalid()
  function instance(requested, chars) {
    const location=axisValues(axes,{...values,...requested})
    const mix=weights(axes,plan,location)
    const subset=chars==null ? null : new Set(chars).add(' ')
    let i=0
    return svg.replace(glyph, (match,id,hex) => {
      const {code,nums,row,path}=rows[i++]
      if (subset && !subset.has(String.fromCodePoint(code))) return ''
      const p=nums.slice()
      for (let k=1;k<row.length;k++) {
        const term=row[k],factor=mix[term[0]]/100
        if (factor) for (let j=0;j<p.length;j++) p[j]+=term[j+1]*factor
      }
      let j=1
      const d=path ? ' d="'+path.replace(digits,()=>round(p[j++]))+'"' : ''
      return '<glyph glyph-name="u'+id+'" unicode="&#x'+hex+';" horiz-adv-x="'+Math.max(0,round(p[0]))+'"'+d+'/>'
    })
  }
  return {axes,values:axisValues(axes,values),instance}
}
