import { MeshBasicMaterial, HalfFloatType, Vector2, Float32BufferAttribute } from './vendor.js?v=6'

// Corrections for three-gpu-pathtracer 0.0.24. At the exit face eta > 1,
// so pow(negative, 2.) is undefined in GLSL. diffuseEval already accounts
// for the non-transmitted fraction, so applying it again darkens the print.
export function transmissionShader(shader) {
  return shader
    .replace('pow( ( 1.0 - eta ) / ( 1.0 + eta ), 2.0 )', 'pow( abs( 1.0 - eta ) / ( 1.0 + eta ), 2.0 )')
    .replace('color *= 1.0 - surf.transmission;', '')
    // Sample more paths through the bath instead of reflecting at each wall.
    .replace('max( 0.25, fEstimate )', 'max( 0.075, fEstimate )')
    // Bound rare indirect caustics before accumulation, preserving hue.
    .replace('gl_FragColor.a *= opacity;', `
      vec3 radiance = gl_FragColor.rgb;
      gl_FragColor.rgb *= 8. / max(8., max(radiance.r, max(radiance.g, radiance.b)));
      gl_FragColor.a *= opacity;`)
}

// The studio panels and the environment have very different radiance.
// Give each an equal turn in every cycle, with a different starting light at
// each pixel. This preserves the tracer's uniform emitter PDF and MIS weights.
// The pin is three-gpu-pathtracer 0.0.24. If its shader changes, keep PCG.
export function balanceLights(material) {
  material.setDefine('RANDOM_TYPE', 0)
  const branch = 'rand( 5 ) < float( lights.count ) / lightsDenom'
  const sample = 'rayOrigin, rand3( 6 )'
  const shader = material.fragmentShader
  const condition = 'if( lightsDenom != 0.0 && ' + branch
  const init = 'rng_initialize( gl_FragCoord.xy, seed );'
  const index = '( uint( gl_FragCoord.x ) << 16 ) | uint( gl_FragCoord.y )'
  const direct = 'vec3 directLightContribution('
  if (![condition, sample, init, index, direct].every(part => shader.includes(part))) return
  // Use full-image coordinates, so overlapping pixels take the same paths.
  const origin = new Vector2()
  material.uniforms.traceOrigin = { value: origin }
  material.fragmentShader = shader
    .replace(init, 'vec2 pixelXY = gl_FragCoord.xy + traceOrigin; rng_initialize(pixelXY, seed);')
    .replace(index, '(uint(pixelXY.x) << 16) | uint(pixelXY.y)')
    .replace(direct, `
      uniform vec2 traceOrigin;
      uint scrambleLight(uint id) {
        id ^= id >> 16u;
        id *= 0x7feb352du;
        id ^= id >> 15u;
        id *= 0x846ca68bu;
        return id ^ (id >> 16u);
      }
      vec3 directLightContribution(`)
    .replace(condition, `
      uint h = scrambleLight(sobolPixelIndex + 0x9e3779b9u * sobolBounceIndex);
      uint stepId = sobolPathIndex - 1u;
      float lightId = mod(float(stepId) + float(h & 65535u), max(1.0, lightsDenom));
      vec2 shift = vec2(scrambleLight(h), scrambleLight(h + 1u)) / 4294967296.0;
      vec2 emitterUV = fract(shift + floor(float(stepId) / max(1.0, lightsDenom)) * vec2(.754877666, .569840291));
      if( lightsDenom != 0.0 && lightId < float(lights.count)`)
    .replace(sample, 'rayOrigin, vec3((lightId + .5) / float(lights.count), emitterUV)')
  return origin
}

// The pinned tracer fills uncoloured meshes with RGBA. If an RGB mesh
// sets a different stride, its merge can zero out entire surfaces depending
// on mesh order. Expand only export copies, including the CNC's AO colours.
export function exportGeometry(geometry) {
  const { index, drawRange, attributes: { color, uv } } = geometry
  const trim = index && drawRange.count < index.count
  const expand = color?.itemSize === 3
  // The key legends use packed 16-bit UVs. Match the float coordinates
  // of the other pieces before the tracer combines their buffers.
  const unpack = uv && (!(uv.array instanceof Float32Array) || uv.normalized)
  if (!trim && !expand && !unpack) return geometry
  const result = geometry.clone()
  if (trim) {
    // The advancing silicone edge can start mid-buffer.
    result.setIndex(Array.from(index.array.subarray(drawRange.start, drawRange.start + drawRange.count)))
    result.setDrawRange(0, result.index.count)
  }
  if (unpack) {
    const coords = new Float32BufferAttribute(uv.count * 2, 2)
    for (let i = 0; i < uv.count; i++) coords.setXY(i, uv.getX(i), uv.getY(i))
    result.setAttribute('uv', coords)
  }
  if (expand) {
    const rgba = new Float32BufferAttribute(color.count * 4, 4)
    for (let i = 0; i < color.count; i++) rgba.setXYZW(i, color.getX(i), color.getY(i), color.getZ(i), 1)
    result.setAttribute('color', rgba)
  }
  return result
}

