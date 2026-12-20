// Export-only dependency bundle: three-gpu-pathtracer 0.0.24, three-mesh-bvh
// 0.9.8 and Three.js r185. Keep the interactive canvas free while accumulating.
import { WebGLRenderer, WebGLPathTracer, RectAreaLight } from './pathtracer-deps.js'
import { Scene, Color, Mesh, NeutralToneMapping, MeshStandardMaterial, PlaneGeometry } from './vendor.js?v=6'

const yieldFrame = () => new Promise(resolve => setTimeout(resolve, 0))

export function traceSession() {
  const renderer = new WebGLRenderer({ preserveDrawingBuffer: true, antialias: false })
  // Three polls parallel shader compilation. Retire this context only after
  // those polls complete, including when a user cancels the first sample.
  const compiling = new Set()
  const compile = renderer.compileAsync.bind(renderer)
  renderer.compileAsync = (...args) => {
    const pending = compile(...args)
    compiling.add(pending)
    pending.then(() => compiling.delete(pending), () => compiling.delete(pending))
    return pending
  }
  let tracer
  try {
    if (!renderer.extensions.has('EXT_color_buffer_float')) throw new Error('Path tracing requires floating-point WebGL 2 render targets.')
    tracer = new WebGLPathTracer(renderer)
  } catch (error) {
    renderer.dispose()
    renderer.forceContextLoss()
    throw error
  }
  tracer.stableNoise = true
  tracer.bounces = 3
  tracer.renderDelay = tracer.fadeDuration = tracer.minSamples = 0
  tracer.rasterizeScene = tracer.dynamicLowRes = false
  tracer.textureSize.set(2048, 2048)
  const scene = new Scene()
  scene.background = new Color(0xe9e9e9)
  const ground = new Mesh(new PlaneGeometry(160, 160), new MeshStandardMaterial({ color: 0xcacac7, roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.003
  const copies = new WeakMap()
  return {
    async frame(source, model, camera, width, height, samples, signal, progress, surfaceOnly = false) {
      signal?.throwIfAborted()
      model.updateWorldMatrix(true, true)
      scene.clear()
      if (!surfaceOnly) scene.add(ground)
      scene.environment = source.environment
      scene.environmentIntensity = source.environmentIntensity
      for (const light of source.children) {
        if (!light.isDirectionalLight) continue
        // A finite emitter gives suspended material a soft penumbra on the tray.
        const distance = light.position.distanceTo(light.target.position)
        const width = distance * 0.60, height = distance * 0.45
        const copy = new RectAreaLight(light.color, light.intensity * distance ** 2 / (width * height), width, height)
        copy.position.copy(light.position)
        copy.lookAt(light.target.position)
        scene.add(copy)
      }
      model.traverseVisible(part => {
        if (!part.isMesh || part.name === 'PaperDetail' || !part.geometry.drawRange.count) return
        let copy = copies.get(part)
        if (!copy) {
          copy = new Mesh(part.geometry, part.material)
          copy.matrixAutoUpdate = false
          copies.set(part, copy)
        }
        const geom = part.geometry
        copy.geometry = geom
        // Dynamic deposits and cuts reserve spare triangles beyond drawRange.
        if (geom.index && geom.drawRange.count < geom.index.count) {
          copy.geometry = geom.clone()
          copy.geometry.setIndex(Array.from(geom.index.array.subarray(geom.drawRange.start, geom.drawRange.start + geom.drawRange.count)))
        }
        copy.material = part.material
        copy.matrix.copy(part.matrixWorld)
        scene.add(copy)
      })
      renderer.setSize(width, height, false)
      renderer.toneMapping = NeutralToneMapping
      // Accumulate across the complete image. Tiling the ray work keeps input
      // responsive and gives every pixel the same lighting sample sequence.
      tracer.tiles.set(Math.ceil(width / 768), Math.ceil(height / 768))
      tracer.setScene(scene, camera.clone())
      const step = 1 / (tracer.tiles.x * tracer.tiles.y)
      while (tracer.samples < samples) {
        signal?.throwIfAborted()
        if (renderer.getContext().isContextLost()) throw new Error('Path tracing lost its graphics context.')
        tracer.renderToCanvas = tracer.samples + step >= samples - 1e-6
        tracer.renderSample()
        progress?.(tracer.samples / samples)
        await yieldFrame()
      }
      const image = document.createElement('canvas')
      image.width = width
      image.height = height
      image.getContext('2d').drawImage(renderer.domElement, 0, 0)
      return image
    },
    async dispose() {
      await Promise.allSettled(compiling)
      ground.geometry.dispose()
      ground.material.dispose()
      tracer.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
