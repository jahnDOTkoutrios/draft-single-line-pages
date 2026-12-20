import * as T from './vendor.js?v=6'
// The existing Three.js engine bundle also supplies the glTF physical material.
import { Qa as MeshPhysicalMaterial } from './engine-chunk.js'
import { gelKey } from './gel-light.js?v=3'
import { crest, outlet, solidFront, strandEnds, wetFoot } from './gel-flow.js?v=5'
import { gelPigment, pigmentAttributes } from './gel-pigment.js?v=1'
import { roundTip } from './gel-round.js?v=2'
import { defaultGelForm } from './gel-profiles.js?v=3'
import { penAt } from './sequence.js?v=20'

const finishes = {
  // Roughness, metallic component, satin sheen, clear coating.
  'Satin silicone': [0.54, 0, 0.26, 0.10],
  'Matte silicone': [0.86, 0, 0.21, 0.025],
  'Polished silicone': [0.24, 0, 0.12, 0.53],
  'Soft rubber': [0.95, 0, 0.39, 0.015],
  'Pearl silicone': [0.43, 0.22, 0.56, 0.27],
}

// Keep a broad, view-dependent roll of light on the lit silhouette.
// Use the actual shadow-casting lamp so the edge follows the orbit.
function softEdge(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
      #if NUM_DIR_LIGHTS > 0
        float glancing = 1.0 - saturate(dot(normal, geometryViewDir));
        float wrap = smoothstep(-0.45,0.65,dot(normal,directionalLights[0].direction));
        // The refractive tank can only sample opaque objects. Approximate
        // light passing through thin silicone here so it stays in that pass.
        vec3 tint = sqrt(diffuse);
        float scatter = (1.0 - 0.6 * roughness) * (0.13 + 0.42 * glancing);
        outgoingLight += tint * scatter + diffuse * (0.05 + 0.08 * wrap);
        vec3 highlight = mix(vec3(0.67,0.87,1.0),tint,0.25);
        outgoingLight += highlight * glancing * glancing * (0.10 + 0.60 * wrap);
      #endif
      #include <opaque_fragment>
    `,
  )
}

function silicone() {
  // All finishes use both lobes. Include them when compiling the empty tank,
  // before the first drop gets its exact material and colour.
  const material = new MeshPhysicalMaterial({ vertexColors: true, sheen: 0.26, clearcoat: 0.1 })
  material.onBeforeCompile = softEdge
  material.sheenColor.setHex(0xc1e8fb)
  material.sheenRoughness = 0.58
  material.specularColor.setHex(0xe0f3ff)
  return material
}

function finishValues(tool, target = new T.Vector3()) {
  const [roughness, metalness, , coating] = finishes[tool] || finishes['Satin silicone']
  return target.set(roughness, metalness, coating + (1 - coating) * (1 - roughness))
}

function applyFinish(material, color, values) {
  material.color.set(color)
  material.emissive.copy(material.color).multiplyScalar(0.065)
  material.roughness = values.x
  material.metalness = values.y
  material.clearcoat = values.z
  material.clearcoatRoughness = values.x * 0.36
  return material
}

const values = new T.Vector3()
function finish(material, tool, color, sample) {
  material.sheen = (finishes[tool] || finishes['Satin silicone'])[2]
  if (sample) return applyFinish(material, sample.color, sample.finish)
  return applyFinish(material, color, finishValues(tool, values))
}

// Simulate the longer path through pigmented silicone on the side facing
// away from the key. This soft falloff is fixed to the bed. The physical
// material still reflects the room and lights as the camera moves.
const key = new T.Vector3(...gelKey).normalize()
function absorption(normals, ratio, attribute) {
  // The path tracer merges these with white RGBA attributes on the chassis.
  const rgb = attribute?.array ?? new Float32Array(normals.count * 4)
  const n = new T.Vector3()
  for (let i = 0; i < normals.count; i++) {
    n.fromBufferAttribute(normals, i)
    n.y *= ratio
    const light = T.MathUtils.smoothstep(n.normalize().dot(key), -0.5, 0.82)
    rgb[i * 4] = 0.36 + 0.64 * light
    rgb[i * 4 + 1] = 0.47 + 0.53 * light
    rgb[i * 4 + 2] = 0.68 + 0.32 * light
    rgb[i * 4 + 3] = 1
  }
  if (!attribute) return new T.Float32BufferAttribute(rgb, 4)
  attribute.needsUpdate = true
  return attribute
}

// The walls and top of the bath share a closed volume. Estimate the light
// path to the opposite face along the view ray for a cool, deeper centre
// and a clearer meniscus. This also follows the fill height during a drain.
function suspension(material, half) {
  material.onBeforeCompile = shader => {
    shader.uniforms.bathHalf = { value: half }
    shader.vertexShader = 'varying vec3 tankPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n tankPoint = position * vec3(1., modelMatrix[1].y, 1.);',
    )
    shader.fragmentShader = `
      varying vec3 tankPoint;
      uniform vec3 bathHalf;
    ` + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
        vec3 ray = inverseTransformDirection(geometryViewDir,viewMatrix);
        vec3 centre = tankPoint - vec3(0.,bathHalf.y,0.);
        vec3 exitDistance = (bathHalf + sign(ray) * centre) / max(abs(ray),vec3(0.0001));
        float distanceInGel = max(0.,min(exitDistance.x,min(exitDistance.y,exitDistance.z)));
        vec3 transmittance = exp(-distanceInGel * vec3(.32,.21,.115));
        vec3 scatter = vec3(.038,.148,.27);
        outgoingLight = mix(scatter,outgoingLight,transmittance);
        float edge = 1.0 - saturate(dot(normal,geometryViewDir));
        float surface = smoothstep(-.012,.012,tankPoint.y-2.0*bathHalf.y);
        outgoingLight += vec3(.52,.87,1.)*surface*edge*edge*.31;
        #include <opaque_fragment>
      `,
    )
  }
}

