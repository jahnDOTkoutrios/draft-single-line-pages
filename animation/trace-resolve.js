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
function makeGuide(source, bath, paper) {
  const guide = new MeshBasicMaterial({
    color: source.color, map: source.map, vertexColors: source.vertexColors,
    side: source.side, alphaTest: source.alphaTest,
  })
  // Reserve independent guide ranges for the tray and the print, even
  // with white silicone. A single grazing normal must not isolate a pixel.
  const silicone = bath && source.transmission > 0 && source.transmission < 1
  const normalWeight = silicone ? '.075' : '.15'
  // Keep the receiver class separate from the pigment in RGB. Reserve
  // the middle band for plain matte finishes or the bath's silicone.
  const matte = !bath && source.roughness >= .4 && source.metalness < .3 &&
    !source.map && !source.normalMap && !source.vertexColors
  let alpha = '.75 + .24 * n.z'
  if (matte) alpha = '.32 + .16 * n.z'
  if (source.userData.shadowReceiver || paper) alpha = '0.'
  if (silicone) alpha = '.25 + .08 * n.z'
  guide.customProgramCacheKey = () => alpha
  guide.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 guideNormal;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n guideNormal = normalMatrix * normal;',
    )
    shader.fragmentShader = 'varying vec3 guideNormal;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `vec3 n = guideNormal / max(length(guideNormal), 1e-5);
       gl_FragColor = vec4(.70 * sqrt(max(diffuseColor.rgb, vec3(0.))) + ${normalWeight} * (1. + n), ${alpha});`,
    )
  }
  return guide
}

const fragment = `
  uniform sampler2D map;
  uniform sampler2D guide;
  uniform int stride;
  uniform float strength;
  uniform bool bath;
  uniform bool finalPass;
  bool isPrint(vec4 g) {
    return bath && g.a > .1 && g.a < .4;
  }

  // The guide is single-sampled. Smooth the silhouette at pixel scale
  // after denoising, without softening the chassis or its lettering.
  vec3 silhouette(ivec2 p, ivec2 limit, vec3 center, bool printPixel) {
    vec3 sum = 4. * center;
    float total = 4.;
    const ivec2 crossTap[4] = ivec2[4](ivec2(-1,0), ivec2(1,0), ivec2(0,-1), ivec2(0,1));
    for (int i = 0; i < 4; i++) {
      ivec2 q = clamp(p + crossTap[i], ivec2(0), limit);
      if (printPixel || isPrint(texelFetch(guide, q, 0))) {
        sum += texelFetch(map, q, 0).rgb;
        total += 1.;
      }
    }
    return sum / total;
  }

  vec3 denoise(ivec2 p, ivec2 limit, vec3 center, vec4 ref) {
    bool floorPixel = ref.a < .05;
    bool matte = !bath && ref.a >= .05 && ref.a < .5;
    bool silicone = isPrint(ref);
    if (stride == 0) return silhouette(p, limit, center, silicone);
    if (stride == 8 && !floorPixel && !matte) return center;

    vec3 base = sqrt(max(center, vec3(0.)));
    vec4 sum = vec4(0.), nearby = vec4(0.);
    // Use a wider kernel on soft shadows. On the silicone, relax normal
    // rejection only for the first pass, before resolving fine highlights.
    float guideWeight = silicone ? (stride == 1 ? 8. : 260.) : 155.;
    float sensitivity = strength;
    if (floorPixel) {
      // Suppress noise on the sheet without averaging across ink edges.
      sensitivity *= bath ? .22 : (stride < 4 ? .33 : .65);
      if (!bath && stride >= 4) guideWeight = 600.;
    } else if (matte) {
      sensitivity *= .6;
      guideWeight = 240.;
    }
    for (int j = -2; j <= 2; j++) {
      for (int i = -2; i <= 2; i++) {
        ivec2 q = clamp(p + ivec2(i,j) * stride, ivec2(0), limit);
        vec4 neighbor = texelFetch(guide, q, 0);
        vec4 dg = neighbor - ref;
        // Don't borrow light from the tray or a different pigment.
        if (silicone && (!isPrint(neighbor) || dot(dg.rgb,dg.rgb) > .0324)) continue;
        vec3 c = max(texelFetch(map, q, 0).rgb, vec3(0.));
        vec3 dc = sqrt(c) - base;
        float penalty = sensitivity * dot(dc,dc);
        if (stride == 1) penalty = min(penalty, silicone ? .08 : bath ? 3.5 : .8);
        if (silicone && stride == 2) penalty = min(penalty, 1.5);
        float radius2 = float(i*i + j*j);
        sum += vec4(c, 1.) * exp2(-.45 * radius2 - guideWeight * dot(dg,dg) - penalty);
        if (silicone && stride == 4)
          nearby += vec4(c, 1.) * exp2(-.18 * radius2 - 6. * dot(dg,dg));
      }
    }
    vec3 result = sum.rgb / sum.a;
    // At grazing angles a small cluster of dark paths can survive both
    // fine passes. Estimate local fill independently of the centre colour.
    if (silicone && stride == 4) {
      vec3 ambient = nearby.rgb / nearby.a;
      float ratio = dot(result, vec3(.33)) / max(1e-5, dot(ambient, vec3(.33)));
      result = mix(ambient, result, smoothstep(.68, .94, ratio));
    }
    return result;
  }

  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec4 center = texelFetch(map, p, 0);
    vec3 result = denoise(p, textureSize(map, 0) - 1, center.rgb, texelFetch(guide, p, 0));
    if (finalPass) {
      #if defined(TONE_MAPPING)
        result = toneMapping(result);
      #endif
      gl_FragColor = linearToOutputTexel(vec4(result, center.a));
    } else {
      gl_FragColor = vec4(result, center.a);
    }
  }`

// Each pass reaches two taps either side. The gel silhouette adds one pixel.
export function tileWindow(x, y, w, h, width, height, bath = false) {
  const border = 2 * (1 + 2 + 4 + 8) + (bath ? 1 : 0)
  const left = Math.min(x, border), top = Math.min(y, border)
  const right = Math.min(width - x - w, border), bottom = Math.min(height - y - h, border)
  return { left, top, bottom, tw: w + left + right, th: h + top + bottom }
}

export function createResolve() {
  let guide, scratch
  // The same ground can appear in both kinds of shot during a video.
  const standardGuides = new Map(), gelGuides = new Map(), paperGuides = new Map()
  function resolve(target, renderer, quad, scene, camera, samples, bath) {
    if (!guide) {
      guide = target.clone()
      guide.depthBuffer = true
      guide.texture.type = 1009 // UnsignedByteType
      scratch = target.clone()
      scratch.texture.type = HalfFloatType
      quad.material.fragmentShader = fragment
      Object.assign(quad.material.uniforms, {
        bath: { value: false }, finalPass: { value: false },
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
        const paper = !bath && mesh.name === 'A4_2'
        const materials = paper ? paperGuides : bath ? gelGuides : standardGuides
        if (!materials.has(src)) materials.set(src, makeGuide(src, bath, paper))
        mesh.material = materials.get(src)
        mesh.material.color.copy(src.color)
        mesh.material.map = src.map
      }
      renderer.setRenderTarget(guide)
      renderer.render(scene, camera)
      const u = quad.material.uniforms
      u.bath.value = bath
      // Reuse the accumulation buffer on alternating passes.
      for (const [step, input, output, k] of [
        [1, target, scratch, .22], [2, scratch, target, 1.2], [4, target, scratch, 5],
        [8, scratch, bath ? target : null, bath ? 2.2 : 1.8],
        ...(bath ? [[0, target, null, 0]] : []),
      ]) {
        u.finalPass.value = !output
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
      for (const cache of [standardGuides, gelGuides, paperGuides])
        for (const material of cache.values()) material.dispose()
    },
  }
}