// A screen-space guide identifies pigment boundaries and curved surfaces.
// It is used for weights only. Even the darkest shadows still come from rays.
function makeGuide(source) {
  const guide = new MeshBasicMaterial({
    color: source.color, map: source.map, vertexColors: source.vertexColors,
    side: source.side, alphaTest: source.alphaTest,
  })
  guide.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 guideNormal;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n guideNormal = normalMatrix * normal;',
    )
    shader.fragmentShader = 'varying vec3 guideNormal;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `vec3 n = guideNormal / max(length(guideNormal), 1e-5);
       gl_FragColor = vec4(.70 * sqrt(max(diffuseColor.rgb, vec3(0.))) + .15 * (1. + n), .5 + .5 * n.z);`,
    )
  }
  return guide
}

const fragment = `
  uniform sampler2D map;
  uniform sampler2D guide;
  uniform int stride;
  uniform float strength;
  varying vec2 vUv;

  void main() {
    ivec2 size = textureSize(map, 0);
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec4 center = texelFetch(map, p, 0);
    vec4 ref = texelFetch(guide, p, 0);
    vec3 base = sqrt(max(center.rgb, vec3(0.)));
    vec3 sum = vec3(0.);
    float total = 0.;
    for (int j = -2; j <= 2; j++) {
      for (int i = -2; i <= 2; i++) {
        ivec2 q = clamp(p + ivec2(i,j) * stride, ivec2(0), size - 1);
        vec4 dg = texelFetch(guide, q, 0) - ref;
        vec3 c = max(texelFetch(map, q, 0).rgb, vec3(0.));
        vec3 dc = sqrt(c) - base;
        // Limit the influence of a lone bright or dark path on its own
        // weight. The independent guide still protects a one-pixel stroke.
        float distance2 = dot(dc,dc);
        float penalty = strength * distance2;
        if (stride == 1) penalty = min(penalty, 3.5);
        float w = exp2(-.45 * float(i*i + j*j) - 155. * dot(dg,dg) - penalty);
        sum += w * c;
        total += w;
      }
    }
    vec3 result = sum / total;
    if (stride == 4) {
      #if defined(TONE_MAPPING)
        result = toneMapping(result);
      #endif
      gl_FragColor = linearToOutputTexel(vec4(result, center.a));
    } else {
      gl_FragColor = vec4(result, center.a);
    }
  }`

// Edge-aware à trous filter, in linear light. Its support is 2 * (1 + 2 + 4).
const border = 14
export function tileWindow(x, y, w, h, width, height) {
  const left = Math.min(x, border), top = Math.min(y, border)
  const right = Math.min(width - x - w, border), bottom = Math.min(height - y - h, border)
  return { left, top, bottom, tw: w + left + right, th: h + top + bottom }
}

export function createResolve() {
  let guide, scratch
  const materials = new Map()
  function resolve(target, renderer, quad, scene, camera, samples) {
    if (!guide) {
      guide = target.clone()
      guide.depthBuffer = true
      guide.texture.type = 1009 // UnsignedByteType
      scratch = target.clone()
      scratch.texture.type = HalfFloatType
      quad.material.fragmentShader = fragment
      Object.assign(quad.material.uniforms, {
        guide: { value: guide.texture }, stride: { value: 1 }, strength: { value: 1 },
      })
      quad.material.needsUpdate = true
    }
    for (const buffer of [guide, scratch]) buffer.setSize(target.width, target.height)
    const previous = renderer.getRenderTarget()
    const originals = []
    try {
      for (const mesh of scene.children) {
        if (!mesh.isMesh) continue
        const src = mesh.material
        originals.push([mesh, src])
        // See through the tank, but keep the pigment silhouette in the guide.
        if (src.transmission === 1) {
          mesh.visible = false
          continue
        }
        if (!materials.has(src)) materials.set(src, makeGuide(src))
        mesh.material = materials.get(src)
        mesh.material.color.copy(src.color)
        mesh.material.map = src.map
      }
      renderer.setRenderTarget(guide)
      renderer.render(scene, camera)
      const u = quad.material.uniforms
      // The accumulation is finished, so use its buffer for the middle pass.
      for (const [step, input, output, k] of [
        [1, target, scratch, .22], [2, scratch, target, 1.2], [4, target, null, 5],
      ]) {
        u.stride.value = step
        u.strength.value = k * samples
        u.map.value = input.texture
        renderer.setRenderTarget(output)
        quad.render(renderer)
      }
    } finally {
      renderer.setRenderTarget(previous)
      for (const [mesh, material] of originals) {
        mesh.material = material
        mesh.visible = true
      }
    }
  }
  return {
    resolve,
    dispose() {
      guide?.dispose()
      scratch?.dispose()
      for (const material of materials.values()) material.dispose()
    },
  }
}
