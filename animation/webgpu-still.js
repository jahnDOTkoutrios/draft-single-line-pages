// Pinned three-gpu-pathtracer example modules. See gpu/LICENSES.txt.
// Load on demand so normal drawing and WebGL-only devices pay no GPU setup cost.
import { P as WebGPURenderer, k as RectAreaLightNode } from './gpu/ggx.wgsl-Bktqx7V8.js'
import { t as LTC } from './gpu/RectAreaLightTexturesLib-hzqJ5-R1.js'
import { n as WebGPUPathTracer, t as BVHWorker } from './gpu/GenerateMeshBVHWorker-DK3L8Nni.js'
import { n as OIDNDenoiser, t as loadDenoiser } from './gpu/main-CBkhO2BS.js'
import { n as FSRUpscaler, t as Upscaler } from './gpu/dist-BllRCDzk.js'

LTC.init()
RectAreaLightNode.setLTC(LTC)
const weights = new URL('./gpu/rt_hdr_alb_nrm-BtuxMGcR.tza', import.meta.url).href
const ACESFilmicToneMapping = 4

export async function createGPU(adapter, width, height, samples, signal) {
  // Fetch before tracing. A missing weights file should go straight to
  // WebGL instead of wasting a full render and failing at the last pass.
  const response = await fetch(weights, { signal })
  if (!response.ok) throw new Error('Denoiser weights unavailable')
  const network = await response.arrayBuffer()
  const { maxBufferSize, maxStorageBufferBindingSize } = adapter.limits
  const renderer = new WebGPURenderer({
    antialias: true, requiredLimits: { maxBufferSize, maxStorageBufferBindingSize },
  })
  let tracer, denoiser, fsr, failure, device, model
  function fail(event) {
    failure = event.error ?? new Error('WebGPU render failed')
  }
  try {
    await renderer.init()
    device = renderer.backend.device
    if (!device) throw new Error('WebGPU device unavailable')
    device.addEventListener('uncapturederror', fail)
    device.lost.then(info => { failure = new Error(info.message || 'WebGPU device lost') })
    signal?.throwIfAborted()
    renderer.setSize(width, height, false)
    renderer.toneMapping = ACESFilmicToneMapping
    tracer = new WebGPUPathTracer(renderer)
    tracer.setBVHWorker(BVHWorker)
    tracer.frameBudget = 250000
    tracer.maxSamples = samples
    // Initialize explicitly so a rejected model load cannot leave a failed
    // promise in the denoiser's resource cache during disposal.
    model = await loadDenoiser(network, { device, hdr: true })
    signal?.throwIfAborted()
    denoiser = new OIDNDenoiser({
      auxWeightsUrl: weights,
      loadDenoiser: () => {
        const ready = model
        model = null // ownership passes to the denoiser
        return ready
      },
    })
    denoiser.addEventListener('error', fail)
    tracer.setDenoiser(denoiser)
    fsr = new FSRUpscaler({ Upscaler })
    fsr.sharpness = 1
    tracer.setUpscaler(fsr)

    // Unlike the tiled WebGL path the entire image converges at once.
    // Copy a preview only when the displayed sample count changes.
    const frame = { x: 0, y: 0, w: width, h: height }
    let count = 0, shown = 0
    tracer.addEventListener('progress', event => {
      if (event.samples) count = Math.floor(event.samples.avg)
    })
    const image = document.createElement('canvas')
    image.width = width
    image.height = height
    const ctx = image.getContext('2d')
    ctx.globalCompositeOperation = 'copy'
    return { render, dispose }

    // Rebuild the changing scene but keep the device, denoiser and output
    // canvas for the whole export. The encoder copies each frame immediately.
    async function render(scene, camera, progress) {
      signal?.throwIfAborted()
      if (failure) throw failure
      count = shown = 0
      await tracer.setScene(scene, camera)
      let lastChange = performance.now()
      for (;;) {
        signal?.throwIfAborted()
        if (failure) throw failure
        tracer.renderSample()
        if (tracer.complete && denoiser.complete) break
        if (count > shown) {
          shown = count
          lastChange = performance.now()
          progress?.(count / (samples + 1), false, { ...frame, image: renderer.domElement })
        }
        if (performance.now() - lastChange > 90000) throw new Error('WebGPU render stalled')
        await new Promise(requestAnimationFrame)
      }
      // Read in the presentation frame, before the browser recycles the texture.
      ctx.drawImage(renderer.domElement, 0, 0)
      await device.queue.onSubmittedWorkDone()
      signal?.throwIfAborted()
      if (failure) throw failure
      if (!ctx.getImageData(width >> 1, height >> 1, 1, 1).data[3])
        throw new Error('WebGPU returned an empty frame')
      progress?.(1, false, { ...frame, image })
      return image
    }
  } catch (error) {
    dispose()
    throw error
  }

  function dispose() {
    device?.removeEventListener('uncapturederror', fail)
    tracer?.dispose()
    model?.dispose()
    denoiser?.dispose()
    fsr?.dispose()
    renderer.dispose()
  }
}
