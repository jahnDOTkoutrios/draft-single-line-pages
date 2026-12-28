// Offgrid Single gives the stroke count and order. In the variable face
// each stroke becomes two paths, except accents and standalone symbols.
// K interleaves its lower stem with the chevron, X alternates its halves.
export function penPairs(ch, count) {
  const base = ch.normalize('NFD')[0]
  const order = base === 'K' ? [0,1,2,4,3,5] : /[Xx]/.test(base) ? [0,2,1,3] : null
  const extra = ch === base ? 0 : ch.normalize('NFD')[1] === '\u0308' ? 2 : 1
  const paired = /^[a-zA-Z0-9!?&.,:;…_–-]$/.test(base) ? count - extra : 0
  const pairs = []
  for (let i = 0; i < count;) {
    const first = order?.[i] ?? i
    if (i + 1 < paired) {
      pairs.push([first, order?.[i+1] ?? i+1])
      i += 2
    } else {
      pairs.push([first])
      i++
    }
  }
  return pairs
}

// Only the built-in Offgrid master uses this M/L/C encoding. Synchronise
// corresponding straights and bends, even where the inner and outer arcs
// have different numbers of cubic segments. A whole-path length fraction
// would let the inside tip get ahead of the outside one on long straights.
function spans(path) {
  const runs = []
  let last
  for (const [,op,data] of path.matchAll(/([MLC])([^MLC]+)/g)) {
    const p = data.trim().split(/ +/).map(Number)
    if (op !== 'M') {
      if (op !== 'C' || !runs.at(-1)?.curve) runs.push({ curve: op === 'C', segments: [], length: 0 })
      const run = runs.at(-1)
      const segment = [...last, ...p]
      run.segments.push(segment)
      for (let i = 2; i < segment.length; i += 2)
        run.length += Math.hypot(segment[i] - segment[i-2], segment[i+1] - segment[i-1])
    }
    last = p.slice(-2)
  }
  return runs
}

function sample({ segments }, fraction) {
  const at = fraction * segments.length
  const i = Math.min(segments.length - 1, Math.floor(at))
  const p = segments[i], t = at - i, u = 1 - t
  if (p.length === 4) return [u*p[0] + t*p[2], u*p[1] + t*p[3]]
  const axis = k => u**3*p[k] + 3*u*t*(u*p[k+2] + t*p[k+4]) + t**3*p[k+6]
  return [axis(0), axis(1)]
}

export function rotaryPaths(box) {
  const paths = [], { scale, offgrid } = box
  // The narrowest paired stroke has a half-gap of about 34 font units.
  // Fit a single socket size to the job so it stays constant through curves.
  const gauge = Math.min(1, 33 * scale / .024)
  for (const { key, x, z } of box.solidGlyphs()) {
    const ch = key.slice(key.indexOf(':') + 1)
    const strokes = offgrid[ch].split(/(?=M)/).map(spans)
    for (const [first, second] of penPairs(ch, strokes.length)) {
      const path = []
      const mate = strokes[second]
      for (const [i, a] of strokes[first].entries()) {
        const b = mate?.[i]
        const count = Math.max(2, Math.ceil(Math.max(a.length, b?.length ?? 0) / 5))
        for (let j = i ? 1 : 0; j <= count; j++) {
          const [ax, ay] = sample(a, j / count)
          const [bx, by] = b ? sample(b, j / count) : [ax, ay]
          const nib = b
            ? { x: (bx - ax) * scale / 2, z: (ay - by) * scale / 2, solo: 0, gauge }
            : { x: .036, z: 0, solo: 1, gauge }
          path.push({ x: x + ax * scale + nib.x, z: z + (700 - ay) * scale + nib.z, nib })
        }
      }
      paths.push(path)
    }
  }
  return paths
}
