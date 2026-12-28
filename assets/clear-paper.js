import * as T from '../animation/vendor.js?v=6'

// Integrate the local slope along each strip. This keeps lettering at its
// original length even on the curved part passing over the front lip.
function sheet(width, depth, map) {
  const cols = 12, rows = 72
  const geometry = new T.PlaneGeometry(width, depth, cols, rows)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
  const material = new T.MeshStandardMaterial({ map, roughness: .86, side: T.DoubleSide })
  const mesh = new T.Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  function feed(travel, tension) {
    const ds = depth / rows
    for (let col = 0; col <= cols; col++) {
      const across = 2 * col / cols - 1
      const edge = across ** 2
      // Integrate from the bed's centre, including the part of the arc
      // already passed by the trailing edge as the sheet leaves the table.
      for (const side of [-1, 1]) {
        const centre = Math.round((depth / 2 - travel) / ds)
        let z = travel + centre * ds - depth / 2, y = .326
        for (let row = centre; side > 0 ? row <= rows : row >= 0; row += side) {
          const v = row / rows
          const lip = Math.abs(travel + (v - .5) * depth) - depth / 2
          const roll = Math.min(1, Math.max(0, (lip + .29) / .62))
          const bow = Math.sin(Math.PI * v)
          const wave = .026 * (1 + .33 * across)
          const flex = tension * (bow * wave + .006 + .012 * edge * v)
          if (row >= 0 && row <= rows)
            position.setXYZ(row * (cols + 1) + col, across * width / 2, y + flex, z)
          const slope = tension * ((.49 + edge * .11) * Math.sin(Math.PI * roll)
            - .73 * Math.min(1, Math.max(0, (lip - .53) * 2)))
          y = Math.max(.012, y + ds * Math.sin(slope))
          z += side * ds * Math.cos(slope)
        }
      }
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
  }
  return { mesh, feed, dispose() { geometry.dispose(); material.dispose() } }
}

export function paperFeed(bed, map, fresh) {
  const old = sheet(bed.width, bed.depth, map)
  const next = sheet(bed.width, bed.depth, fresh)
  return {
    draw({ model, t, ramp: ease, move, hide, attach, shade }) {
      const open = ease(0, .16) * (1 - ease(.84, 1))
      for (const part of model.children) {
        if (!/^(Paper_stop|Pin)/.test(part.name)) continue
        const side = Math.sign(part.position.x)
        move(part, side * .16 * open, .058 * open, 0)
      }
      hide(model.getObjectByName('A4'))
      // Loose paper accelerates out first, then a second sheet squares up.
      const out = 8 * Math.max(0, (t - .12) / .74) ** 2.5
      const incoming = -8 * Math.max(0, (.86 - t) / .74) ** 2.5
      shade(out, incoming)
      if (out < 8) {
        old.feed(out, open)
        attach(old.mesh)
      }
      if (incoming > -8) {
        next.feed(incoming, open)
        attach(next.mesh)
      }
    },
    dispose() { old.dispose(); next.dispose() },
  }
}
