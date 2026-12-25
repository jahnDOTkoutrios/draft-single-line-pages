// The carriage can reach this part of the bed. Use the same limits for
// automatic fitting, moving a drawing and dragging its corners.
export const area = { left: -1.38, top: -0.55, width: 2.76, height: 1.42 }

export function resizeBox(box, corner, factor) {
  const { origin, width, height, size } = box
  const left = corner === 0 || corner === 3
  const top = corner < 2
  const x = origin.x + (left ? width : 0)
  const z = origin.z + (top ? height : 0)
  // Hold the opposite corner fixed, even when reaching the edge of the bed.
  // A single bar or dash can have zero ink width or height.
  const roomX = left ? x - area.left : area.left + area.width - x
  const roomZ = top ? z - area.top : area.top + area.height - z
  const ratio = Math.max(10 / size, Math.min(factor, 100 / size,
    width ? roomX / width : Infinity, height ? roomZ / height : Infinity))
  return {
    x: x - (left ? width * ratio : 0),
    z: z - (top ? height * ratio : 0),
    size: size * ratio,
  }
}

// Placement uses an orthographic camera. Save its two projected paper axes
// at pointer-down so movement and resizing work in both angled and flat views.
export function placementFrame(box, project) {
  const { x, z } = box.origin
  const [ox, oy] = project(x, z)
  const [xx, xy] = project(x + 1, z)
  const [zx, zy] = project(x, z + 1)
  const a = xx - ox, b = xy - oy, c = zx - ox, d = zy - oy
  const unitX = Math.hypot(a, b), unitZ = Math.hypot(c, d)
  const point = (u, v) => [ox + a * u + c * v, oy + b * u + d * v]
  // Keep the grips off the strokes and leave a draggable middle on tiny text.
  const padX = Math.max(6 / unitX, (32 / unitX - box.width) / 2)
  const padZ = Math.max(6 / unitZ, (32 / unitZ - box.height) / 2)
  const right = box.width + padX, bottom = box.height + padZ
  const corners = [
    point(-padX, -padZ), point(right, -padZ), point(right, bottom), point(-padX, bottom),
  ]
  const [cx, cy] = point(box.width / 2, box.height / 2)
  const det = a * d - b * c
  const unproject = (dx, dy) => [(d * dx - c * dy) / det, (a * dy - b * dx) / det]
  function hit(px, py, touch) {
    let nearest = Math.min(touch ? 23 : 12, Math.hypot(px - cx, py - cy))
    let corner = -1
    corners.forEach(([u, v], i) => {
      const distance = Math.hypot(px - u, py - v)
      if (distance < nearest) {
        nearest = distance
        corner = i
      }
    })
    if (corner !== -1) return corner
    const [u, v] = unproject(px - ox, py - oy)
    if (u >= -padX && u <= right && v >= -padZ && v <= bottom) return 'move'
    return null
  }
  function moveAxis(dx, dy) {
    const [u, v] = unproject(dx, dy)
    return Math.abs(u) >= Math.abs(v) ? 'x' : 'z'
  }
  function drag(handle, dx, dy, axis) {
    if (handle === 'move') {
      const [u, v] = unproject(dx, dy)
      const midX = area.left + (area.width - box.width) / 2
      const midZ = area.top + (area.height - box.height) / 2
      return {
        x: axis === 'z' ? x : Math.abs(x + u - midX) * unitX < 4 ? midX : x + u,
        z: axis === 'x' ? z : Math.abs(z + v - midZ) * unitZ < 4 ? midZ : z + v,
      }
    }
    // Project the pointer delta onto the ink diagonal. Grabbing a handle
    // slightly off-centre must not jump the text or distort the letterforms.
    const w = handle === 0 || handle === 3 ? -box.width : box.width
    const h = handle < 2 ? -box.height : box.height
    const u = a * w + c * h, v = b * w + d * h
    const factor = 1 + (dx * u + dy * v) / (u * u + v * v || 1)
    return resizeBox(box, handle, factor)
  }
  return { corners, matrix: [a, b, c, d, ox, oy], hit, moveAxis, drag }
}
