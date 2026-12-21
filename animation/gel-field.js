// Triangulate the upper and lower halves of a bead or solid outline.
export function meshField({ grid, cols, rows }, { pos, normal, indices, strips }) {
  const edgeCache = new Map(),
    vertexCache = new Map()
  function crossing(a, b) {
    const id = Math.min(a, b) * cols * rows + Math.max(a, b)
    if (edgeCache.has(id)) return edgeCache.get(id)
    const p = grid[a],
      q = grid[b],
      t = p.d / (p.d - q.d)
    const plen = Math.hypot(p.nx, p.nz) || 1,
      qlen = Math.hypot(q.nx, q.nz) || 1
    grid.push({
      x: p.x + (q.x - p.x) * t,
      z: p.z + (q.z - p.z) * t,
      d: 0,
      nx: ((1 - t) * p.nx) / plen + (t * q.nx) / qlen,
      nz: ((1 - t) * p.nz) / plen + (t * q.nz) / qlen,
    })
    const v = grid.length - 1
    edgeCache.set(id, v)
    return v
  }
  function vertex(id, side) {
    // The trace mesh welds both halves around the contour. Live solids
    // keep the two rows separate for their advancing front.
    const sharedRim = !strips && grid[id].d === 0
    const k = 2 * id + Number(side > 0 && !sharedRim)
    if (vertexCache.has(k)) return vertexCache.get(k)
    const p = grid[id],
      y = p.y || 0
    const n = pos.length / 3
    pos.push(p.x, side * y, p.z)
    const ny = p.ny || 0
    const length = Math.hypot(p.nx, ny, p.nz) || 1
    normal.push(-p.nx / length, (side * ny) / length, -p.nz / length)
    vertexCache.set(k, n)
    return n
  }
  function face(a, b, c) {
    const corners = [a, b, c],
      polygon = []
    for (let i = 0; i < 3; i++) {
      const v = corners[i],
        next = corners[(i + 1) % 3]
      const inside = grid[v].d > 0
      if (inside) polygon.push(v)
      if (inside !== grid[next].d > 0) polygon.push(crossing(v, next))
    }
    for (let i = 1; i + 1 < polygon.length; i++) {
      const [u, v, w] = [polygon[0], polygon[i], polygon[i + 1]]
      indices.push(vertex(u, 1), vertex(v, 1), vertex(w, 1), vertex(w, -1), vertex(v, -1), vertex(u, -1))
    }
  }
  for (let j = 0; j < rows - 1; j++) {
    let run
    for (let n = 0; n < cols - 1; n++) {
      const i = j % 2 ? cols - 2 - n : n,
        a = j * cols + i,
        before = indices.length
      face(a, a + cols, a + 1)
      face(a + 1, a + cols, a + cols + 1)
      if (!strips) continue
      if (before === indices.length) {
        run = null
        continue
      }
      if (!run) {
        run = []
        strips.push(run)
      }
      const p = grid[a],
        q = grid[a + cols + 1]
      const y = ((p.y || 0) + (q.y || 0)) / 2
      run.push({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, y, end: indices.length })
    }
  }
}
