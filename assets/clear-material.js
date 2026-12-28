import * as T from '../animation/vendor.js?v=6'
import { drawMark } from '../animation/process.js'
import { materialInk } from '../animation/ink-color.js'

// A material batch can contain several separate letters. Split at gaps
// in the indexed extrusion rings, then group touching bounds across all
// batches so welded strokes, overprints and the live tip move together.
function printedPieces(strands) {
  const pieces = []
  for (const strand of strands) {
    const { index, drawRange } = strand.mesh.geometry
    const pos = strand.source.position
    const end = Math.min(index.count, drawRange.start + drawRange.count)
    function add(start, stop) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
      for (let i = start; i < stop; i++) {
        x0 = Math.min(x0, pos.getX(i))
        x1 = Math.max(x1, pos.getX(i))
        z0 = Math.min(z0, pos.getZ(i))
        z1 = Math.max(z1, pos.getZ(i))
      }
      let spans = [{ strand, start, stop }]
      for (let j = pieces.length - 1; j >= 0; j--) {
        const p = pieces[j]
        if (p.x1 < x0 || p.x0 > x1 || p.z1 < z0 || p.z0 > z1) continue
        x0 = Math.min(x0, p.x0)
        x1 = Math.max(x1, p.x1)
        z0 = Math.min(z0, p.z0)
        z1 = Math.max(z1, p.z1)
        if (p.spans.length > spans.length) [spans, p.spans] = [p.spans, spans]
        for (const span of p.spans) spans.push(span)
        pieces.splice(j, 1)
      }
      pieces.push({ x0, x1, z0, z1, spans })
    }
    let start = 0, stop = 0
    for (let i = drawRange.start; i < end; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
      if (stop && Math.min(a, b, c) >= stop) {
        add(start, stop)
        start = stop
      }
      stop = Math.max(stop, a + 1, b + 1, c + 1)
    }
    if (stop) add(start, stop)
  }
  return pieces
}

// The print follows the plate up to the snap. Free pieces get a small
// difference in launch speed and spin from where they sat on the sheet.
export function releaseFilament(model) {
  const layers = model.getObjectByName('Filament')?.parent
  const strands = (layers?.children ?? []).filter(m => m.visible).map(part => {
    const mesh = part.clone(false)
    mesh.geometry = part.geometry.clone()
    mesh.frustumCulled = false
    return { source: part.geometry.attributes, mesh }
  })
  const pieces = printedPieces(strands)
  let flexed = false
  return {
    draw({ hide, attach }, time, rise, angle) {
      if (!layers) return
      hide(layers)
      // A short push, then free flight. Pitch the leading edge down as
      // it clears the front rail and settle flat on the table.
      const push = .22
      const travel = 7.6 * (time < push ? time * time / (2 * push) : time - push / 2)
      const height = Math.max(-.32, rise + time * (.97 - 2.55 * time))
      const settle = Math.min(1, (height + .32) / .34)
      const pitch = angle * settle
      const amplitude = .15 * (1 - Math.exp(-36 * time)) ** 2 * Math.exp(-5 * time) * settle
      const phase = time * 26
      // Before release the whole print follows the rigid plate.
      const deform = time > 0 || flexed
      flexed = time > 0
      if (deform) for (const { x0, x1, z0, z1, spans } of pieces) {
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
        const impulse = Math.sin(5.2 * cx + 2.3 * cz)
        const yaw = .58 * time * impulse / Math.max(1, x1 - x0, z1 - z0)
        const cos = Math.cos(yaw), sin = Math.sin(yaw)
        const drift = .21 * time * cx
        const lead = travel * (.105 * impulse + .09 * cz)
        for (const { strand, start, stop } of spans) {
          const { position: rest, normal: axis } = strand.source
          const { position, normal } = strand.mesh.geometry.attributes
          for (let i = start; i < stop; i++) {
            const x = rest.getX(i), z = rest.getZ(i)
            const a = 4.3 * x + 3.1 * z - phase
            const b = 5.6 * z + .7 * phase
            const bend = amplitude * (.72 * Math.sin(a) + .28 * Math.sin(b))
            position.setXYZ(i, cx + drift + cos*(x-cx) - sin*(z-cz), rest.getY(i) + bend,
              cz + lead + sin*(x-cx) + cos*(z-cz))
            // Transform the existing surface normals along with the wave.
            const slope = amplitude * .72 * Math.cos(a)
            const ny = axis.getY(i)
            const nx = axis.getX(i) - ny * 4.3 * slope
            const nz = axis.getZ(i) - ny * (3.1 * slope + amplitude * .28 * 5.6 * Math.cos(b))
            const length = Math.sqrt(nx*nx + ny*ny + nz*nz) || 1
            normal.setXYZ(i, (nx*cos - nz*sin) / length, ny / length, (nx*sin + nz*cos) / length)
          }
        }
      }
      for (const { mesh } of strands) {
        const { position, normal } = mesh.geometry.attributes
        mesh.rotation.x = -pitch
        mesh.position.set(0, height + .326 * (1 - Math.cos(pitch)), travel + .326 * Math.sin(pitch))
        if (deform) position.needsUpdate = normal.needsUpdate = true
        attach(mesh)
      }
    },
    dispose() { for (const { mesh } of strands) mesh.geometry.dispose() },
  }
}

