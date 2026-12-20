import { BufferGeometry, DataTexture, Float32BufferAttribute, LinearFilter, Vector3 } from './vendor.js?v=6'

// The GLBs contain complete static models. The interactive rig already owns
// the meshes, so it only downloads the matching UV seams and lightmap.
const redFormat = 1028, linearMipLinear = 1008 // Three.js constants in engine-chunk.js
async function packet(machine, signal) {
  const url = new URL('../assets/cycles/' + machine + '.bin?v=1', import.meta.url)
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error('Lightmap HTTP ' + response.status)
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  return readLighting(new Uint8Array(await new Response(stream).arrayBuffer()))
}

export function readLighting(bytes) {
  const start = 4 + new DataView(bytes.buffer).getUint32(0, true)
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(4, start)))
  const { width, height, parts } = header
  let offset = start
  function read(count) {
    const values = new Uint16Array(count)
    let sum = 0
    for (let i = 0; i < count; i++) {
      sum += bytes[offset + i] | (bytes[offset + count + i] << 8)
      values[i] = sum
    }
    offset += count * 2
    return values
  }
  const meshes = parts.map(([path, name, count, indices, vertices, corners]) => ({
    path, name, count, indices,
    source: read(vertices), faces: read(corners), u: read(vertices), v: read(vertices),
  }))
  const end = offset + width * height
  if (end + 512 * 512 !== bytes.length) throw Error('Invalid Cycles packet')
  return { meshes, width, height, light: bytes.slice(offset, end), contact: bytes.slice(end) }
}

// Keep independent vertices at lightmap seams, preserving the original
// texture coordinates, normals and triangle winding on each side.
function unwrap(geometry, { source, faces, u, v }) {
  const result = new BufferGeometry()
  for (const [name, attr] of Object.entries(geometry.attributes)) {
    const size = attr.itemSize
    const copy = new Float32BufferAttribute(source.length * size, size)
    for (let i = 0; i < source.length; i++) {
      const j = source[i]
      for (let k = 0; k < size; k++) copy.array[i * size + k] = attr.getComponent(j, k)
    }
    result.setAttribute(name, copy)
  }
  const uv = new Float32BufferAttribute(source.length * 2, 2)
  for (let i = 0; i < source.length; i++) uv.setXY(i, u[i] / 65535, v[i] / 65535)
  result.setAttribute('uv1', uv)
  result.setIndex(Array.from(faces))
  result.userData = geometry.userData
  return result
}

function shade(material, map, amount, pen) {
  const prior = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => 'cycles-uv1:' + (pen ? 'pen:' : '') + key
  material.onBeforeCompile = function (shader, renderer) {
    prior.call(this, shader, renderer)
    shader.uniforms.cyclesMap = { value: map }
    shader.uniforms.cyclesAmount = amount
    shader.vertexShader = `
      #ifndef USE_UV1
        attribute vec2 uv1;
      #endif
      varying vec2 cyclesUV;
    ` + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n cyclesUV = uv1;')
    // Cap the mip footprint to the padded chart area. Fade the contribution
    // of very distant features instead of sampling an unrelated island.
    shader.fragmentShader = `
      uniform sampler2D cyclesMap;
      uniform float cyclesAmount;
      varying vec2 cyclesUV;
    ` + shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      {
        vec2 texels = cyclesUV * vec2(textureSize(cyclesMap, 0));
        vec2 du = dFdx(texels), dv = dFdy(texels);
        float lod = 0.5 * log2(max(1., max(dot(du,du),dot(dv,dv))));
        float light = textureLod(cyclesMap, cyclesUV, min(lod, 2.)).r;
        float shade = (1. - light) * (1. - smoothstep(2.2, 5., lod)) * cyclesAmount;
        if (cyclesUV != vec2(0.)) {
          reflectedLight.indirectDiffuse *= 1. - shade;
          reflectedLight.directDiffuse *= 1. - .55 * shade;
          reflectedLight.indirectSpecular *= 1. - .52 * shade;
        }
      }
    `)
    // The pen slides through two collars. Their contact stays at the
    // height of the carriage even while the barrel moves up and down.
    if (pen) {
      shader.vertexShader = 'varying float barrelY;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nbarrelY = (modelMatrix * vec4(position,1.)).y;',
      )
      shader.fragmentShader = 'varying float barrelY;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>', `
        float gap = min(abs(barrelY-.553), abs(barrelY-.711));
        float collar = (.45 + .55*smoothstep(.03,.095,gap)) * (.82 + .18*smoothstep(.36,.86,barrelY));
        outgoingLight *= mix(1., collar, cyclesAmount);
        #include <opaque_fragment>`,
      )
    }
  }
  material.needsUpdate = true
}

