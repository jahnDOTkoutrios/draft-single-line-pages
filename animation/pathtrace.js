// Export-only dependency bundle: three-gpu-pathtracer 0.0.24, three-mesh-bvh
// 0.9.8 and Three.js r185. Keep the interactive canvas free while accumulating.
import { copyPixels } from './readback.js'
import { inkSpace } from './ink-color.js'
import { WebGLRenderer, WebGLPathTracer, RectAreaLight, MeshPhysicalMaterial } from './pathtracer-deps.js?v=2'
import { Scene, Color, DoubleSide, Mesh, NeutralToneMapping, MeshStandardMaterial, PlaneGeometry, CanvasTexture } from './vendor.js?v=6'

import { balanceLights, filterRadius, tileWindow, createResolve, exportGeometry, transmissionShader } from './trace-resolve.js?v=11'
import { traceBead } from './trace-gel.js'

const yieldFrame = () => new Promise((resolve) => setTimeout(resolve, 0))

// Deeply nested clear covers can leave seconds of commands queued before
// the next readback. Let the GPU catch up without blocking the browser.
export async function finishSample(gl, signal) {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!fence) throw new Error('The graphics device could not read the rendered image.')
  try {
    gl.flush()
    for (;;) {
      signal?.throwIfAborted()
      const state = gl.clientWaitSync(fence, 0, 0)
      if (state === gl.WAIT_FAILED) throw new Error('The graphics device could not read the rendered image.')
      if (state !== gl.TIMEOUT_EXPIRED) return
      await yieldFrame()
    }
  } finally {
    gl.deleteSync(fence)
  }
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
    color: tint.clone().lerp(white, 0.085 * clarity),
    attenuationColor: tint.lerp(white, 0.035),
    attenuationDistance: 0.176,
    thickness: 0.1,
    transmission: 1 - source.roughness ** 2 * 0.78,
    ior: 1.325,
    emissive: source.emissive.clone().multiplyScalar(0.8),
    roughness: Math.max(0.045, source.roughness ** 2 * 0.28),
    metalness: source.metalness,
  })
}

// Keep the bath surface optically thin so submerged lettering stays aligned
// with its guide. Closed acrylic walls and arm covers refract on both faces.
const media = {
  gel:     { ior: 1.345, roughness: 0.014, tint: 0xf3fbff },
  acrylic: { ior: 1.49, roughness: 0.035, tint: 0xc2ecff, distance: 0.24 },
  // The loom's stacked covers amplify bright internal reflections. Keep
  // the stronger highlights on the small resin caps and the metal below.
  resin:   { ior: 1.32, roughness: 0.045, specularIntensity: 0.55, tint: 0xc8eeff, distance: 0.48 },
  frosted: { ior: 1.205, roughness: 0.082, specularIntensity: 0.01, tint: 0xc5e4f0, distance: 0.6 },
}
export function tracedMedium(medium) {
  const { ior, roughness, tint, distance, specularIntensity = 1 } = media[medium]
  return new MeshPhysicalMaterial({
    ...(distance ? { side: DoubleSide } : {}),
    color: distance ? 0xffffff : tint,
    transmission: 1, ior, roughness, specularIntensity, metalness: 0,
    thickness: distance ? 1 : 0,
    attenuationColor: tint,
    attenuationDistance: distance ?? Infinity,
  })
}

export function tracedFilament(source) {
  if (source.name === 'Polished silicone') return tracedSilicone(source)
  // A small transmitted component gives each layer depth without making
  // the entire strand as clear as the silicone.
  return new MeshPhysicalMaterial({
    color: source.color, side: DoubleSide, metalness: 0, roughness: 0.245,
    ior: 1.45, transmission: 0.14, thickness: 0.01,
    attenuationDistance: 0.08,
    attenuationColor: source.color.clone().lerp(new Color(0xffffff), 0.2),
  })
}

