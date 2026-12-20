import {
  N8AOPass,
  OutputPass,
  RectAreaLightUniformsLib,
  RectAreaLight,
  ShaderChunk,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  BasicShadowMap,
  WebGLRenderTarget,
  HalfFloatType,
  Color,
} from './studio-deps.js'

// Directional PCSS. Measure blocker separation along the light axis, then scale
// the penumbra in bed units. A stationary sample pattern avoids boiling in video.
const softShadow = `
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
uniform vec2 studioFrustum;
vec2 studioDisk(int i, float count, float angle) {
  float a = float(i) * 2.39996323 + angle;
  return vec2(cos(a),sin(a)) * sqrt((float(i)+0.5)/count);
}
float studioShadow(sampler2D depths, vec2 mapSize, float intensity, float bias,
                   float unusedRadius, vec4 coord) {
  vec3 p = coord.xyz / coord.w;
  p.z += bias;
  if (any(lessThan(p,vec3(0.))) || any(greaterThan(p,vec3(1.)))) return 1.;
  float pixel = 1. / mapSize.x;
  float angle = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float search = .043 / studioFrustum.x;
  float separation = 0., count = 0.;
  for(int i=0; i<13; ++i) {
    vec2 offset = i==0 ? vec2(0.) : studioDisk(i-1,12.,angle)*search;
    float dz = p.z - texture2D(depths,p.xy+offset).r;
    if(dz > 0.) {separation += dz; count += 1.;}
  }
  if(count == 0.) return 1.;
  float gap = studioFrustum.y * separation / count;
  float radius = clamp(gap * .135 / studioFrustum.x, 1.25*pixel, search);
  float occlusion = 0.;
  for(int i=0;i<32;++i) {
    vec2 offset = studioDisk(i,32.,angle)*radius;
    occlusion += step(texture2D(depths,p.xy+offset).r,p.z);
  }
  return 1. - intensity * occlusion / 32.;
}
#endif
`
const direct = ShaderChunk.lights_fragment_begin.replace(
  'getShadow( directionalShadowMap',
  'studioShadow( directionalShadowMap',
)
let ready = false

// Keep texture fixed to the sheet or nib, including across the moving macro
// patch. Fade it below the pixel footprint to keep moving cameras clean.
const grain = `
float studioNoise(vec2 p) {
  vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float studioGrain(vec2 p) {
  vec2 i = floor(p);
  vec2 t = smoothstep(vec2(0.),vec2(1.),fract(p));
  float noise = mix(mix(studioNoise(i),studioNoise(i+vec2(1.,0.)),t.x),
                    mix(studioNoise(i+vec2(0.,1.)),studioNoise(i+vec2(1.)),t.x),t.y);
  return (noise-.5)*(1.-smoothstep(.55,1.3,length(fwidth(p))));
}
`

function surfaces(frustum) {
  const finishes = new WeakMap()
  return (part) => {
    const source = part.material
    if (!source?.isMeshStandardMaterial) return
    if (finishes.has(source)) {
      part.material = finishes.get(source)
      return
    }
    const stock = part.name === 'MachinedPlate'
    const felt = source.name === 'Felt'
    const metal = source.metalness > 0.55
    // Keep the live paper texture and macro patch attached to their updaters.
    const paper = source.name === 'Paper' || part.name === 'A4_2' || part.name === 'PaperDetail'
    let mat = source
    // Keep the calibrated silicone finish and the transmission of the bath.
    const optical = part.name === 'GelPrint' || source.userData.opticalMedium
    if (!paper && !optical && (stock || metal || felt || source.roughness < 0.56)) {
      mat = new MeshPhysicalMaterial()
      MeshStandardMaterial.prototype.copy.call(mat, source)
      mat.defines.PHYSICAL = ''
      mat.color = source.color
      if (felt) {
        mat.metalness = 0
        mat.sheen = 0.36
        mat.sheenColor.set(0x958e87)
        mat.sheenRoughness = 0.82
      } else if (stock) {
        mat.metalness = 0.78
        mat.roughness = 0.34
        mat.anisotropy = 0.56
      } else if (metal) {
        mat.roughness = Math.max(0.19, source.roughness * 0.9)
        if (source.name !== 'Loom chrome' && part.geometry.attributes.uv && !mat.flatShading) mat.anisotropy = 0.25
      } else {
        const plastic =
          part.name === 'Filament' ||
          /Barrel|Finial|Technical pen|Pen housing/.test(part.name + ' ' + mat.name)
        mat.clearcoat = plastic ? 0.23 : 0.105
        mat.clearcoatRoughness = plastic ? 0.24 : 0.44
        mat.ior = 1.48
      }
    }
    const previous = source.onBeforeCompile
    const key = source.customProgramCacheKey()
    mat.onBeforeCompile = function (shader, renderer) {
      previous.call(this, shader, renderer)
      if (felt) {
        shader.vertexShader =
          'varying vec3 feltPoint;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n feltPoint=position;',
          )
        shader.fragmentShader =
          grain +
          'varying vec3 feltPoint;\n' +
          shader.fragmentShader.replace(
            '#include <map_fragment>',
            '#include <map_fragment>\n diffuseColor.rgb *= .93 + .22 * studioGrain((feltPoint.xy+feltPoint.z*vec2(.58,-.35))*1150.);',
          )
      } else if (paper && shader.fragmentShader.includes('varying vec2 paperPoint;')) {
        shader.fragmentShader =
          grain +
          shader.fragmentShader.replace(
            '#include <map_fragment>',
            '#include <map_fragment>\n diffuseColor.rgb *= 1. + .085*studioGrain(paperPoint*810.) + .045*studioGrain(paperPoint*vec2(220.,650.));',
          )
      }
      shader.uniforms.studioFrustum = frustum
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + softShadow)
        .replace('#include <lights_fragment_begin>', direct)
    }
    mat.customProgramCacheKey = () => 'studio-pcss:' + (felt ? 'felt' : paper ? 'paper' : 'solid') + key
    finishes.set(source, mat)
    finishes.set(mat, mat)
    part.material = mat
  }
}

