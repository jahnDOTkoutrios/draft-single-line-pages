import { TextureLoader, EquirectangularReflectionMapping, SRGBColorSpace } from './vendor.js?v=6'

// Each plate in tools/bake-plotter.py contains the fraction of light that
// reaches a white receiver. Look it up in the frame of the corresponding axis.
// UV coordinates start at the lower left. Three's Z points towards the viewer.
const projection = `
  uniform sampler2D plates;
  uniform vec3 holder;
  uniform bool showBake;
  varying vec3 machinePoint;
  float plate(vec2 p, vec2 origin, vec2 size, float width) {
    vec2 uv = vec2(p.x, -p.y) * size.x / width + 0.5 * size;
    vec2 edge = min(uv, size - uv);
    float mask = smoothstep(2., 12., min(edge.x, edge.y));
    vec2 texel = origin + clamp(uv, vec2(2.), size - 2.);
    return mix(1., texture2D(plates, texel / vec2(2048., 1536.)).r, mask);
  }
`
const shading = {
  ground: `
    float light = plate(machinePoint.xz, vec2(1280.,768.), vec2(768.,576.), 6.4);
    diffuseColor.a = (1. - sqrt(light)) * .87;
  `,
  bed: `
    vec2 p = machinePoint.xz;
    float base = plate(p, vec2(0.), vec2(1280.,928.), 4.4);
    float rail = plate(p - vec2(0.,holder.z - .28), vec2(0.,928.), vec2(1280.,608.), 5.4);
    float head = plate(p - holder.xz, vec2(1280.,0.), vec2(768.), 2.4);
    float amount = smoothstep(.30, .32, machinePoint.y);
    float light = mix(1., base, .88) * mix(1., rail, .77) * mix(1., head, .85);
    outgoingLight *= mix(1., light, amount);
    outgoingLight *= mix(vec3(1.,.992,.98),vec3(.94,.977,1.015),smoothstep(-2.,2.,p.x));
  `,
  bridge: `
    vec2 p = machinePoint.xz - holder.xz + vec2(0., .28);
    float light = plate(p, vec2(1280.,1344.), vec2(768.,192.), 1.32);
    outgoingLight *= mix(1., light, .76);
  `,
  // The barrel slides through two fixed collars as the pen lifts.
  barrel: `
    float h = machinePoint.y;
    float collar = min(abs(h - .553), abs(h - .711));
    outgoingLight *= .4 + .6 * smoothstep(.031, .095, collar);
    outgoingLight *= .78 + .22 * smoothstep(.36, .86, h);
  `,
}

// Extend the existing paper shader, retaining live ink, pen lift and contact.
// The physical materials still provide view-dependent reflections.
function project(material, kind, uniforms) {
  const prior = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => 'cycles-' + kind + key
  material.onBeforeCompile = function (shader, renderer) {
    prior.call(this, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec3 machinePoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n machinePoint = (modelMatrix * vec4(position,1.)).xyz;',
    )
    shader.fragmentShader = projection + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'if (showBake) {' + shading[kind] + '}\n#include <opaque_fragment>',
    )
  }
}

// The comparison is opt-in. The main site and the animation studio do not
// load this module or the atlas. Switching looks preserves the current frame.
export async function preview(request) {
  const loader = new TextureLoader()
  const [plates, room] = await Promise.all([
    loader.loadAsync(new URL('../assets/plotter-cycles.png', import.meta.url).href),
    loader.loadAsync(new URL('../assets/plotter-room.png', import.meta.url).href),
  ])
  room.mapping = EquirectangularReflectionMapping
  room.colorSpace = SRGBColorSpace
  plates.anisotropy = 4
  const showBake = { value: true }
  const group = document.createElement('div')
  group.id = 'lighting'
  group.setAttribute('role', 'group')
  group.setAttribute('aria-label', 'Pen plotter lighting')
  document.querySelector('#entry').append(group)
  let floor
  let receivers = []
  const finishes = new Map()
  function setLighting(enabled) {
    showBake.value = enabled
    for (const part of receivers) part.receiveShadow = !enabled
    for (const [material, { original, baked }] of finishes) {
      Object.assign(material, enabled ? baked : original)
      material.needsUpdate = true
    }
    for (const [i, button] of Array.from(group.children).entries())
      button.setAttribute('aria-pressed', String(enabled === (i === 1)))
    request()
  }
  for (const label of ['Original', 'Blender']) {
    const button = document.createElement('button')
    button.textContent = label
    button.onclick = () => setLighting(label === 'Blender')
    group.append(button)
  }
  return {
    attach(model, shadow) {
      receivers = []
      finishes.clear()
      group.hidden = model.parent.userData.machine !== 'plotter'
      if (group.hidden) return
      const tools = model.getObjectByName('Steel_nib').parent
      const uniforms = {
        plates: { value: plates },
        holder: { value: tools.position },
        showBake,
      }
      if (!floor) {
        floor = shadow.material.clone()
        project(floor, 'ground', { plates: uniforms.plates, showBake })
      }
      shadow.material = floor
      const barrels = new Set()
      model.traverse(part => {
        if (!part.isMesh) return
        const material = part.material
        const pen = part.parent === tools
        const steel = material.name === 'Ground steel' || (pen && material.metalness > .6)
        const black = material.name === 'Anodised'
        const lacquer = material.name === 'Technical pen' || material.name === 'Pen housing'
        if (model.parent.environment && (steel || black || lacquer)) {
          const { envMap, envMapIntensity, metalness, roughness } = material
          finishes.set(material, {
            original: { envMap, envMapIntensity, metalness, roughness },
            baked: {
              envMap: room,
              envMapIntensity: steel ? 7.6 : black ? 2.4 : 7,
              metalness: steel ? 0.94 : black ? 0.5 : 0.08,
              roughness: steel ? 0.17 : black ? 0.32 : 0.2,
            },
          })
        }
        // The two fineliners share some materials with the single pen.
        if (pen && !barrels.has(material)) {
          project(material, 'barrel', uniforms)
          barrels.add(material)
        }
        const base = /^(Folded_aluminium|Flatbed|Rule|Console|A4|PaperDetail)/.test(part.name)
        const bridge = /^(Crossbar|T_slot|X_)/.test(part.name)
        if (!base && !bridge) return
        project(part.material, base ? 'bed' : 'bridge', uniforms)
        receivers.push(part)
      })
      setLighting(showBake.value)
    },
  }
}
