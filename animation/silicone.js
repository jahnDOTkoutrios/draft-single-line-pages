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

export function polishedSilicone(color, vertexColors = false) {
  const material = new MeshPhysicalMaterial({
    name: 'Polished silicone',
    vertexColors,
    roughness,
    metalness: 0,
    sheen: 0.12,
    sheenColor: 0xc1e8fb,
    sheenRoughness: 0.58,
    clearcoat,
    clearcoatRoughness: roughness * 0.36,
    specularColor: 0xe0f3ff,
  })
  material.onBeforeCompile = softEdge
  return tintSilicone(material, color)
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