// A moving shadow on a changing sheet belongs in machine coordinates. Use
// the same projection across the main sheet and its close-up patch. Keep
// live PCF and the existing subpixel nib contact for fine movements.
function receiver(material, map, amount, position, bed, machine) {
  const prior = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  const vertical = machine === 'gel'
  material.customProgramCacheKey = () => 'cycles-contact:' + machine + key
  material.onBeforeCompile = function (shader, renderer) {
    prior.call(this, shader, renderer)
    shader.uniforms.contactMap = { value: map }
    shader.uniforms.cyclesAmount = amount
    shader.uniforms.toolPosition = { value: position }
    shader.uniforms.bedSize = { value: [bed.width, bed.depth] }
    shader.vertexShader = 'varying vec2 contactPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ncontactPoint = (modelMatrix * vec4(position,1.)).xz;',
    )
    shader.fragmentShader = `
      varying vec2 contactPoint;
      uniform vec3 toolPosition;
      uniform vec2 bedSize;
      uniform float cyclesAmount;
      uniform sampler2D contactMap;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      {
        vec2 p = contactPoint - toolPosition.xz;
        float lift = clamp(toolPosition.y, 0., 1.);
        vec2 headUV = (p - vec2(.31,-.23)*lift) / (3.8 + lift);
        headUV += vec2(.5,.25);
        vec2 axis = ${vertical ? 'vec2(p.x,contactPoint.y*2.1/bedSize.y)' : 'vec2(contactPoint.x*2.97/bedSize.x,p.y)'};
        vec2 railUV = axis / 6.8 + vec2(.5,.75);
        float head = texture2D(contactMap, clamp(headUV, vec2(0.), vec2(1.,.499))).r;
        float beam = texture2D(contactMap, clamp(railUV, vec2(0.,.501), vec2(1.))).r;
        float soft = (1. - .52 * head / (1. + 2. * lift)) * (1. - .39 * beam);
        float edge = min(.5*bedSize.x - abs(contactPoint.x), .5*bedSize.y - abs(contactPoint.y));
        soft *= 1. - .075 * exp(-max(edge,0.) * 20.);
        outgoingLight *= mix(1., soft, cyclesAmount);
      }
      #include <opaque_fragment>
    `)
  }
  material.needsUpdate = true
}

export function cyclesLighting(refresh) {
  let controller, texture, projection, cached, pending = Promise.resolve(0)
  const position = new Vector3()
  const amount = { value: 1 }
  function clear() {
    controller?.abort()
    texture?.dispose()
    projection?.dispose()
    texture = projection = null
    pending = Promise.resolve(0)
  }
  async function load(model, machine, bed, stock, signal) {
    if (cached?.machine !== machine) {
      cached = null
      const data = await packet(machine, signal)
      if (signal.aborted) return 0
      cached = { machine, ...data }
    } else {
      // Finish setBed before requesting a redraw on a cache hit.
      await Promise.resolve()
    }
    if (signal.aborted) return 0
    const { meshes, light, width, height, contact } = cached
    const replacements = new Map()
    for (const item of meshes) {
      const part = item.path.split('.').reduce((node, id) => node?.children[id], model)
      const g = part?.geometry
      // A procedural bed or different tessellation can change topology.
      // Leave those meshes on live lighting when the vertices don't match.
      if (!g || part.name !== item.name || g.attributes.position.count !== item.count ||
          (g.index?.count ?? 0) !== item.indices || !part.material.isMeshStandardMaterial) continue
      replacements.set(part, unwrap(g, item))
    }
    if (!replacements.size) return 0
    texture = new DataTexture(light, width, height, redFormat)
    texture.magFilter = LinearFilter
    texture.minFilter = linearMipLinear
    texture.generateMipmaps = true
    texture.needsUpdate = true
    const tools = model.getObjectByName('Steel_nib')?.parent
    const materials = new Map(), replaced = new Set()
    for (const [part, geometry] of replacements) {
      replaced.add(part.geometry)
      part.geometry = geometry
      materials.set(part.material, part.parent === tools)
    }
    for (const old of replaced) old.dispose()
    for (const [material, pen] of materials) shade(material, texture, amount, pen)
    projection = new DataTexture(contact, 512, 512, redFormat)
    projection.minFilter = projection.magFilter = LinearFilter
    projection.needsUpdate = true
    const surfaces = stock ? [stock] : ['A4_2', 'PaperDetail', 'Mirrors', 'BathTray']
      .map(name => model.getObjectByName(name)?.material).filter(Boolean)
    for (const material of new Set(surfaces)) receiver(material, projection, amount, position, bed, machine)
    refresh()
    return replacements.size
  }
  return {
    clear,
    position,
    active: () => !!texture && !!amount.value,
    ready: () => pending,
    enable(value) {
      amount.value = Number(value)
      refresh()
    },
    attach(model, machine, bed, stock) {
      const current = controller = new AbortController()
      // A stalled optional asset must not block an export indefinitely.
      const timeout = setTimeout(() => current.abort(), 15000)
      pending = load(model, machine, bed, stock, current.signal).catch(error => {
        if (error.name !== 'AbortError') console.warn('Using live lighting for ' + machine, error)
        return 0
      }).finally(() => clearTimeout(timeout))
    },
  }
}