function closure(parent, geometry) {
  const mesh = new T.Mesh(geometry, parent.material)
  mesh.name = 'GelPrint'
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

// Caps normally inherit their parent's finish. A multicolour body has
// neutral material, so its temporary tip needs the last ring's pigment.
function tintCap(cap, sample) {
  if (cap.material === cap.parent.material) cap.material = cap.material.clone()
  cap.material.name = 'Finish'
  applyFinish(cap.material, sample.color, sample.finish)
}

function showRoundTip(piece, ring) {
  const { pos, normal, indices } = roundTip(ring)
  let wall = piece.wall
  if (!wall) {
    const geo = new T.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    wall = piece.wall = closure(piece.mesh, geo)
  } else {
    const { position, normal: surface } = wall.geometry.attributes
    position.array.set(pos)
    surface.array.set(normal)
    position.needsUpdate = surface.needsUpdate = true
  }
  const geo = wall.geometry
  geo.setAttribute('color', absorption(geo.attributes.normal, 1, geo.attributes.color))
  geo.computeBoundingSphere()
  wall.visible = true
}

// Keep one reusable buffer per printed colour. The exposed scan line
// can cross several disconnected parts of a glyph, including its holes.
function showFront(piece, edges) {
  const { mesh, offset, limit, body } = piece
  const { pos, normal: surface } = body.shape
  const owns = edge => edge.offset >= offset && edge.offset < limit
  let count = 0
  for (const edge of edges.values()) if (owns(edge)) count += edge.faces.length
  if (!count) return
  const wall = piece.wall ??= closure(mesh, new T.BufferGeometry())
  const geo = wall.geometry
  if (!geo.attributes.position || geo.attributes.position.count < count) {
    geo.dispose()
    const capacity = T.MathUtils.ceilPowerOfTwo(count)
    for (const attr of ['position', 'normal'])
      geo.setAttribute(attr, new T.Float32BufferAttribute(capacity * 3, 3))
    // Ultra export crops the spare part of indexed buffers to drawRange.
    geo.setIndex(Array.from({ length: capacity }, (_, i) => i))
    geo.deleteAttribute('color')
    if (mesh.geometry.attributes.gelFinish) {
      geo.setAttribute('color', new T.Float32BufferAttribute(capacity * 4, 4))
      geo.setAttribute('gelFinish', new T.Float32BufferAttribute(capacity * 3, 3))
    }
  }
  const { position, normal, color } = geo.attributes
  const axis = new T.Vector3(), n = new T.Vector3()
  let cursor = 0
  for (const edge of edges.values()) {
    if (!owns(edge)) continue
    const { a, b } = edge
    const dx = pos[3 * b] - pos[3 * a], dz = pos[3 * b + 2] - pos[3 * a + 2]
    axis.set(-dz, 0, dx).normalize()
    for (const v of edge.faces) {
      position.setXYZ(cursor, pos[3 * v], pos[3 * v + 1], pos[3 * v + 2])
      // Roll the shading into the adjoining silicone on both faces.
      n.fromArray(surface, 3 * v)
      n.addScaledVector(axis, Math.max(.25, .35 - n.dot(axis))).normalize()
      if (geo.attributes.gelFinish) {
        color.copyAt(cursor, mesh.geometry.attributes.color, v)
        geo.attributes.gelFinish.copyAt(cursor, mesh.geometry.attributes.gelFinish, v)
      }
      normal.setXYZ(cursor++, n.x, n.y, n.z)
    }
  }
  position.needsUpdate = normal.needsUpdate = true
  if (!geo.attributes.gelFinish) geo.setAttribute('color', absorption(normal, body.scale / body.height, color))
  geo.setDrawRange(0, cursor)
  geo.computeBoundingSphere()
  wall.visible = true
}

// A mesh's ordered triangles correspond to needle positions in the clip.
// Draw ranges support reverse seeks, interrupted passes and layered colours.
function deposits(root) {
  const buffers = new WeakMap(),
    clips = new Map(),
    rims = new WeakMap()
  const pigments = new WeakMap()
  const foot = wetFoot()
  const dome = new T.SphereGeometry(1, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2)
  dome.setAttribute('color', absorption(dome.attributes.normal, 1))
  const stream = new T.Mesh(foot.geometry, silicone())
  stream.geometry.setAttribute('color', new T.Float32BufferAttribute(foot.geometry.attributes.position.count * 4, 4))
  stream.name = 'GelPrint'
  stream.visible = false
  stream.receiveShadow = true
  root.add(stream)
  const bead = new T.Mesh(new T.SphereGeometry(1, 32, 16), silicone())
  bead.geometry.setAttribute('color', absorption(bead.geometry.attributes.normal, 1))
  bead.name = 'GelPrint'
  bead.castShadow = bead.receiveShadow = true
  bead.visible = false
  root.add(bead)
  function makeRim(body, source, pigment) {
    const { shape } = body, ratio = body.scale / body.height
    // Ink changes and repeated letters share the same buffers. Each
    // coloured section only needs a separate index range and transform.
    let data = rims.get(shape)
    if (!data) {
      const { pos, normal, indices, ...ranges } = crest(shape)
      const template = new T.BufferGeometry()
      template.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      template.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
      template.setIndex(indices)
      data = { template, ...ranges }
      rims.set(shape, data)
    }
    const { template } = data
    const geo = new T.BufferGeometry()
    if (data.ratio !== ratio) {
      data.ratio = ratio
      data.tint = absorption(template.attributes.normal, ratio)
    }
    geo.setAttribute('position', template.attributes.position)
    geo.setAttribute('normal', template.attributes.normal)
    const mixed = pigment && pigmentAttributes(data.tint, body, pigment, data.sides)
    geo.setAttribute('color', mixed?.color ?? data.tint)
    if (mixed) geo.setAttribute('gelFinish', mixed.finish)
    geo.setIndex(template.index)
    const mesh = new T.Mesh(geo, source.material)
    mesh.name = 'GelPrint'
    mesh.position.copy(source.position)
    mesh.scale.copy(source.scale)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
    return { mesh, data, ends: [], body, pigment }
  }
  // Close the two exposed sections of the rolled edge. The colour of each
  // end belongs to the material actually deposited there, even during a swap.
  function showRim(rim, start, end, cut) {
    const { mesh, data, ends } = rim
    const lower = data.covered[cut], upper = Math.min(cut, data.limit)
    const from = Math.max(start, lower), to = Math.min(end, upper)
    mesh.visible = to > from
    if (!mesh.visible) return
    mesh.geometry.setDrawRange(from * data.stride, (to - from) * data.stride)
    let count = 0
    function close(at) {
      if (!ends[count]) {
        const cap = new T.Mesh(bead.geometry, mesh.material)
        cap.name = 'GelPrint'
        cap.scale.setScalar(data.lip)
        mesh.add(cap)
        ends.push(cap)
      }
      const cap = ends[count++]
      if (rim.pigment) tintCap(cap, rim.pigment.at(rim.body.cuts[at].time))
      const { position, normal } = mesh.geometry.attributes
      const v = at * data.sides
      cap.position.fromBufferAttribute(position, v)
      cap.position.x -= data.lip * normal.getX(v)
      cap.position.z -= data.lip * normal.getZ(v)
      cap.visible = true
    }
    if (lower !== data.starts[lower] && from === lower) close(lower)
    if (upper < data.limit && upper !== data.starts[upper]) {
      if (to === upper) close(upper)
      if (from <= data.starts[upper] && data.starts[upper] < to) close(data.starts[upper])
    }
    for (let i = count; i < ends.length; i++) ends[i].visible = false
  }
  function build(clip, pigment) {
    const pieces = []
    for (const body of clip.bodies || []) {
      const { shape, scale, height, glyph } = body
      const front = clip.shot.gelForm === 'solid' ? solidFront(shape) : null
      if (!buffers.has(shape))
        buffers.set(shape, {
          position: new T.Float32BufferAttribute(shape.pos, 3),
          normal: new T.Float32BufferAttribute(shape.normal, 3),
        })
      const attributes = buffers.get(shape)
      // A shallow bath can compress the full text vertically. Inverse
      // scaling puts the normals back into the light's coordinate system.
      const ratio = scale / height
      if (attributes.ratio !== ratio) {
        attributes.ratio = ratio
        attributes.color = absorption(attributes.normal, ratio)
      }
      const mixed = pigment && pigmentAttributes(attributes.color, body, pigment)
      let start = 0
      while (start < body.cuts.length) {
        const { color, tool } = penAt(clip, body.cuts[start].time)
        let end = start + 1
        while (end < body.cuts.length) {
          const next = penAt(clip, body.cuts[end].time)
          if (next.color !== color || next.tool !== tool) break
          end++
        }
        const offset = start ? body.cuts[start - 1].end : 0
        const geo = new T.BufferGeometry()
        geo.setAttribute('position', attributes.position)
        geo.setAttribute('normal', attributes.normal)
        geo.setAttribute('color', mixed?.color ?? attributes.color)
        if (mixed) geo.setAttribute('gelFinish', mixed.finish)
        const limit = body.cuts[end - 1].end
        geo.setIndex(
          offset === 0 && limit === shape.indices.length ? shape.indices : shape.indices.slice(offset, limit),
        )
        const material = finish(silicone(), tool, color)
        if (pigment) {
          material.name = 'Mixed silicone'
          material.color.set(0xffffff)
          material.emissive.set(0)
        }
        const mesh = new T.Mesh(geo, material)
        // The underside is printed first and remains visible from above
        // until the nozzle finishes the upper face.
        if (shape.courses) mesh.material.side = T.DoubleSide
        mesh.position.set(glyph.x, 0.326 + body.elevation, glyph.z)
        mesh.scale.set(scale, height, scale)
        mesh.name = 'GelPrint'
        mesh.castShadow = mesh.receiveShadow = true
        root.add(mesh)
        pieces.push({ mesh, body, start, end, offset, limit, front })
        start = end
      }
    }
    return pieces
  }
  return (shot, tip, flow, form) => {
    stream.visible = bead.visible = false
    if (!shot.timeline) return
    // Close the growing strand at the needle, including between two samples.
    const live = shot.timeline.clips[shot.index]
    function mix(clip) {
      if (!shot.blender) return null
      if (!pigments.has(clip)) pigments.set(clip, gelPigment(clip, finishValues))
      return pigments.get(clip)
    }
    if (flow.radius) {
      const { tool, color } = penAt(live, tip.time)
      const sample = mix(live)?.tip(tip)
      foot.update(flow, form, tip.roll)
      const { normal, color: tint } = foot.geometry.attributes
      foot.geometry.setAttribute('color', absorption(normal, 1, tint))
      finish(stream.material, tool, color, sample)
      stream.position.set(tip.x, 0.326 + flow.h, tip.z)
      stream.visible = true
      if (flow.bead || flow.rim) {
        const radius = flow.bead || flow.radius * .97
        finish(bead.material, tool, color, sample)
        if (flow.bead) bead.position.set(tip.x, 0.326 + flow.h - flow.depth - radius, tip.z)
        else bead.position.set(tip.x + flow.x, 0.326 + flow.h - flow.depth, tip.z + flow.z)
        bead.scale.setScalar(radius * (1 - flow.release))
        bead.visible = true
      }
    }
    const active = new Set(shot.timeline.clips.slice(shot.layerStart, shot.index + 1))
    for (const [clip, pieces] of clips) {
      if (active.has(clip)) continue
      for (const { mesh, rim, wall } of pieces) {
        wall?.geometry.dispose()
        if (rim) {
          root.remove(rim.mesh)
          rim.mesh.geometry.dispose()
        }
        root.remove(mesh)
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      clips.delete(clip)
    }
    for (const clip of active) {
      const pigment = mix(clip)
      if (!clips.has(clip)) clips.set(clip, build(clip, pigment))
      const time = clip === shot.timeline.clips[shot.index] ? tip.time : clip.points.at(-1).time
      for (const piece of clips.get(clip)) {
        const { mesh, body, start, end, offset } = piece
        const { shape, cuts } = body
        let lo = 0,
          hi = cuts.length
        while (lo < hi) {
          const mid = (lo + hi) >> 1
          if (cuts[mid].time <= time + 1e-8) lo = mid + 1
          else hi = mid
        }
        const done = Math.min(end, lo)
        mesh.visible = done > start
        mesh.geometry.setDrawRange(0, mesh.visible ? cuts[done - 1].end - offset : 0)
        if (shape.tips) {
          // A stopped pass remains on the bed after the live nozzle leaves.
          // Only the colour owning the last deposited ring should close it.
          const ring = lo > start && lo <= end ? shape.tips[lo - 1] : null
          if (piece.tip === ring) continue
          piece.tip = ring
          if (ring) {
            showRoundTip(piece, ring)
            if (pigment) tintCap(piece.wall, pigment.at(cuts[lo - 1].time))
          } else if (piece.wall) piece.wall.visible = false
          continue
        }
        if (piece.front || clip.shot.gelForm === 'strand') {
          const progress = lo > start && lo < cuts.length ? cuts[lo - 1].end : 0
          if (progress === piece.progress) continue
          piece.progress = progress
          if (piece.wall) piece.wall.visible = false
          for (const cap of piece.caps ?? []) cap.visible = false
          if (!progress) continue
          if (piece.front) showFront(piece, piece.front(progress))
          else {
            const caps = piece.caps ??= []
            let n = 0
            for (const { offset: at, transform } of strandEnds(shape, progress)) {
              if (at < offset || at >= piece.limit) continue
              const cap = caps[n++] ??= closure(mesh, dome)
              cap.matrixAutoUpdate = false
              cap.matrix.copy(transform)
              cap.matrixWorldNeedsUpdate = true
              if (pigment) {
                const cut = cuts.find(c => c.end > at)
                tintCap(cap, pigment.at(cut.time))
              }
              cap.visible = true
            }
          }
          continue
        }
        if (shape.courses && lo > start && lo < cuts.length) {
          // A bottom face revealed triangle by triangle has an exposed
          // sawtooth edge. Close it once the first contour pass is down.
          piece.rim ??= makeRim(body, mesh, pigment)
          showRim(piece.rim, start, end, lo)
          if (lo < piece.rim.data.foundation) mesh.visible = false
        } else if (piece.rim) piece.rim.mesh.visible = false
      }
    }
  }
}

export function gel({ model, bed, group, plaque, detail }) {
  model.getObjectByName('A4').visible = false
  const w = bed.width,
    d = bed.depth,
    half = w / 2,
    front = d / 2,
    floor = 0.326,
    tank = 1.075
  const mat = (color, roughness = 0.45, metalness = 0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const shell = mat(0xf5f9ff, 0.24, 0.18),
    trim = mat(0x425060),
    dark = mat(0x273342)
  const steel = mat(0xd3e0ed, 0.21, 0.86),
    aqua = mat(0x43bce2),
    switchBlue = mat(0x227ca8)
  const tray = mat(0xf0faff, 0.46, 0.06),
    seal = mat(0x9caec0)
  shell.emissive.setHex(0x474e53)
  function piece(parent, geo, finish, x, y, z, name) {
    const mesh = new T.Mesh(geo, finish)
    mesh.position.set(x, y, z)
    mesh.castShadow = !finish.transparent
    mesh.receiveShadow = true
    if (name) mesh.name = name
    parent.add(mesh)
    return mesh
  }
  function box(parent, x, y, z, sx, sy, sz, r, finish, name) {
    const geo = r ? new T.RoundedBoxGeometry(sx, sy, sz, 2, r) : new T.BoxGeometry(sx, sy, sz)
    return piece(parent, geo, finish, x, y, z, name)
  }
  function cylinder(parent, x, y, z, top, bottom, height, finish, name) {
    return piece(parent, new T.CylinderGeometry(top, bottom, height, 32), finish, x, y, z, name)
  }
  box(model, 0, 0.11, 0, w + 0.86, 0.19, d + 0.83, 0.07, dark)
  box(model, 0, 0.235, 0, w + 0.95, 0.19, d + 0.88, 0.032, shell)
  box(model, 0, floor - 0.007, 0, w + 0.13, 0.037, d + 0.13, 0.018, seal)
  const diffuser = box(model, 0, floor + 0.008, 0, w + 0.054, 0.014, d + 0.054, 0.006, tray, 'BathTray')
  // Soft falloff from the frosted back edge to the front of the bath.
  const corners = diffuser.geometry.attributes.position
  const colours = new Float32Array(corners.count * 4)
  for (let i = 0; i < corners.count; i++) {
    const falloff = T.MathUtils.clamp(0.5 + 0.63 * corners.getX(i) / w + 0.37 * corners.getZ(i) / d, 0, 1)
    colours.set([1 - 0.5 * falloff, 1 - 0.31 * falloff, 1 - 0.16 * falloff, 1], 4 * i)
  }
  diffuser.geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 4))
  tray.vertexColors = true
  plaque({
    parent: model,
    x: -half + 0.4,
    y: 0.23,
    z: front + 0.441,
    width: 0.88,
    height: 0.104,
    machine: 'gel',
    dark: true,
  })

  // A recessed, illuminated reveal floats the upper deck over its plinth.
  const lightGuide = mat(0xbdefff, 0.2)
  lightGuide.emissive.setHex(0x4398ac)
  lightGuide.emissiveIntensity = 0.36
  box(model, 0, 0.133, front + 0.414, w + 0.52, 0.009, 0.016, 0.004, lightGuide)
  const glass = mat(0xb7e6ff, 0.12)
  Object.assign(glass, { transparent: true, opacity: 0.075, depthWrite: false, name: 'Diffuser' })
  glass.userData.opticalMedium = 'acrylic'
  for (const sign of [-1, 1]) {
    const side = box(model, sign * (half + 0.037), floor + tank / 2, 0, 0.023, tank, d + 0.102, 0.008, glass)
    const wall = box(model, 0, floor + tank / 2, sign * (front + 0.037), w + 0.054, tank, 0.023, 0.008, glass)
    side.renderOrder = wall.renderOrder = 4
    box(model, sign * (half + 0.037), floor + tank, 0, 0.013, 0.012, d + 0.083, 0.004, seal)
    box(model, 0, floor + tank, sign * (front + 0.037), w + 0.087, 0.012, 0.013, 0.004, seal)
  }
  // The intake slots sit below the lettering, near the front corner.
  const intake = cylinder(model, -half + 0.13, floor + 0.017, front - 0.13, 0.07, 0.07, 0.008, steel)
  for (let i = -1; i <= 1; i++)
    box(intake, 0, 0.0048, i * 0.022, 0.085 - 0.013 * Math.abs(i), 0.002, 0.009, 0.001, trim)

  const bath = new T.Group()
  bath.position.y = floor + 0.02
  model.add(bath)
  const fluid = detail.refract
    ? new MeshPhysicalMaterial({
        color: 0xf0faff,
        transmission: 0.985,
        ior: 1.345,
        thickness: 0.025,
        attenuationColor: 0x82c9eb,
        attenuationDistance: 0.64,
        roughness: 0.013,
      })
    : mat(0x85c6e7, 0.16)
  if (!detail.refract)
    Object.assign(fluid, { transparent: true, opacity: 0.14, depthWrite: false, name: 'Diffuser' })
  fluid.userData.opticalMedium = 'gel'
  // Keep the walls and the free surface in one closed, refractive volume.
  // Only its upper grid deforms. A coarse grid is enough for the software view.
  const liquidDepth = 0.96
  const density = detail.full ? 21 : 11
  const surface = new T.BoxGeometry(
    w + 0.044,
    liquidDepth,
    d + 0.044,
    Math.min(96, Math.ceil(w * density)),
    1,
    Math.min(96, Math.ceil(d * density)),
  )
  surface.translate(0, liquidDepth / 2, 0)
  const volume = piece(bath, surface, fluid, 0, 0, 0)
  const halfBath = new T.Vector3(half + 0.022, liquidDepth / 2, front + 0.022)
  if (detail.refract) suspension(fluid, halfBath)
  volume.castShadow = false
  volume.renderOrder = 2
  const { position: pos, normal } = surface.attributes
  const surfacePoints = []
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < liquidDepth / 2) continue
    const x = pos.getX(i),
      z = pos.getZ(i)
    const edge = Math.max(0, Math.min(half - Math.abs(x), front - Math.abs(z)) + 0.022)
    const rim = Math.exp(-edge * 38)
    const wave = 0.0025 * Math.sin(13 * x + 5 * z) * Math.cos(8 * z - 3 * x)
      + 0.0015 * Math.sin(19 * z - 7 * x + Math.sin(9 * x))
    const rest = liquidDepth + 0.022 * rim + wave * (1 - rim)
    pos.setY(i, rest)
    if (normal.getY(i) > 0) surfacePoints.push({ i, x, z, rest, weight: 1 - rim })
  }
  surface.computeVertexNormals()
  // A meniscus climbs the cannula and relaxes into a shallow trough. It is
  // evaluated from the current pose so a backwards seek gives the same frame.
  let contact = 0,
    contactX,
    contactZ
  function wetNeedle(point, height, level) {
    const next = T.MathUtils.smoothstep(level + 0.02 - height, -0.005, 0.045)
    if (contact === next && (!next || (point.x === contactX && point.z === contactZ))) return
    contact = next
    contactX = point.x
    contactZ = point.z
    for (const { i, x, z, rest, weight } of surfacePoints) {
      const radiusSq = ((x - contactX) ** 2 + (z - contactZ) ** 2) / 0.0064
      const rise = radiusSq < 10 ? (1 - radiusSq) * Math.exp(-radiusSq) : 0
      pos.setY(i, rest + 0.032 * contact * weight * rise)
    }
    pos.needsUpdate = true
    surface.computeVertexNormals()
  }
  // Trapped bubbles descend with the gel. Scaling just the volume keeps
  // each sphere round even in the final millimetres of a drain.
  const bubbleMat = mat(0xf2fbff, 0.17, 0.16)
  Object.assign(bubbleMat, { transparent: true, opacity: 0.36, depthWrite: false, name: 'Diffuser' })
  const bubbleGeometry = new T.SphereGeometry(1, 8, 6)
  const bubbles = []
  const fract = (x) => x - Math.floor(x)
  for (let i = 1; i <= (detail.full ? 44 : 25); i++) {
    const x = (fract(i * 0.75487766) - 0.5) * (w - 0.06)
    const z = (fract(i * 0.56984029) - 0.5) * (d - 0.06)
    const r = 0.002 + 0.007 * fract(i * 0.417) ** 2
    const bubble = piece(bath, bubbleGeometry, bubbleMat, x, 0, z)
    bubble.name = 'Gel bubble'
    bubble.scale.setScalar(r)
    bubble.renderOrder = 3
    bubbles.push({ bubble, fraction: 0.08 + 0.84 * fract(i * 0.41421356) })
  }
  for (let i = 0; i <= 12; i++) {
    const len = i % 3 ? 0.041 : 0.085
    box(model, -half + 0.09 + len / 2, floor + 0.07 + i * 0.075, front + 0.05, len, 0.006, 0.002, 0, seal)
  }

  // Rear-mounted Cartesian slide leaves three sides of the vessel open.
  const railZ = -front - 0.23,
    railY = 1.79
  for (const s of [-1, 1]) {
    box(model, s * (half + 0.13), 1.045, railZ, 0.17, 1.51, 0.21, 0.033, shell)
    box(model, s * (half + 0.13), railY, railZ, 0.21, 0.21, 0.27, 0.04, trim)
  }
  box(model, 0, railY, railZ, w + 0.29, 0.14, 0.19, 0.022, shell)
  const rod = cylinder(model, 0, railY, railZ + 0.107, 0.025, 0.025, w + 0.23, steel)
  rod.rotation.z = Math.PI / 2
  const driveX = half + 0.14
  box(model, driveX, railY + 0.025, railZ - 0.076, 0.27, 0.235, 0.27, 0.035, shell)
  for (let slot = -2; slot <= 2; slot++)
    box(model, driveX + slot * 0.032, railY + 0.144, railZ - 0.085, 0.013, 0.003, 0.134, 0.001, dark)
  for (const sign of [-1, 1]) {
    const x = sign * (half + 0.13)
    box(model, x, 0.369, railZ, 0.21, 0.09, 0.25, 0.025, seal)
    for (const z of [-front - 0.27, front + 0.25])
      cylinder(model, sign * (half + 0.31), 0.33, z, 0.024, 0.024, 0.008, steel)
  }
  const saddle = new T.Group()
  model.add(saddle)
  box(saddle, 0, railY + 0.014, railZ, 0.28, 0.23, 0.32, 0.035, trim)
  box(saddle, 0, railY + 0.137, railZ, 0.254, 0.024, 0.286, 0.011, shell)
  cylinder(saddle, -0.08, railY + 0.16, railZ, 0.028, 0.034, 0.032, steel)
  const boom = box(saddle, 0, railY + 0.07, 0, 0.095, 0.09, 1, 0.015, steel)
  const slide = box(saddle, 0, railY + 0.124, 0, 0.036, 0.013, 1, 0.003, dark)
  // The barrel and pressure line ride the horizontal slide. Only the two
  // concentric steel tubes enter the tank, even at the bottom of the stroke.
  const head = new T.Group()
  saddle.add(head)
  box(head, 0, railY + 0.045, 0, 0.24, 0.18, 0.21, 0.04, shell)
  box(head, 0, railY - 0.047, 0, 0.204, 0.025, 0.164, 0.01, trim)
  const pressure = lightGuide.clone()
  box(head, 0, railY + 0.045, 0.105, 0.084, 0.014, 0.006, 0.003, pressure)
  cylinder(head, 0, railY + 0.145, 0, 0.052, 0.056, 0.021, trim)
  cylinder(head, 0, railY + 0.17, 0, 0.028, 0.033, 0.03, steel)
  const barrel = mat(0x005fff, 0.2)
  cylinder(head, 0, 1.625, 0, 0.061, 0.061, 0.196, barrel)
  for (const y of [1.525, 1.725]) cylinder(head, 0, y, 0, 0.073, 0.073, 0.026, steel)
  for (let mark = 0; mark <= 6; mark++) {
    const length = mark % 3 === 0 ? 0.036 : 0.018
    box(head, 0.018 - length / 2, 1.55 + mark * 0.025, 0.06, length, 0.004, 0.004, 0, shell)
  }
  const socketY = floor + tank + 0.06
  const guideTube = cylinder(head, 0, 0, 0, 0.016, 0.016, 1, steel)
  const needle = cylinder(group, 0, 0, 0, 0.009, 0.009, 1, steel)
  const bevel = 0.022

  // The drive stays on the carriage. The matching die rides the end of the
  // telescoping needle, with its outlet centred on the sampled print point.
  function nozzle(name) {
    const drive = new T.Group()
    drive.name = name + ' drive'
    drive.position.y = socketY
    head.add(drive)
    const die = new T.Group()
    die.name = name + ' die'
    group.add(die)
    return { drive, die }
  }
  const fine = nozzle('Needle')
  cylinder(fine.drive, 0, 0.031, 0, 0.059, 0.035, 0.043, aqua)
  cylinder(fine.drive, 0, 0, 0, 0.034, 0.025, 0.021, trim)
  cylinder(fine.die, 0, bevel / 2, 0, 0.009, 0.004, bevel, steel)
  cylinder(fine.die, 0, 0.001, 0, 0.0042, 0.0042, 0.002, barrel)

  const straight = nozzle('Straight')
  box(straight.drive, 0, 0.033, 0, 0.131, 0.044, 0.106, 0.013, shell)
  box(straight.drive, 0, 0.033, 0.053, 0.069, 0.009, 0.002, 0, switchBlue)
  cylinder(straight.drive, 0, 0, 0, 0.044, 0.026, 0.024, steel)
  box(straight.die, 0, 0.012, 0, 0.031, 0.022, 0.017, 0.005, steel)
  box(straight.die, 0, 0.001, 0, 0.022, 0.002, 0.006, 0, barrel)

  // The stripe on the rotary collet is aligned with the wide axis of the die.
  const twist = nozzle('Twist')
  cylinder(twist.drive, 0, 0.033, 0, 0.079, 0.079, 0.04, dark)
  cylinder(twist.drive, 0, 0.009, 0, 0.076, 0.039, 0.01, steel)
  cylinder(twist.drive, 0, -0.003, 0, 0.039, 0.024, 0.015, trim)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const mark = box(twist.drive, 0, 0.033, 0, i ? 0.006 : 0.023, 0.039, 0.004, 0, i ? trim : lightGuide)
    mark.rotation.y = a
    mark.translateZ(0.079)
  }
  cylinder(twist.die, 0, 0.014, 0, 0.012, 0.012, 0.017, steel)
  cylinder(twist.die, 0, 0.0035, 0, 0.01, 0.008, 0.005, trim).scale.set(0.7, 1, 1.6)
  cylinder(twist.die, 0, 0.001, 0, 0.006, 0.006, 0.002, barrel).scale.set(0.65, 1, 1.8)

  // The arc drive has a transverse axle. The feed itself must stay vertical
  // as the carriage follows the sweep, even at the edge of the glass.
  const revolve = nozzle('Revolve')
  box(revolve.drive, 0, 0.024, 0, 0.1, 0.062, 0.104, 0.018, shell)
  cylinder(revolve.drive, 0, -0.009, 0, 0.038, 0.029, 0.01, steel)
  const axle = new T.Group()
  axle.position.y = 0.011
  revolve.drive.add(axle)
  for (const sign of [-1, 1]) {
    cylinder(axle, sign * 0.058, 0, 0, 0.047, 0.047, 0.021, trim).rotation.z = Math.PI / 2
    cylinder(axle, sign * 0.07, 0, 0, 0.038, 0.038, 0.006, aqua).rotation.z = Math.PI / 2
    cylinder(axle, sign * 0.075, 0, 0, 0.013, 0.013, 0.005, steel).rotation.z = Math.PI / 2
    box(axle, sign * 0.074, 0, 0.025, 0.003, 0.009, 0.022, 0, shell)
  }
  cylinder(revolve.die, 0, 0.014, 0, 0.012, 0.007, 0.019, steel)
  cylinder(revolve.die, 0, 0.01, 0, 0.009, 0.009, 0.016, trim).rotation.z = Math.PI / 2
  cylinder(revolve.die, 0, 0.001, 0, 0.005, 0.005, 0.002, barrel)

  const nozzles = { extrude: straight, twist, revolve, twistAll: twist, revolveAll: revolve }
  const assemblies = [fine, straight, twist, revolve]
  function setNozzle(form, roll = 0) {
    const selected = nozzles[form] ?? fine
    for (const part of assemblies) part.drive.visible = part.die.visible = part === selected
    // Sample roll directly so a scrub or reverse seek also restores the marks.
    if (selected === twist) twist.drive.rotation.y = twist.die.rotation.y = roll
    if (selected === revolve) {
      revolve.drive.rotation.y = revolve.die.rotation.y = form === 'revolveAll' ? Math.PI / 2 : 0
      axle.rotation.x = roll
    }
  }
  // The soft feed hose follows carriage travel without stretching its ferrules.
  const feed = new T.BufferGeometry(),
    segments = 28,
    sides = 8
  const hosePos = new T.Float32BufferAttribute(new Float32Array((segments + 1) * sides * 3), 3)
  feed.setAttribute('position', hosePos)
  const indices = []
  for (let i = 0; i < segments; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  feed.setIndex(indices)
  piece(saddle, feed, dark, 0, 0, 0)
  const curve = new T.CatmullRomCurve3(Array.from({ length: 5 }, () => new T.Vector3()))
  const tangent = new T.Vector3(),
    lateral = new T.Vector3(),
    vertical = new T.Vector3()
  const axis = new T.Vector3(1, 0, 0),
    center = new T.Vector3()
  function hose(z) {
    const points = curve.points
    points[0].set(-0.08, railY + 0.17, railZ)
    points[1].set(-0.1, railY + 0.29, railZ + 0.05)
    points[2].set(-0.06, railY + 0.345, (railZ + z) / 2)
    points[3].set(-0.012, railY + 0.29, z - 0.05)
    points[4].set(0, railY + 0.18, z)
    for (let i = 0; i <= segments; i++) {
      curve.getPoint(i / segments, center)
      curve.getTangent(i / segments, tangent)
      lateral.crossVectors(tangent, axis).normalize()
      vertical.crossVectors(tangent, lateral)
      for (let j = 0; j < sides; j++) {
        const a = (2 * Math.PI * j) / sides,
          r = 0.014 * Math.cos(a),
          t = 0.014 * Math.sin(a)
        hosePos.setXYZ(
          i * sides + j,
          center.x + r * lateral.x + t * vertical.x,
          center.y + r * lateral.y + t * vertical.y,
          center.z + r * lateral.z + t * vertical.z,
        )
      }
    }
    hosePos.needsUpdate = true
    feed.computeVertexNormals()
    feed.computeBoundingBox()
    feed.computeBoundingSphere()
  }
  let lastZ, lastFill
  const print = deposits(model)
  return (shot, point) => {
    const clip = shot.timeline?.clips[shot.index]
    const form = shot.printingForm ?? shot.gelForm ?? clip?.shot.gelForm ?? defaultGelForm
    const flow = outlet(clip, point)
    group.position.y = floor + flow.h
    setNozzle(form, point.roll)
    const fill = shot.gelLevel ?? (shot.drained ? 0 : 1)
    const level = liquidDepth * fill
    if (fill !== lastFill) {
      bath.visible = fill > 0.005
      volume.scale.y = Math.max(0.001, fill)
      halfBath.y = level / 2
      for (const { bubble, fraction } of bubbles) {
        bubble.position.y = level * fraction
        bubble.visible = Math.min(fraction, 1 - fraction) * level > bubble.scale.x
      }
      lastFill = fill
    }
    if (bath.visible) wetNeedle(point, flow.h, level)
    saddle.position.x = point.x
    const reach = point.z - railZ
    for (const arm of [boom, slide]) {
      arm.position.z = railZ + reach / 2
      arm.scale.z = reach
    }
    head.position.z = point.z
    const extension = Math.max(0.002, socketY - floor - flow.h - bevel)
    guideTube.scale.y = extension * 0.38
    guideTube.position.y = socketY - guideTube.scale.y / 2
    needle.scale.y = extension - guideTube.scale.y
    needle.position.y = bevel + needle.scale.y / 2
    if (point.z !== lastZ) {
      hose(point.z)
      lastZ = point.z
    }
    pressure.emissiveIntensity = point.ink ? 1.35 : 0.08
    barrel.color.set(shot.color)
    print(shot, point, flow, form)
  }
}
