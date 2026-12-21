import { Qa as MeshPhysicalMaterial } from './engine-chunk.js'

const roughness = 0.24
const clearcoat = 0.53 + (1 - 0.53) * (1 - roughness)

export const polishedNozzle = tool => tool === '0.8 mm' || tool === '1.2 mm'

export const toolLabel = tool => polishedNozzle(tool) ? tool + ' · Polished' : tool

export function tintSilicone(material, color) {
  material.color.set(color)
  material.emissive.copy(material.color).multiplyScalar(0.065)
  return material
}

export function polishedSilicone(color, inBath = false) {
  const material = new MeshPhysicalMaterial({
    name: 'Polished silicone',
    vertexColors: inBath,
    roughness,
    metalness: 0,
    sheen: 0.12,
    sheenColor: 0xc1e8fb,
    sheenRoughness: 0.58,
    clearcoat,
    clearcoatRoughness: roughness * 0.36,
    specularColor: 0xe0f3ff,
  })
  material.onBeforeCompile = inBath ? gelLight : softEdge
  return tintSilicone(material, color)
}

// The tank refracts the opaque pass. Approximate the light coming through
// the print in that pass so overlapping strokes never need alpha sorting.
function gelLight(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <transmission_fragment>',
    `
      #include <transmission_fragment>
      // Use the tracer's pigment at entry. A ray crosses a longer chord
      // through the centre of a bead than it does along its silhouette.
      float facing = saturate(dot(normal, geometryViewDir));
      vec3 pigment = sqrt(diffuse);
      float clarity = max(pigment.r, max(pigment.g, pigment.b));
      vec3 entry = mix(pigment, vec3(1.), .085 * clarity);
      vec3 absorption = mix(pigment, vec3(1.), .035);
      vec3 transmitted = entry * pow(absorption, vec3(.12 + 1.8 * facing * facing));
      #if NUM_DIR_LIGHTS > 0
        float wrap = smoothstep(-.8, .75, dot(normal, directionalLights[0].direction));
        transmitted *= .65 + .76 * wrap;
        transmitted += pigment * (.35 - .28 * wrap) * (1. - facing);
      #endif
      // The white tray returns warm light through the lower face.
      transmitted *= vec3(1.48, 1.12, 1.);
      totalDiffuse = mix(totalDiffuse, transmitted, .76);

      // Let the broad studio reflections describe the curve instead of
      // blowing out the pinpoints from individual directional lights.
      #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect *= 3.;
        clearcoatSpecularDirect = min(clearcoatSpecularDirect, vec3(.22));
      #endif
    `,
  )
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
