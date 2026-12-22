import { MeshBasicMaterial, HalfFloatType, Vector2, Float32BufferAttribute } from './vendor.js?v=6'

// Corrections for three-gpu-pathtracer 0.0.24. At the exit face eta > 1,
// so pow(negative, 2.) is undefined in GLSL. diffuseEval already accounts
// for the non-transmitted fraction, so applying it again darkens the print.
export function transmissionShader(shader, { silicone = false } = {}) {
  if (silicone) {
    // Match the shadow rays. Tint once on entry, then let the distance
    // travelled through the bead determine absorption at the exit.
    // Keep the original response for low-transmission PLA and thin sheets.
    // The bundle includes two copies of transmissionEval, the inactive one first.
    shader = shader.replaceAll(
      'color = surf.transmission * surf.color;',
      'color = surf.transmission * (surf.transmission < 0.5 || surf.frontFace || surf.thinFilm ? surf.color : vec3(1.));',
    )
  }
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
  const jitter = 'vec2 ruv = rand2( 0 );'
  const lobe = 'float r = rand( 15 );'
  const random = 'void getLobeWeights('
  if (![condition, sample, init, index, direct, random, jitter, lobe].every(part => shader.includes(part))) return
  // Use full-image coordinates, so overlapping pixels take the same paths.
  const origin = new Vector2()
  material.uniforms.traceOrigin = { value: origin }
  material.fragmentShader = shader
    .replace(init, 'vec2 pixelXY = gl_FragCoord.xy + traceOrigin; rng_initialize(pixelXY, seed);')
    .replace(index, '(uint(pixelXY.x) << 16) | uint(pixelXY.y)')
    .replace(random, `
      uniform vec2 traceOrigin;
      uint scrambleLight(uint id) {
        id ^= id >> 16u;
        id *= 0x7feb352du;
        id ^= id >> 15u;
        id *= 0x846ca68bu;
        return id ^ (id >> 16u);
      }
      void getLobeWeights(`)
    // Stratify subpixel coverage independently of the light cycle. The low
    // bits visit all four quadrants first, then all 16 cells for a still.
    .replace(jitter, `
      uint idx = ((sobolPathIndex - 1u) ^ scrambleLight(sobolPixelIndex)) & 15u;
      idx ^= idx >> 2u;
      uvec2 cell = uvec2(((idx & 1u) << 1u) | ((idx >> 2u) & 1u),
                         (idx & 2u) | ((idx >> 3u) & 1u));
      vec2 ruv = (vec2(cell) + rand2(0)) * .25;`)
    // Stratify the decision between transmission, reflection and diffuse.
    // The odd stride permutes all 16 bins. Shift independently per bounce.
    .replace(lobe, `
      uint phase = scrambleLight(sobolPixelIndex ^ (sobolBounceIndex * 0x85ebca6bu));
      float r = (float(((sobolPathIndex - 1u) * 7u + phase) & 15u) + rand(15)) / 16.;`)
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
  // Keep white paint distinct from silicone, the steel rails and the
  // narrow rim of the tank. Only the housing gets the broad paint filter.
  const paint = bath && source.userData.paintedHousing
  // The plotter and CNC use different finishes for the same hardware.
  // Exclude mirrors, printed surfaces and the textured workpiece.
  const metal = !paint && !paper && !source.userData.shadowReceiver && !source.transmission &&
    source.metalness >= .5 && source.roughness >= .16 && source.roughness <= .35 &&
    !source.map && !source.normalMap && !source.vertexColors
  const normalWeight = metal ? '.32' : silicone ? '.13' : '.15'
  // The plotter legends share a texture with a large expanse of paint.
  // Its printed ink is in guide RGB, so it can still reject neighbours.
  const legends = source.userData.panelInk || ['Fascia', 'Scale', 'Control'].includes(source.name)
  const matte = !bath && source.roughness >= .4 && source.metalness < .35 &&
    (!source.map || legends) && !source.normalMap && !source.vertexColors
  let alpha = '.75 + .24 * max(0., n.z)'
  if (metal) alpha = '.60'
  if (matte) alpha = '.32 + .16 * n.z'
  // Keep fine labels separate from matte paint and the rail range at .60.
  if (legends) alpha = '.54'
  if (paint) alpha = '.45'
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
       gl_FragColor = vec4(${metal ? '.36' : '.70'} * sqrt(max(diffuseColor.rgb, vec3(0.))) + ${normalWeight} * (1. + n), ${alpha});`,
    )
  }
  return guide
}

const fragment = `
  uniform sampler2D map;
  uniform sampler2D guide;
  uniform int stride;
  uniform int filterRadius;
  uniform float strength;
  uniform bool bath;
  uniform bool finalPass;
  bool isPrint(vec4 g) {
    return bath && g.a > .1 && g.a < .4;
  }
  bool isPaint(vec4 g) {
    return bath && abs(g.a - .45) < .01;
  }
  bool isMetal(vec4 g) {
    return abs(g.a - .60) < .01;
  }

  // On a cylinder the normal changes across the rail, but stays constant
  // along its length. Orient the wide pass using that axis, independent of
  // camera angle. Flat panels keep the ordinary two-dimensional footprint.
  mat2 metalKernel(ivec2 p, ivec2 limit) {
    ivec2 x = ivec2(3, 0), y = ivec2(0, 3);
    vec3 gx = texelFetch(guide, min(p+x,limit), 0).rgb - texelFetch(guide, max(p-x,ivec2(0)), 0).rgb;
    vec3 gy = texelFetch(guide, min(p+y,limit), 0).rgb - texelFetch(guide, max(p-y,ivec2(0)), 0).rgb;
    float xx = dot(gx,gx), yy = dot(gy,gy), xy = dot(gx,gy);
    if (max(xx,yy) < .0002) return mat2(8.);
    vec2 across = normalize(xx > yy ? vec2(xx,xy) : vec2(xy,yy));
    return mat2(7. * vec2(-across.y, across.x), 1.5 * across);
  }

  // Follow the least-changing axis across a stair step or a single noisy
  // pixel. Measure local contrast in the same pass.
  vec3 finishEdge(ivec2 p, ivec2 limit, vec3 center, vec4 ref) {
    const ivec2 axes[4] = ivec2[4](ivec2(1,0), ivec2(0,1), ivec2(1,1), ivec2(-1,1));
    vec3 base = sqrt(max(center, vec3(0.)));
    vec3 sum = vec3(0.);
    vec3 neighbors = vec3(0.), lo = base, hi = base;
    float weight = 0.;
    for (int i = 0; i < 4; i++) {
      vec3 a = sqrt(max(texelFetch(map, clamp(p - axes[i], ivec2(0), limit), 0).rgb, vec3(0.)));
      vec3 b = sqrt(max(texelFetch(map, clamp(p + axes[i], ivec2(0), limit), 0).rgb, vec3(0.)));
      neighbors += a + b;
      lo = min(lo, min(a,b));
      hi = max(hi, max(a,b));
      vec3 diff = a - b;
      float w = 1. / (.003 + dot(diff, diff) + .4 * (dot(a-base,a-base) + dot(b-base,b-base)));
      sum += w * (a + b);
      weight += 2. * w;
    }
    vec3 mean = sum / weight;
    vec3 delta = mean - base;
    float contrast = smoothstep(.0005, .012, dot(delta, delta));
    // Restore contrast after denoising, reusing the eight edge taps. Limit
    // each channel to the local range to avoid halos along ink and metal.
    bool label = abs(ref.a - .54) < .01;
    vec3 span = hi - lo;
    float range = max(span.r, max(span.g, span.b));
    float amount = label ? .85 : bath ? .27 : .46;
    float smoothAmount = label ? .14 : bath ? .51 : .32;
    vec3 resolved = mix(base, mean, contrast * smoothAmount);
    vec3 detail = base - neighbors * .125;
    resolved = clamp(resolved + detail * amount * smoothstep(.025, .15, range), lo, hi);
    // Subpixel ruler ticks are grey after coverage averaging. Restore their
    // contrast on pale labels only, leaving solid black and coloured ink alone.
    if (label) {
      float ink = dot(hi - resolved, vec3(.2126, .7152, .0722));
      float light = min(hi.r, min(hi.g, hi.b));
      float gain = smoothstep(.03, .19, ink) * (1. - smoothstep(.25, .65, ink));
      resolved *= 1. - .72 * min(ink, .65) * gain * smoothstep(.65, .9, light);
    }
    return resolved * resolved;
  }

  vec3 denoise(ivec2 p, ivec2 limit, vec3 center, vec4 ref) {
    bool floorPixel = ref.a < .05;
    bool matte = !bath && ref.a >= .05 && ref.a < .56;
    bool paint = isPaint(ref);
    bool silicone = isPrint(ref);
    bool metal = isMetal(ref);
    if (stride == 0) return finishEdge(p, limit, center, ref);
    if (stride == 8 && !floorPixel && !matte && !paint && !silicone && !metal) return center;

    vec3 base = sqrt(max(center, vec3(0.)));
    vec4 sum = vec4(0.), nearby = vec4(0.);
    bool shadow = floorPixel && stride == 8;
    float secondMoment = 0.;
    // Use a wider kernel on soft shadows. On the silicone, relax normal
    // rejection only for the first pass, before resolving fine highlights.
    float guideWeight = silicone ? (stride == 1 ? 42. : 230.) : 155.;
    float sensitivity = strength;
    float falloff = floorPixel || matte ? 1. : silicone ? 1.45 : 1.28;
    mat2 kernel = mat2(float(stride));
    if (metal) {
      guideWeight = stride == 1 ? 260. : stride == 2 ? 620. : 1100.;
      sensitivity *= stride < 4 ? .45 : stride == 4 ? .6 : 1.1;
      falloff = stride == 8 ? .32 : .85;
      if (stride == 8) kernel = metalKernel(p, limit);
    } else if (silicone && stride == 8) {
      // Only average along a bead. Keep the narrow reflected softboxes
      // separate from the much darker body colour.
      guideWeight = 430.;
      sensitivity *= 4.;
      falloff = 1.3;
    } else if (floorPixel) {
      // Suppress noise on the sheet without averaging across ink edges.
      sensitivity *= bath ? .22 : (stride < 4 ? .33 : .65);
      if (stride >= 4) guideWeight = 950.;
      if (shadow) {
        falloff = filterRadius > 2 ? .4 : .78;
        // Avoid locking onto a noisy centre pixel in a shadow gradient.
        sensitivity *= .38;
      }
    } else if (matte) {
      sensitivity *= stride < 4 ? .33 : .65;
      guideWeight = stride < 4 ? 350. : 1150.;
      if (stride == 8) falloff = filterRadius > 2 ? .39 : .8;
    } else if (paint) {
      // Remove the residual broad mottling on flat paint, but reject
      // changes in the face normal more strongly near the rounded edges.
      sensitivity *= stride < 4 ? .16 : .5;
      guideWeight = stride < 4 ? 350. : 1250.;
      falloff = stride == 8 && filterRadius > 2 ? .31 : .82;
    }
    int radius = !silicone && stride == 8 ? filterRadius : 2;
    for (int j = -radius; j <= radius; j++) {
      for (int i = -radius; i <= radius; i++) {
        ivec2 q = clamp(p + ivec2(round(kernel * vec2(i,j))), ivec2(0), limit);
        vec4 neighbor = texelFetch(guide, q, 0);
        vec4 dg = neighbor - ref;
        if (metal != isMetal(neighbor)) continue;
        if (paint && !isPaint(neighbor)) continue;
        if (stride == 8 && floorPixel != (neighbor.a < .05)) continue;
        // Don't borrow light from the tray or a different pigment.
        if (silicone && (!isPrint(neighbor) || dot(dg.rgb,dg.rgb) > .0324)) continue;
        vec3 c = max(texelFetch(map, q, 0).rgb, vec3(0.));
        vec3 dc = sqrt(c) - base;
        float penalty = sensitivity * dot(dc,dc);
        if (stride == 1) penalty = min(penalty, silicone ? .15 : bath ? .72 : .8);
        if (silicone && stride == 2) penalty = min(penalty, 3.);
        if (bath && !silicone && stride == 2) penalty = min(penalty, 2.);
        float distance2 = float(i*i + j*j);
        float radius2 = distance2 * falloff;
        float w = exp2(-.45 * radius2 - guideWeight * dot(dg,dg) - penalty);
        sum += vec4(c, 1.) * w;
        if (shadow) {
          secondMoment += w * dot(c,c);
          nearby += vec4(c, 1.) * w * exp2(-.46 * distance2);
        }
        if (silicone && stride == 4)
          nearby += vec4(c, 1.) * exp2(-.18 * radius2 - 6. * dot(dg,dg));
      }
    }
    vec3 result = sum.rgb / sum.a;
    // At a contact, favour the smaller footprint. Over uniform paper and
    // broad penumbras the larger estimate removes low-frequency patches.
    if (shadow) {
      float variance = max(0., secondMoment / sum.a - dot(result,result));
      result = mix(result, nearby.rgb / nearby.a, smoothstep(.0012, .012, variance));
    }
    if (silicone && stride == 8) return mix(center, result, .72);
    // At grazing angles a small cluster of dark paths can survive both
    // fine passes. Estimate local fill independently of the centre colour.
    if (silicone && stride == 4) {
      vec3 ambient = nearby.rgb / nearby.a;
      float ratio = dot(result, vec3(.33)) / max(1e-5, dot(ambient, vec3(.33)));
      result = mix(ambient, result, smoothstep(.39, .75, ratio));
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

// Use the full image dimensions even when only a tile is on the GPU.
export function filterRadius(width, height) {
  const edge = Math.max(width, height)
  return edge >= 3000 ? 4 : edge >= 1800 ? 3 : 2
}

// Sum the reach of all four passes plus one pixel for the edge pass.
export function tileWindow(x, y, w, h, width, height, radius = 2) {
  const border = 2 * (1 + 2 + 4) + radius * 8 + 1
  const left = Math.min(x, border), top = Math.min(y, border)
  const right = Math.min(width - x - w, border), bottom = Math.min(height - y - h, border)
  return { left, top, bottom, tw: w + left + right, th: h + top + bottom }
}

export function createResolve(compact = false) {
  let guide, scratch
  // The same ground can appear in both kinds of shot during a video.
  const standardGuides = new Map(), gelGuides = new Map(), paperGuides = new Map()
  function resolve(target, renderer, quad, scene, camera, samples, bath, radius = 2) {
    if (!guide) {
      guide = target.clone()
      guide.depthBuffer = true
      // Fractional edge coverage keeps the guide from turning a smooth
      // traced silhouette back into a staircase. Avoid MSAA on a retry.
      guide.samples = compact ? 0 : Math.min(4, renderer.capabilities?.maxSamples ?? 0)
      guide.texture.type = 1009 // UnsignedByteType
      scratch = target.clone()
      scratch.texture.type = HalfFloatType
      quad.material.fragmentShader = fragment
      Object.assign(quad.material.uniforms, {
        bath: { value: false }, finalPass: { value: false }, filterRadius: { value: 2 },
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
        const paper = !bath && (mesh.name === 'A4_2' || mesh.name === 'MachinedPlate')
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
      u.filterRadius.value = radius
      // Reuse the accumulation buffer on alternating passes.
      for (const [step, input, output, k] of [
        [1, target, scratch, .22], [2, scratch, target, 1.2], [4, target, scratch, 5],
        [8, scratch, target, bath ? 2.2 : 1.8],
        [0, target, null, 0],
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