// Unpick from the last puncture of each run. The standing loop shortens
// and sinks into the fabric as the thread is drawn through the next hole.
export function unpick(model, fresh, frozen) {
  const { shot, point } = frozen
  const { width, depth } = shot.timeline.bed
  const sheet = model.getObjectByName('A4_2')
  const canvas = document.createElement('canvas')
  canvas.width = fresh.image.width
  canvas.height = fresh.image.height
  const ctx = canvas.getContext('2d', { alpha: false, colorSpace: fresh.colorSpace })
  const map = new T.CanvasTexture(canvas)
  map.flipY = false
  map.colorSpace = fresh.colorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  // The frozen sheet contains finished passes and only the hits already
  // made on the current one. A thread change starts a separate loose end.
  const runs = []
  for (let i = shot.layerStart; i <= shot.index; i++) {
    let run
    for (const d of shot.timeline.clips[i].dabs ?? []) {
      if (i === shot.index && d.time > point.time) break
      if (!run || d.a === d.b || run.color !== d.color) {
        run = { color: d.color, marks: [], remaining: -1 }
        runs.push(run)
      }
      run.marks.push(d)
    }
  }
  for (const [i, run] of runs.entries()) {
    run.start = .015 + .55 * (runs.length - i - 1) / Math.max(1, runs.length - 1)
    run.end = run.start + Math.min(.415, .18 + run.marks.length * .005)
  }
  let previous, spool, angle
  const loops = []
  const count = 20, sides = 6
  function loop(index) {
    if (loops[index]) return loops[index]
    const geo = new T.BufferGeometry()
    const xyz = new T.Float32BufferAttribute(new Float32Array((count + 1)*sides*3), 3)
    const triangles = []
    for (let j = 0; j < count; j++) for (let k = 0; k < sides; k++) {
      const a = j*sides + k, b = j*sides + (k+1)%sides
      triangles.push(a, b, a+sides, b, b+sides, a+sides)
    }
    geo.setAttribute('position', xyz)
    geo.setIndex(triangles)
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .62 }))
    mesh.castShadow = true
    mesh.frustumCulled = false
    loops.push(mesh)
    return mesh
  }
  return {
    draw({ parts, ramp, t, attach }) {
      previous = sheet.material.map
      sheet.material.map = map
      const speed = ramp(.035, .96)
      spool = parts.spool
      angle = spool.rotation.y
      spool.rotation.y += speed * 8
      // Between punctures only the raised thread moves. Avoid another
      // full fabric upload until at least one stitched segment comes free.
      let dirty = !canvas.version
      let active = 0
      for (const [i, run] of runs.entries()) {
        const row = run.marks
        const pull = ramp(run.start, run.end)
        const stop = Math.floor((1 - pull) * row.length)
        if (stop !== run.remaining) dirty = true
        run.remaining = stop
        if (stop >= row.length || pull === 1 || active >= 48) continue
        const d = row[stop]
        const end = row[Math.min(row.length - 1, stop + 4)].b
        const tension = Math.sqrt(Math.sin(Math.PI * pull))
        const mesh = loop(active++)
        mesh.material.color.set(materialInk(d.color))
        const pos = mesh.geometry.attributes.position
        const r = d.w * (d.tool === 'Satin' ? .92 : .52) * tension
        // Keep both ends in existing punctures, even on a wide zigzag.
        const { x, z } = d.a
        for (let j = 0; j <= count; j++) {
          const f = j/count, arch = Math.sin(Math.PI*f) * tension
          const height = arch * (.094 + .026 * Math.sin(26*t+i))
          for (let k = 0; k < sides; k++) {
            const a = Math.PI * 2 * k / sides
            pos.setXYZ(j*sides+k, x+(end.x-x)*f + arch*.04 + r*Math.cos(a),
              .326+height + r*Math.sin(a)*Math.sin(f*Math.PI),
              z+(end.z-z)*f - arch*.029 + r*Math.sin(a)*Math.cos(f*Math.PI))
          }
        }
        pos.needsUpdate = true
        mesh.geometry.computeVertexNormals()
        attach(mesh)
      }
      if (!dirty) return
      ctx.setTransform(1,0,0,1,0,0)
      ctx.drawImage(fresh.image, 0, 0)
      ctx.setTransform(canvas.width/width, 0, 0, canvas.height/depth, canvas.width/2, canvas.height/2)
      for (const run of runs)
        for (let j = 0; j < run.remaining; j++) drawMark(ctx, run.marks[j])
      canvas.version = (canvas.version ?? 0) + 1
      map.needsUpdate = true
    },
    restore() { sheet.material.map = previous; spool.rotation.y = angle },
    dispose() {
      for (const mesh of loops) { mesh.geometry.dispose(); mesh.material.dispose() }
      map.dispose()
    },
  }
}
