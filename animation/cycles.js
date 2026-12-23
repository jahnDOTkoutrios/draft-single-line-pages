import { BufferGeometry, DataTexture, LinearFilter, Vector3 } from './vendor.js?v=6'
import { da as BufferAttribute } from './engine-chunk.js'

// The GLBs contain complete static models. The interactive rig already owns
// the meshes, so it only downloads the matching UV seams and lightmap.
const redFormat = 1028, linearMipLinear = 1008 // Three.js constants in engine-chunk.js
async function packet(machine, signal) {
  const url = new URL('../assets/cycles/' + machine + '.bin?v=3', import.meta.url)
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error('Lightmap HTTP ' + response.status)
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  return readLighting(new Uint8Array(await new Response(stream).arrayBuffer()))
}

export function readLighting(bytes) {
  const start = 4 + new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true)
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
  if (end + 512 * 1024 !== bytes.length) throw Error('Invalid Cycles packet')
  function image(start, stop, stride) {
    const data = new Uint8Array(bytes.subarray(start, stop))
    for (let i = stride; i < data.length; i++) data[i] += data[i - stride]
    return data
  }
  return { meshes, width, height, light: image(offset, end, width), contact: image(end, bytes.length, 512) }
}

// Keep independent vertices at lightmap seams, preserving the original
// texture coordinates, normals and triangle winding on each side.
function unwrap(geometry, { source, faces, u, v }) {
  const result = new BufferGeometry()
  for (const [name, attr] of Object.entries(geometry.attributes)) {
    if (name === 'uv1') continue
    const size = attr.itemSize, input = attr.array
    const stride = attr.isInterleavedBufferAttribute ? attr.data.stride : size
    const offset = attr.isInterleavedBufferAttribute ? attr.offset : 0
    const values = new input.constructor(source.length * size)
    for (let i = 0; i < source.length; i++) {
      const start = source[i] * stride + offset
      for (let k = 0; k < size; k++) values[i * size + k] = input[start + k]
    }
    result.setAttribute(name, new BufferAttribute(values, size, attr.normalized))
  }
  // Match the GLB's normalized UNSIGNED_SHORT coordinates. WebGL decodes
  // them at fetch time, and the packet's index array can be used directly.
  const uv = new Uint16Array(source.length * 2)
  for (let i = 0; i < source.length; i++) {
    uv[2 * i] = u[i]
    uv[2 * i + 1] = v[i]
  }
  result.setAttribute('uv1', new BufferAttribute(uv, 2, true))
  result.setIndex(new BufferAttribute(faces, 1))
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
function receiver(material, map, amount, position, bed, machine, contacts) {
  const prior = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  const vertical = machine === 'gel'
  const lifts = machine === 'printer' || machine === 'mirror'
  material.customProgramCacheKey = () => 'cycles-contact:' + machine + key
  material.onBeforeCompile = function (shader, renderer) {
    prior.call(this, shader, renderer)
    shader.uniforms.contactMap = { value: map }
    shader.uniforms.showContact = contacts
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
      uniform bool showContact;
    ` + shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      if (showContact) {
        vec2 p = contactPoint - toolPosition.xz;
        float lift = ${lifts ? 'clamp(toolPosition.y, 0., 1.)' : '0.'};
        vec2 headUV = (p - vec2(.31,-.23)*lift) / (3.8 + lift);
        headUV += vec2(.5,.25);
        vec2 axis = ${vertical ? 'vec2(p.x,contactPoint.y*2.1/bedSize.y)' : 'vec2(contactPoint.x*2.97/bedSize.x,p.y)'};
        vec2 railUV = axis / 6.8 + vec2(.5,.75);
        // First quarter of the atlas is the carriage, second is the gantry.
        float head = texture2D(contactMap, clamp(headUV, vec2(0.), vec2(1.,.499)) * vec2(1.,.5)).r;
        float beam = ${machine === 'mirror' ? '0.' :
          'texture2D(contactMap, clamp(railUV, vec2(0.,.501), vec2(1.,.999)) * vec2(1.,.5)).r'};
        float soft = (1. - .52 * head / (1. + 2. * lift)) * (1. - .39 * beam);
        float edge = min(.5*bedSize.x - abs(contactPoint.x), .5*bedSize.y - abs(contactPoint.y));
        soft *= 1. - .075 * exp(-max(edge,0.) * 20.);
        float shade = (1. - soft) * cyclesAmount;
        reflectedLight.indirectDiffuse *= 1. - shade;
        reflectedLight.directDiffuse *= 1. - .65 * shade;
        reflectedLight.indirectSpecular *= 1. - .52 * shade;
      }
    `)
  }
  material.needsUpdate = true
}

export function cyclesLighting(refresh, contacts, amount = { value: 1 }) {
  let controller, texture, projection, cached, pending = Promise.resolve(0)
  const position = new Vector3()
  function releaseTextures() {
    texture?.dispose()
    projection?.dispose()
  }
  function clear() {
    controller?.abort()
    releaseTextures()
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
      const unwrapped = unwrap(g, item)
      if (part.userData.assemblyRanges) {
        // UV seams duplicate vertices and the bake may omit zero-area faces.
        // Keep the original vertex IDs for the live exploded view only.
        unwrapped.userData = { ...g.userData }
        Object.defineProperty(unwrapped.userData, 'assemblySource', { value: item.source })
      }
      replacements.set(part, unwrapped)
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
    projection = new DataTexture(contact, 512, 1024, redFormat)
    projection.minFilter = projection.magFilter = LinearFilter
    projection.needsUpdate = true
    const surfaces = stock ? [stock] : ['A4_2', 'PaperDetail', 'Mirrors', 'BathTray']
      .map(name => model.getObjectByName(name)?.material).filter(Boolean)
    for (const material of new Set(surfaces)) receiver(material, projection, amount, position, bed, machine, contacts)
    refresh()
    return replacements.size
  }
  return {
    clear,
    releaseTextures,
    position,
    floorMap: () => projection,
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