// Keep P3 exports on WebGL to preserve their colour space.
async function preferredRenderer(width, height) {
  const gpu = globalThis.navigator?.gpu
  if (!gpu || inkSpace() !== 'srgb') return
  const adapter = await gpu.requestAdapter()
  if (!adapter || Math.max(width, height) > adapter.limits.maxTextureDimension2D) return
  const { createGPU } = await import('./webgpu-still.js?v=2')
  let gpuSession
  return {
    async render(scene, camera, samples, signal, progress) {
      gpuSession ??= await createGPU(adapter, width, height, samples, signal)
      return gpuSession.render(scene, camera, progress)
    },
    dispose() { gpuSession?.dispose() },
  }
}

// Retry the entire encode on a GPU failure so a cut never changes the
// rendering backend. Codec errors and cancellation belong to the caller.
export async function traceVideo(currentView, width, height, signal, encode, create = traceSession, preferred = preferredRenderer) {
  signal.throwIfAborted()
  let render, frameError
  async function run(gpu) {
    signal.throwIfAborted()
    const session = create(false, gpu)
    try {
      return await encode(async () => {
        // Cuts can replace both objects after the encoder has started.
        const { scene, model, camera } = currentView()
        try {
          return await session.frame(scene, model, camera, width, height, gpu ? 16 : 8, signal)
        } catch (error) {
          frameError = error
          throw error
        }
      }, gpu ? 'WebGPU' : 'WebGL')
    } finally {
      await session.dispose()
    }
  }
  try {
    render = await preferred(width, height)
    if (render) return await run(render)
  } catch (error) {
    signal.throwIfAborted()
    if (error?.name === 'AbortError' || (render && error !== frameError)) throw error
    console.warn('WebGPU unavailable, restarting video with WebGL.', error)
  }
  return run()
}