// N8AO 2.1.1 owns intermediate render targets but inherits Pass's empty dispose.
function releaseAO(pass) {
  if (!pass) return
  for (const resource of new Set(Object.values(pass))) {
    if (resource?.isWebGLRenderTarget || resource?.isTexture || resource?.isMaterial) resource.dispose()
  }
  for (const name of [
    'effectShaderQuad',
    'poissonBlurQuad',
    'effectCompositerQuad',
    'accumulationQuad',
    'depthDownsampleQuad',
    'depthMipAtlas',
  ])
    pass[name]?.dispose()
}

export function studioSession(scene, renderer) {
  if (!ready) {
    RectAreaLightUniformsLib.init()
    ready = true
  }
  const lights = scene.children.filter((item) => item.isLight)
  const key = lights.find((light) => light.castShadow)
  const originalPosition = key.position.clone()
  const original = lights.map((light) => light.intensity)
  const env = scene.environmentIntensity
  const shadowType = renderer.shadowMap.type
  const oldError = renderer.debug.onShaderError
  const oldClear = renderer.getClearColor(new Color())
  // Match the white browser canvas after the studio's HDR output pass.
  const whiteSweep = new Color().setRGB(3, 3, 3)
  const output = new OutputPass()
  output.renderToScreen = true
  const frustum = { value: [1, 1] }
  const decorate = surfaces(frustum)
  // Neutral sweep, warm broad source behind the rail, cool strip at front right.
  // The collimated part of the key provides depth, the panels shape reflections.
  const panel = new RectAreaLight(0xfffaf2, 1.45, 5.2, 3.6)
  panel.position.set(-3.3, 4.7, -2.05)
  panel.lookAt(0, 0.35, 0)
  const strip = new RectAreaLight(0xeff6ff, 4.8, 1.05, 3.6)
  strip.position.set(3.1, 1.35, 3.8)
  strip.lookAt(0, 0.45, 0)
  scene.add(panel, strip)
  renderer.shadowMap.type = BasicShadowMap
  renderer.setClearColor(0xeeeeec)
  let ao, target, failed
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    failed = new Error('Studio shaders could not run on this device. Choose Ultra.')
    console.error(gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment))
  }
  return {
    render(model, camera) {
      const icy = scene.userData.machine === 'gel'
      renderer.setClearColor(icy ? whiteSweep : 0xeeeeec)
      // setBed restores the selected machine's lights, including on cuts
      // between the cool bath and the regular studio.
      if (!icy) {
        key.position.set(-7.3, 12, -5.7)
        for (const light of lights) light.intensity = light === key ? 1.87 : light.isHemisphereLight ? 1.22 : 0.1
      }
      panel.color.setHex(icy ? 0xdff6ff : 0xfffaf2)
      panel.intensity = icy ? 0.42 : 1.45
      strip.intensity = icy ? 1.4 : 4.8
      const { width, height } = renderer.domElement
      const { right, left, far, near } = key.shadow.camera
      frustum.value[0] = right - left
      frustum.value[1] = far - near
      key.shadow.intensity = icy ? 0.42 : 0.9
      model.traverse(decorate)
      // The AO shaders specialize for perspective vs orthographic projection.
      if (ao && ao.camera !== camera) {
        releaseAO(ao)
        ao = null
      }
      if (!ao) {
        ao = new N8AOPass(scene, camera, width, height)
        Object.assign(ao.configuration, {
          transparencyAware: false,
          gammaCorrection: false,
          accumulate: false,
          aoSamples: 32,
          denoiseSamples: 8,
          denoiseRadius: 5,
          halfRes: width * height > 3000000,
          aoRadius: 0.092,
          distanceFalloff: 1.55,
          intensity: 1.8,
          biasOffset: 0.002,
          depthMips: false,
        })
        ao.setSize(width, height)
      }
      target ??= new WebGLRenderTarget(width, height, { type: HalfFloatType, depthBuffer: false })
      ao.render(renderer, target)
      output.render(renderer, null, target)
      if (failed) throw failed
      if (renderer.getContext().isContextLost()) throw new Error('Graphics memory exhausted.')
    },
    dispose() {
      renderer.setRenderTarget(null)
      renderer.debug.onShaderError = oldError
      renderer.shadowMap.type = shadowType
      renderer.shadowMap.needsUpdate = true
      renderer.setClearColor(oldClear)
      scene.remove(panel, strip)
      key.position.copy(originalPosition)
      scene.environmentIntensity = env
      lights.forEach((light, i) => (light.intensity = original[i]))
      releaseAO(ao)
      target?.dispose()
      output.dispose()
    },
  }
}
