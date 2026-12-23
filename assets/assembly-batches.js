import { Vector3 } from '../animation/vendor.js?v=6'

// Cycles duplicates vertices at UV seams and drops degenerate faces.
// Associate each baked vertex with its original component just once.
function vertexOffsets(geometry, ranges) {
  const offsets = new Array(ranges.reduce((max, range) => Math.max(max, range.end), 0))
  for (const { offset, start, end } of ranges) offsets.fill(offset, start, end)
  const source = geometry.userData.assemblySource
  return source ? Array.from(source, i => offsets[i]) : offsets
}

// One finish can span several mechanical components. Preserve the existing
// draw calls, mesh paths and UVs by moving their independent vertices only
// for the switch draw.
export function slideBatches(groups, parts, slide) {
  const tracks = new Map()
  function track(key) {
    if (!tracks.has(key)) tracks.set(key, [{ position: new Vector3() }])
    return tracks.get(key)
  }
  const batches = []
  for (const group of groups) {
    for (const mesh of group.children) {
      const { assemblyKey, assemblyRanges } = mesh.userData
      if (assemblyKey) track(assemblyKey).push(mesh)
      if (!assemblyRanges?.length) continue
      const ranges = assemblyRanges.map(([key, start, end]) => ({
        offset: track(key)[0].position, start, end,
      }))
      batches.push({ mesh, ranges, culling: mesh.frustumCulled })
    }
  }

  parts.syncAssembly = () => {
    for (const batch of batches) {
      const { mesh, ranges } = batch
      const geometry = mesh.geometry
      const position = geometry.attributes.position
      // A lightmap can arrive mid-switch with a fresh position buffer.
      if (batch.position !== position) {
        batch.position = position
        batch.rest = position.array.slice()
        batch.offsets = vertexOffsets(geometry, ranges)
        if (!geometry.boundingSphere) geometry.computeBoundingSphere()
      }
      const xyz = position.array
      const moved = ranges.some(range => range.offset.lengthSq())
      if (!moved && !batch.moved) continue
      if (moved) {
        for (let i = 0; i < position.count; i++) {
          const offset = batch.offsets[i]
          if (!offset) continue
          const j = i * 3
          xyz[j] = batch.rest[j] + offset.x
          xyz[j + 1] = batch.rest[j + 1] + offset.y
          xyz[j + 2] = batch.rest[j + 2] + offset.z
        }
      } else xyz.set(batch.rest)
      batch.moved = moved
      mesh.frustumCulled = moved ? false : batch.culling
      position.needsUpdate = true
    }
  }
  return (key, ...timing) => slide(track(key), ...timing)
}
