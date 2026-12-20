// Export-only dependency bundle: three-gpu-pathtracer 0.0.24, three-mesh-bvh
// 0.9.8 and Three.js r185. Keep the interactive canvas free while accumulating.
import { WebGLRenderer, WebGLPathTracer, RectAreaLight, MeshPhysicalMaterial } from './pathtracer-deps.js?v=2'
import { Scene, Color, DoubleSide, Mesh, NeutralToneMapping, MeshStandardMaterial, PlaneGeometry, CanvasTexture } from './vendor.js?v=6'

import { balanceLights, tileWindow, createResolve, exportGeometry, transmissionShader } from './trace-resolve.js?v=4'

const yieldFrame = () => new Promise((resolve) => setTimeout(resolve, 0))

function copyPixels(gl, output, x, y, width, height, left, bottom) {
  const rgba = new Uint8Array(width * height * 4)
  gl.readPixels(left, bottom, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
  // The export scene has an opaque background even when the bath is empty.
  if (gl.isContextLost() || (rgba[3] === 0 && !rgba.some((v, i) => i % 4 === 3 && v)))
    throw new Error('The graphics device could not read the rendered image.')
  const tile = output.createImageData(width, height),
    stride = width * 4
  for (let line = 0; line < height; line++) {
    const start = (height - 1 - line) * stride
    tile.data.set(rgba.subarray(start, start + stride), line * stride)
  }
  output.putImageData(tile, x, y)
}

// Let the ray length through the print supply the tint. The live
// vertex colours already approximate absorption, so don't apply both.
export function tracedSilicone(source) {
  const tint = source.color.clone()
  tint.setRGB(Math.sqrt(tint.r), Math.sqrt(tint.g), Math.sqrt(tint.b))
  const white = new Color(0xffffff)
  const clarity = Math.max(tint.r, tint.g, tint.b)
  return new MeshPhysicalMaterial({
    side: DoubleSide,
    color: tint.clone().lerp(white, 0.32 * clarity),
    attenuationColor: tint.lerp(white, 0.06),
    attenuationDistance: 0.19,
    thickness: 0.1,
    transmission: 0.96 - source.roughness ** 2 * 0.56,
    ior: 1.43,
    emissive: source.emissive.clone().multiplyScalar(0.52),
    roughness: Math.max(0.095, source.roughness * 0.26),
    metalness: source.metalness,
  })
}

// A failed GPU read or a lost context can be transient. Release the entire
// first session before rebuilding with smaller targets, never switch to raster.
export async function traceStill(scene, model, lens, width, height, samples, signal, progress, surfaceOnly, create = traceSession) {
  for (const compact of [false, true]) {
    signal?.throwIfAborted()
    let session
    try {
      session = create(compact)
      return await session.frame(scene, model, lens, width, height, samples, signal, progress, surfaceOnly)
    } catch (error) {
      const graphicsFailure = /context lost|lost its graphics context|could not read the rendered image|out of memory|creating WebGL context/i
      if (signal?.aborted || !graphicsFailure.test(error.message)) throw error
      if (compact) {
        const failure = new Error('Graphics retry failed', { cause: error })
        failure.name = 'GraphicsRetryError'
        throw failure
      }
    } finally {
      await session?.dispose()
    }
    progress?.(0, true)
    await yieldFrame()
  }
}

export function traceSession(compact = false) {
  const renderer = new WebGLRenderer({ preserveDrawingBuffer: true, antialias: false })
  // Three polls parallel shader compilation. Retire this context only after
  // those polls complete, including when a user cancels the first sample.
  const compiling = new Set()
  const compile = renderer.compileAsync.bind(renderer)
  renderer.compileAsync = (...args) => {
    const pending = compile(...args)
    compiling.add(pending)
    pending.then(
      () => compiling.delete(pending),
      () => compiling.delete(pending),
    )
    return pending
  }
  let tracer
  try {
    if (!renderer.extensions.has('EXT_color_buffer_float'))
      throw new Error('Path tracing requires floating-point WebGL 2 render targets.')
    tracer = new WebGLPathTracer(renderer)
  } catch (error) {
    renderer.dispose()
    renderer.forceContextLoss()
    throw error
  }
  const filter = createResolve()
  const shader = tracer._pathTracer.material
  const origin = balanceLights(shader)
  const standardShader = shader.fragmentShader
  const gelShader = transmissionShader(standardShader)
  tracer.stableNoise = true
  tracer.bounces = 3
  tracer.filterGlossyFactor = 0.35
  tracer.renderDelay = tracer.fadeDuration = tracer.minSamples = 0
  tracer.rasterizeScene = tracer.dynamicLowRes = false
  const textureSize = compact ? 1024 : 2048
  tracer.textureSize.set(textureSize, textureSize)
  const scene = new Scene()
  scene.background = new Color(0xe9e9e9)
  const ground = new Mesh(
    new PlaneGeometry(160, 160),
    new MeshStandardMaterial({ color: 0xcacac7, roughness: 1 }),
  )
  ground.material.userData.shadowReceiver = true
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.003
  const copies = new WeakMap()
  // The guide uploads cropped geometry to the GPU. Release those temporary
  // buffers between video frames without disposing the live model.
  const cropped = []
  function releaseCrops() {
    for (const geometry of cropped) geometry.dispose()
    cropped.length = 0
  }
  const opticalMaterials = new Map()
  let unfinishedImage
  function materialFor(part, bath) {
    const source = part.material
    // A transparent sheet consumes a ray bounce even outside the ink.
    // Print onto the matching housing finish for traced frames only.
    if (source.userData.panelInk) {
      if (!opticalMaterials.has(source)) {
        const map = new CanvasTexture(source.map.image.cloneNode())
        map.colorSpace = source.map.colorSpace
        const finish = new MeshStandardMaterial(bath
          ? { roughness: 0.24, metalness: 0.18, emissive: 0x474e53 }
          : { roughness: 0.52 })
        finish.map = map
        opticalMaterials.set(source, finish)
      }
      const finish = opticalMaterials.get(source)
      const ctx = finish.map.image.getContext('2d')
      ctx.fillStyle = bath ? '#f5f9ff' : '#303234'
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      ctx.drawImage(source.map.image, 0, 0)
      finish.map.needsUpdate = true
      return finish
    }
    if (part.name === 'GelPrint') {
      const key = [source.color.getHex(), source.roughness, source.metalness].join('/')
      if (!opticalMaterials.has(key)) opticalMaterials.set(key, tracedSilicone(source))
      return opticalMaterials.get(key)
    }
    if (part.name === 'BathTray') {
      if (!opticalMaterials.has(source)) {
        const tray = source.clone()
        tray.emissive.setHex(0x485d70)
        tray.roughness = 0.62
        tray.userData.shadowReceiver = true
        opticalMaterials.set(source, tray)
      }
      return opticalMaterials.get(source)
    }
    const medium = source.userData.opticalMedium
    if (!medium) return source
    if (!opticalMaterials.has(medium)) {
      const liquid = medium === 'gel'
      opticalMaterials.set(
        medium,
        new MeshPhysicalMaterial({
          color: liquid ? 0xe9f7ff : 0xffffff,
          transmission: 1,
          ior: liquid ? 1.345 : 1.49,
          roughness: liquid ? 0.055 : 0.035,
          metalness: 0,
          thickness: 0,
          attenuationColor: liquid ? 0xb9dcf4 : 0xe9f7ff,
          attenuationDistance: Infinity,
        }),
      )
    }
    return opticalMaterials.get(medium)
  }
  return {
    async frame(source, model, camera, width, height, samples, signal, progress, surfaceOnly = false) {
      signal?.throwIfAborted()
      model.updateWorldMatrix(true, true)
      releaseCrops()
      scene.clear()
      const bath = source.userData.machine === 'gel'
      const fragment = bath ? gelShader : standardShader
      if (shader.fragmentShader !== fragment) {
        shader.fragmentShader = fragment
        shader.needsUpdate = true
      }
      if (!surfaceOnly) scene.add(ground)
      scene.environment = source.environment
      scene.environmentIntensity = source.environmentIntensity
      for (const light of source.children) {
        if (!light.isDirectionalLight) continue
        // Only the key casts a live shadow. Narrow that panel in the pen
        // studio so the nib reads against the sheet. Keep the rim and fill
        // broad for the rails and normalise power by the emitting area.
        const distance = light.position.distanceTo(light.target.position)
        const penKey = source.userData.machine === 'plotter' && light.castShadow
        const width = distance * (bath ? 0.85 : penKey ? 0.18 : 0.6),
          height = distance * (bath ? 0.68 : penKey ? 0.135 : 0.45)
        const copy = new RectAreaLight(
          light.color,
          (light.intensity * distance ** 2) / (width * height),
          width,
          height,
        )
        copy.position.copy(light.position)
        copy.lookAt(light.target.position)
        scene.add(copy)
      }
      if (bath) {
        // A strip box reflects along the curved lip of the extrusions.
        const strip = new RectAreaLight(0xfffaf3, 12, 7.5, 0.7)
        strip.position.set(1.6, 8, 4)
        strip.lookAt(0, 0, 0)
        scene.add(strip)
      }
      model.traverseVisible((part) => {
        if (!part.isMesh || part.name === 'PaperDetail' || !part.geometry.drawRange.count) return
        let copy = copies.get(part)
        if (!copy) {
          copy = new Mesh(part.geometry, part.material)
          copy.name = part.name
          copy.matrixAutoUpdate = false
          copies.set(part, copy)
        }
        copy.geometry = exportGeometry(part.geometry)
        if (copy.geometry !== part.geometry) cropped.push(copy.geometry)
        copy.material = materialFor(part, bath)
        copy.matrix.copy(part.matrixWorld)
        scene.add(copy)
      })
      renderer.toneMapping = NeutralToneMapping
      const image = document.createElement('canvas')
      unfinishedImage = image
      image.width = width
      image.height = height
      const output = image.getContext('2d', { willReadFrequently: true })
      if (!output) throw new DOMException('Could not allocate the PNG canvas.', 'EncodingError')
      const view = camera.clone()
      // Bound the floating-point accumulation targets even for a 4K bath.
      // Camera view offsets address the original image, preserving pixel pitch
      // and the projection at every join. Build the BVH once per frame.
      const tileSize = compact ? 512 : bath ? 896 : 1280
      const cols = Math.ceil(width / tileSize),
        rows = Math.ceil(height / tileSize)
      tracer.renderToCanvasCallback = (target, renderer, quad) =>
        filter.resolve(target, renderer, quad, scene, view, samples, bath)
      tracer.setScene(scene, view)
      const gl = renderer.getContext()
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
          const x = Math.floor((col * width) / cols),
            y = Math.floor((row * height) / rows)
          const w = Math.floor(((col + 1) * width) / cols) - x,
            h = Math.floor(((row + 1) * height) / rows) - y
          // Sample across tile boundaries, then read back only the interior.
          const { left, top, bottom, tw, th } = tileWindow(x, y, w, h, width, height, bath)
          origin?.set(x - left, height - y - h - bottom)
          renderer.setSize(tw, th, false)
          view.setViewOffset(width, height, x - left, y - top, tw, th)
          tracer.setCamera(view)
          tracer.tiles.set(Math.ceil(tw / 512), Math.ceil(th / 512))
          tracer.renderToCanvas = false
          while (tracer.samples < samples) {
            signal?.throwIfAborted()
            if (gl.isContextLost()) throw new Error('Path tracing lost its graphics context.')
            tracer.renderSample()
            progress?.((row * cols + col + tracer.samples / samples) / (cols * rows))
            await yieldFrame()
          }
          // Present after the final sample, then synchronise the readback. A
          // cross-context drawImage can silently return transparent pixels under
          // GPU memory pressure, even with a valid drawing buffer size.
          tracer.pausePathTracing = true
          tracer.renderToCanvas = true
          try {
            tracer.renderSample()
          } finally {
            tracer.pausePathTracing = false
          }
          copyPixels(gl, output, x, y, w, h, left, bottom)
        }
      unfinishedImage = null
      return image
    },
    async dispose() {
      if (unfinishedImage) unfinishedImage.width = unfinishedImage.height = 1
      if (!renderer.getContext().isContextLost()) await Promise.allSettled(compiling)
      for (const material of opticalMaterials.values()) {
        material.map?.dispose()
        material.dispose()
      }
      ground.geometry.dispose()
      ground.material.dispose()
      releaseCrops()
      filter.dispose()
      tracer.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