// A failed GPU read or a lost context can be transient. Release the entire
// first session before rebuilding with smaller targets, never switch to raster.
export async function traceStill(scene, model, lens, width, height, samples, signal, progress, surfaceOnly, create = traceSession, preferred = preferredRenderer) {
  signal?.throwIfAborted()
  const args = [scene, model, lens, width, height, samples, signal, progress, surfaceOnly]
  try {
    const render = await preferred(width, height)
    signal?.throwIfAborted()
    if (render) {
      const session = create(false, render)
      try {
        return await session.frame(...args)
      } finally {
        await session.dispose()
      }
    }
  } catch (error) {
    signal?.throwIfAborted()
    if (error?.name === 'AbortError') throw error
    console.warn('WebGPU unavailable, retrying the still with WebGL.', error)
    progress?.(0, 'webgl')
  }
  for (const compact of [false, true]) {
    signal?.throwIfAborted()
    let session
    try {
      session = create(compact)
      return await session.frame(...args)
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

function webGLResources(compact) {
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
  const filter = createResolve(compact)
  const shader = tracer._pathTracer.material
  const origin = balanceLights(shader)
  const standardShader = shader.fragmentShader
  const opticalShader = transmissionShader(standardShader)
  const siliconeShader = transmissionShader(standardShader, { silicone: true })
  tracer.stableNoise = true
  tracer.bounces = 3
  tracer.filterGlossyFactor = 0.22
  tracer.renderDelay = tracer.fadeDuration = tracer.minSamples = 0
  tracer.rasterizeScene = tracer.dynamicLowRes = false
  const textureSize = compact ? 1024 : 2048
  tracer.textureSize.set(textureSize, textureSize)
  return { renderer, compiling, tracer, filter, shader, origin, standardShader, opticalShader, siliconeShader }
}

export function traceSession(compact = false, renderGPU) {
  const { renderer, compiling, tracer, filter, shader, origin, standardShader, opticalShader, siliconeShader } =
    renderGPU ? {} : webGLResources(compact)
  const scene = new Scene()
  scene.background = new Color(0xe9e9e9)
  const ground = new Mesh(
    new PlaneGeometry(160, 160),
    new MeshStandardMaterial({ roughness: 0.92 }),
  )
  ground.material.userData.shadowReceiver = true
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.003
  const copies = new WeakMap()
  // The guide uploads cropped geometry to the GPU. Release those temporary
  // buffers between video frames without disposing the live model.
  const cropped = []
  const finished = new Map()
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
        finish.userData.panelInk = true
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
    if (part.name === 'Filament') {
      if (!opticalMaterials.has(source)) opticalMaterials.set(source, tracedFilament(source))
      return opticalMaterials.get(source)
    }
    if (part.name === 'BathTray') {
      if (!opticalMaterials.has(source)) {
        const tray = source.clone()
        tray.emissive.setHex(0x434d5d)
        tray.roughness = 0.62
        tray.userData.shadowReceiver = true
        opticalMaterials.set(source, tray)
      }
      return opticalMaterials.get(source)
    }
    const medium = source.userData.opticalMedium ?? source.userData.traceResin
    if (!medium) return source
    if (!opticalMaterials.has(medium)) opticalMaterials.set(medium, tracedMedium(medium))
    return opticalMaterials.get(medium)
  }
  return {
    async frame(source, model, camera, width, height, samples, signal, progress, surfaceOnly = false) {
      signal?.throwIfAborted()
      model.updateWorldMatrix(true, true)
      releaseCrops()
      scene.clear()
      const bath = source.userData.machine === 'gel'
      const mirror = source.userData.machine === 'mirror'
      const optical = bath || mirror
      const plotter = source.userData.machine === 'plotter'
      // Compensate for the cooler plotter light on the neutral backdrop.
      // A trace session can switch machines between consecutive frames.
      ground.material.color.setHex(plotter ? 0xcdcac7 : 0xb7b8ba)
      if (!surfaceOnly) scene.add(ground)
      scene.environment = source.environment
      scene.environmentIntensity = optical ? 0.49 : 0.53
      for (const light of source.children) {
        if (!light.isDirectionalLight) continue
        // Shape the three panels into strip reflections on curved gel.
        // On the plotter a smaller key keeps the nib shadow legible.
        const distance = light.position.distanceTo(light.target.position)
        const penKey = plotter && light.castShadow
        const width = distance * (penKey ? 0.28 : 0.62),
          height = distance * (penKey ? 0.19 : bath ? 0.16 : light.castShadow ? 0.47 : 0.21)
        const copy = new RectAreaLight(
          light.color,
          ((plotter ? 0.49 : bath ? 0.72 : 0.76) * light.intensity * distance ** 2) / (width * height),
          width,
          height,
        )
        // Cooler, softer panel light keeps white paper below the highlight
        // roll-off and leaves more room for the sky reflection on the rails.
        if (plotter) copy.color.multiply(new Color(0xdceaff))
        copy.position.copy(light.position)
        copy.lookAt(light.target.position)
        scene.add(copy)
      }
      const activeDeposits = new Set()
      model.traverseVisible((part) => {
        if (!part.isMesh || part.name === 'PaperDetail' || !part.geometry.drawRange.count) return
        // The envelope already includes the rounded end of a partial bead.
        if (part.parent?.roundDeposit && part.name === 'GelPrint') return
        let copy = copies.get(part)
        if (!copy) {
          copy = new Mesh(part.geometry, part.material)
          copy.name = part.name
          copy.matrixAutoUpdate = false
          copies.set(part, copy)
        }
        if (part.roundDeposit) {
          activeDeposits.add(part.roundDeposit)
          copy.geometry = traceBead(part.roundDeposit, part.geometry.drawRange.count, finished, cropped)
          if (!copy.geometry) return
        } else {
          copy.geometry = exportGeometry(part.geometry)
          if (copy.geometry !== part.geometry) cropped.push(copy.geometry)
        }
        copy.material = materialFor(part, bath)
        copy.matrix.copy(part.matrixWorld)
        scene.add(copy)
      })
      for (const [shape, geometry] of finished) {
        if (!activeDeposits.has(shape)) {
          geometry.dispose()
          finished.delete(shape)
        }
      }
      if (renderGPU) return renderGPU.render(scene, camera, samples, signal, progress)
      // Bound repeated internal reflections between the arm's nested
      // covers. Restore the normal traversal limit when a film cuts away.
      tracer.transmissiveBounces = mirror ? 6 : 10
      let fragment = standardShader
      if (bath || source.userData.machine === 'printer') fragment = siliconeShader
      else if (mirror) fragment = opticalShader
      if (shader.fragmentShader !== fragment) {
        shader.fragmentShader = fragment
        shader.needsUpdate = true
      }
      renderer.toneMapping = NeutralToneMapping
      const image = document.createElement('canvas')
      unfinishedImage = image
      image.width = width
      image.height = height
      // The ray tracer reads back encoded bytes in the scene's working primaries.
      const output = image.getContext('2d', { willReadFrequently: true, colorSpace: inkSpace() })
      if (!output) throw new DOMException('Could not allocate the PNG canvas.', 'EncodingError')
      const view = camera.clone()
      // Bound the floating-point accumulation targets even for a 4K bath.
      // Camera view offsets address the original image, preserving pixel pitch
      // and the projection at every join. Build the BVH once per frame.
      const tileSize = compact ? 512 : bath ? 896 : 1280
      const radius = filterRadius(width, height)
      const cols = Math.ceil(width / tileSize),
        rows = Math.ceil(height / tileSize)
      tracer.renderToCanvasCallback = (target, renderer, quad) =>
        filter.resolve(target, renderer, quad, scene, view, samples, bath, radius)
      tracer.setScene(scene, view)
      const gl = renderer.getContext()
      const total = cols * rows
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
          const index = row * cols + col
          const x = Math.floor((col * width) / cols),
            y = Math.floor((row * height) / rows)
          const w = Math.floor(((col + 1) * width) / cols) - x,
            h = Math.floor(((row + 1) * height) / rows) - y
          progress?.(index / total, false, { x, y, w, h })
          // Sample across tile boundaries, then read back only the interior.
          const { left, top, bottom, tw, th } = tileWindow(x, y, w, h, width, height, radius)
          origin?.set(x - left, height - y - h - bottom)
          renderer.setSize(tw, th, false)
          view.setViewOffset(width, height, x - left, y - top, tw, th)
          tracer.setCamera(view)
          const batchSize = mirror ? 256 : 512
          tracer.tiles.set(Math.ceil(tw / batchSize), Math.ceil(th / batchSize))
          tracer.renderToCanvas = false
          let submitted = 0
          while (tracer.samples < samples) {
            signal?.throwIfAborted()
            if (gl.isContextLost()) throw new Error('Path tracing lost its graphics context.')
            tracer.renderSample()
            if (mirror && tracer.samples > 0 && ++submitted % 4 === 0) await finishSample(gl, signal)
            if (tracer.samples < samples) progress?.((index + tracer.samples / samples) / total)
            await yieldFrame()
          }
          signal?.throwIfAborted()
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
          // Let the preview copy the finished interior synchronously. The
          // accumulation buffers and padded tile edges never leave the GPU.
          progress?.((index + 1) / total, false, { x, y, w, h, image })
        }
      unfinishedImage = null
      return image
    },
    async dispose() {
      if (unfinishedImage) unfinishedImage.width = unfinishedImage.height = 1
      if (renderer && !renderer.getContext().isContextLost()) await Promise.allSettled(compiling)
      for (const material of opticalMaterials.values()) {
        material.map?.dispose()
        material.dispose()
      }
      ground.geometry.dispose()
      ground.material.dispose()
      for (const geometry of finished.values()) geometry.dispose()
      finished.clear()
      releaseCrops()
      if (renderGPU) return renderGPU.dispose()
      filter.dispose()
      tracer.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
