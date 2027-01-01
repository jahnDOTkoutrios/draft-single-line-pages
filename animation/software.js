import { Vector3, OrthographicCamera, Color } from './vendor.js?v=6'
import { gelKey } from './gel-light.js'

// Software rendering for browsers where WebGL is disabled. Both renderers use
// the same Three scene, including the moving carriage and pen-mounted camera.
export function softwareRenderer(canvas, paper) {
  const output = canvas.getContext('2d', { alpha: false })
  const image = document.createElement('canvas')
  const surface = image.getContext('2d', { alpha: false })
  const textures = new WeakMap()
  const buffers = new WeakMap()
  // The caller already sized the output for the screen. Limit only the
  // moving CPU raster, keeping a smaller working set on touch devices.
  const movingPixels = globalThis.matchMedia?.('(pointer: coarse)').matches ? 450000 : 1300000
  let pixels,
    depth,
    width,
    height,
    bytes,
    filtered,
    fast = false
  function setSize(w, h, quick, quality = 'high') {
    fast = quick
    // The viewer calls this every frame. Setting either dimension, even
    // to the same value, clears the canvas and resets its drawing state.
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    filtered = !quick && quality !== 'draft'
    output.imageSmoothingQuality = filtered ? 'high' : quick ? 'medium' : 'low'
    const ultra = filtered && quality === 'ultra'
    // Supersample within a fixed pixel budget, independent of export size.
    const budget = ultra ? 6000000 : 1600000
    const scale = quick
      ? Math.min(1, Math.sqrt(movingPixels / (w * h)))
      : filtered
        ? Math.min(ultra ? 3 : 2, Math.max(1, Math.sqrt(budget / (w * h))))
        : 1
    const nextWidth = Math.max(1, Math.round(w * scale))
    const nextHeight = Math.max(1, Math.round(h * scale))
    if (width === nextWidth && height === nextHeight) return
    width = nextWidth
    height = nextHeight
    pixels = surface.createImageData(width, height)
    bytes = new Uint32Array(pixels.data.buffer)
    depth = new Float32Array(bytes.length)
  }
  function texture(source, dynamic = false) {
    const cached = textures.get(source)
    const reusable = !dynamic || Number.isFinite(source.version)
    if (reusable && cached && cached.version === source.version) return cached.image
    // The ink delta normally covers just a few millimetres. Avoid reading
    // and copying the entire paper back on every frame.
    if (
      dynamic &&
      source.dirty &&
      cached &&
      cached.version === source.version - 1 &&
      cached.image.width === source.width &&
      cached.image.height === source.height
    ) {
      const { l, t, w, h } = source.dirty
      const { data } = source.getContext('2d').getImageData(l, t, w, h)
      const stride = cached.image.width
      for (let y = 0; y < h; y++)
        cached.image.data.set(data.subarray(y * w * 4, (y + 1) * w * 4), ((t + y) * stride + l) * 4)
      cached.version = source.version
      return cached.image
    }
    let buffer = source
    if (!source.getContext) {
      buffer = document.createElement('canvas')
      buffer.width = source.width
      buffer.height = source.height
      buffer.getContext('2d').drawImage(source, 0, 0)
    }
    // Keep host-object getters out of the texture sampler's per-pixel loop.
    const { width, height } = buffer
    const { data } = buffer.getContext('2d').getImageData(0, 0, width, height)
    const tex = { width, height, data }
    if (reusable) textures.set(source, { version: source.version, image: tex })
    return tex
  }
  const key = new Vector3(-7, 12, 6).normalize()
  const bathLight = new Vector3(...gelKey).normalize()
  const bathHalf = new Vector3()
  const fill = new Vector3(4, 10, -8).normalize()
  const light = new Vector3()
  const view = new Vector3()
  const right = new Vector3()
  const normal = new Vector3()
  const tile = new Color()
  const position = new Vector3()
  // Milling replaces a few tiles as the end mill advances. All tiles are
  // drawn in world coordinates, so reuse one projected buffer for the
  // largest visible tile instead of caching every revision of every mesh.
  const plateVertices = []
  function projectPlate(geometry, camera, sx, sy, count) {
    const { position, normal, uv, color } = geometry.attributes
    const xyz = position.array,
      normals = normal.array,
      st = uv.array,
      rgb = color.array
    const matrix = camera.matrixWorldInverse.elements
    const length = geometry.userData.vertexCount ?? (geometry.index ? position.count : count)
    while (plateVertices.length < length)
      plateVertices.push({
        x: 0,
        y: 0,
        z: 0,
        u: 0,
        v: 0,
        red: 0,
        green: 0,
        blue: 0,
        shade: 0,
        shine: 0,
        cut: 0,
      })
    for (let i = 0, j = 0; i < length; i++, j += 3) {
      const v = plateVertices[i]
      const x = xyz[j],
        y = xyz[j + 1],
        z = xyz[j + 2]
      v.x = sx * (matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12])
      v.y = sy * (matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13])
      v.z = -(matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14])
      v.u = st[i * 2]
      v.v = st[i * 2 + 1]
      v.red = rgb[j]
      v.green = rgb[j + 1]
      v.blue = rgb[j + 2]
      v.feed = geometry.attributes.feed.array[i]
      v.cut = Math.min(1, Math.max(0, (0.326 - y) * 300))
      const ny = normals[j + 1]
      if (ny > 0.9999) {
        v.shade = 0.925
        v.shine = 0
        continue
      }
      const nx = normals[j],
        nz = normals[j + 2]
      const lit = Math.max(0, nx * key.x + ny * key.y + nz * key.z)
      const lateral = nx * right.x + nz * right.z
      const front = Math.max(0, nx * view.x + ny * view.y + nz * view.z)
      const strip = 1 / (1 + 82 * (lateral + 0.44) ** 2) + 0.72 / (1 + 115 * (lateral - 0.75) ** 2)
      // Narrow grazing reflections pick out the chamfer above a dark wall.
      const wall = Math.sqrt(Math.max(0, 1 - ny * ny))
      v.shade = 0.31 + 0.34 * ny + 0.35 * lit
      v.shine = wall * (103 * strip + 58 * lit * lit + 23 * (1 - front) ** 2)
    }
    return plateVertices
  }
  function vertexBuffer(geometry) {
    if (!buffers.has(geometry)) {
      buffers.set(
        geometry,
        Array.from({ length: geometry.attributes.position.count }, () => ({})),
      )
    }
    return buffers.get(geometry)
  }
  function illuminate(v, n, mat) {
    if (mat.silicone) {
      const lit = Math.max(0, n.dot(bathLight))
      const edge = (1 - Math.abs(n.dot(view))) ** 2
      if (mat.tint) {
        // Approximate transmission per vertex when the bath has no WebGL
        // pass. Keep the pigment visible in shadow and roll a highlight
        // across the curved face as the camera turns.
        const reflection = Math.max(0, n.dot(bathHalf))
        v.red = .8 + .2 * v.red
        v.green = .7 + .3 * v.green
        v.blue = .7 + .3 * v.blue
        v.shade = .86 + .23 * lit + .12 * edge
        v.shine = 8 + 22 * edge + 78 * reflection ** 48
        return
      }
      v.shade = 0.47 + 0.78 * lit
      v.shine = edge * (10 + 44 * lit) + 32 * mat.gloss * lit ** 5
      return
    }
    const metal = mat.metal
    const brightness = 0.54 + 0.33 * Math.max(0, n.dot(key)) + 0.22 * Math.max(0, n.dot(fill)) + 0.07 * n.y
    const reflection = Math.max(0, n.dot(light))
    const facing = Math.max(0, n.dot(view))
    const edge = (1 - facing) ** 4
    const highlight = (14 + 98 * metal) * reflection ** 18 + metal * 20 * reflection ** 3
    // Long studio strips give the steel cylinders soft, continuous reflections.
    const lateral = n.dot(right)
    const leftBox = 1 / (1 + 52 * (lateral + 0.46) ** 2)
    const rightBox = 1 / (1 + 85 * (lateral - 0.79) ** 2)
    const strips = (leftBox + 0.8 * rightBox) * (1 - n.y * n.y)
    v.shade = brightness * (1 - 0.23 * metal)
    v.shine = highlight + mat.gloss * (strips * (17 + 103 * metal) + edge * (10 + 28 * metal))
    if (mat.pen) {
      const localY = position.y - mat.tipY
      // Occlusion beneath the lower clamp, and light reflected from the sheet.
      const underClamp = Math.max(0, 1 - Math.abs(localY - 0.2) * 7.5)
      const bounce = Math.max(0, 1 - localY * 7)
      v.shade *= 1.08 - 0.32 * underClamp + 0.17 * bounce
      v.shine *= 1.18 - 0.38 * underClamp
    }
  }
  // Project the head and nib onto the sheet in the direction opposite the key.
  // The tip's contact shadow diffuses and recedes every time the pen lifts.
  function paperLight(px, pz, mat) {
    if (mat.surfaceOnly) return 1
    const rail = Math.max(0, 1 - ((pz + 0.44) * 3.8) ** 2)
    const head = Math.max(0, 1 - ((px - 0.13) ** 2 + (pz + 0.16) ** 2) * 8)
    let amount = 0.992 - 0.09 * rail ** 2 - 0.21 * head ** 2
    if (Math.abs(px) > 0.33 || Math.abs(pz) > 0.33) return amount
    const diagonal = (px - pz) * 0.707107
    const cross = (px + pz) * 0.707107
    const d = diagonal - mat.shadowOffset
    const base = Math.max(0, 1 - d * d * mat.along - cross * cross * mat.across)
    const spread = mat.radius + Math.max(0, d) * 0.55
    const shaft = Math.max(0, 1 - (cross * cross) / (spread * spread))
    const distance = Math.max(0, 1 - ((d - 0.1) / 0.14) ** 2)
    amount -= mat.strength * (0.46 * base ** 2 + 0.22 * shaft ** 2 * distance)
    return amount
  }
  function clipEdge(a, b) {
    const k = (0.008 - a.z) / (b.z - a.z)
    const result = { z: 0.008 }
    for (const key of ['x', 'y', 'u', 'v', 'shine', 'shade']) result[key] = a[key] + k * (b[key] - a[key])
    if (a.rgb !== undefined) result.rgb = a.rgb
    if (a.red !== undefined)
      for (const key of ['red', 'green', 'blue']) result[key] = a[key] + k * (b[key] - a[key])
    if (a.cut !== undefined)
      for (const key of ['cut', 'feed']) result[key] = a[key] + k * (b[key] - a[key])
    return result
  }
  function clipped(a, b, c, material) {
    const polygon = [a, b, c]
    const visible = []
    for (let i = 0; i < 3; i++) {
      const current = polygon[i],
        next = polygon[(i + 1) % 3]
      if (current.z >= 0.008) visible.push(current)
      if (current.z >= 0.008 !== next.z >= 0.008) visible.push(clipEdge(current, next))
    }
    for (let i = 2; i < visible.length; i++) raster(visible[0], visible[i - 1], visible[i], material)
  }
  let perspective = false
  function raster(a, b, c, mat) {
    const ia = perspective ? 1 / a.z : 1,
      ib = perspective ? 1 / b.z : 1,
      ic = perspective ? 1 / c.z : 1
    const x0 = a.x * ia + (width - 1) * 0.5,
      y0 = a.y * ia + (height - 1) * 0.5
    const x1 = b.x * ib + (width - 1) * 0.5,
      y1 = b.y * ib + (height - 1) * 0.5
    const x2 = c.x * ic + (width - 1) * 0.5,
      y2 = c.y * ic + (height - 1) * 0.5
    const minX = Math.max(0, Math.ceil(Math.min(x0, x1, x2))),
      maxX = Math.min(width - 1, Math.floor(Math.max(x0, x1, x2)))
    const minY = Math.max(0, Math.ceil(Math.min(y0, y1, y2))),
      maxY = Math.min(height - 1, Math.floor(Math.max(y0, y1, y2)))
    if (minX > maxX || minY > maxY) return
    const area = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
    if (area >= -1e-6) return
    if (mat.mirror) {
      mat.r = a.rgb >> 16
      mat.g = (a.rgb >> 8) & 255
      mat.b = a.rgb & 255
    }
    const dx0 = (y1 - y2) / area,
      dy0 = (x2 - x1) / area
    const dx1 = (y2 - y0) / area,
      dy1 = (x0 - x2) / area
    // A long diagonal guide can cover the screen with thin triangles. Bound
    // the span at each row by the three barycentric half-planes.
    const span = maxX - minX > 24
    const dx2 = -dx0 - dx1
    let scallop = 0
    if (mat.plate && (a.cut > 0 || b.cut > 0 || c.cut > 0)) {
      const coverage =
        880 *
        Math.max(
          Math.abs((a.feed - c.feed) * dx0 + (b.feed - c.feed) * dx1),
          Math.abs((a.feed - c.feed) * dy0 + (b.feed - c.feed) * dy1),
        )
      scallop = 6 * Math.max(0, Math.min(1, (3.14 - coverage) * 0.47))
    }
    for (let y = minY; y <= maxY; y++) {
      const m0 = dx0 * (minX - x2) + dy0 * (y - y2)
      const n0 = dx1 * (minX - x2) + dy1 * (y - y2)
      let start = 0,
        end = maxX - minX
      if (span) {
        const o0 = 1 - m0 - n0
        if (dx0 > 0) start = Math.max(start, (-0.00001 - m0) / dx0)
        if (dx1 > 0) start = Math.max(start, (-0.00001 - n0) / dx1)
        if (dx2 > 0) start = Math.max(start, (-0.00001 - o0) / dx2)
        if (dx0 < 0) end = Math.min(end, (-0.00001 - m0) / dx0)
        if (dx1 < 0) end = Math.min(end, (-0.00001 - n0) / dx1)
        if (dx2 < 0) end = Math.min(end, (-0.00001 - o0) / dx2)
        start = Math.ceil(start)
      }
      let m = m0 + dx0 * start,
        n = n0 + dx1 * start
      for (let x = minX + start; x <= minX + end; x++, m += dx0, n += dx1) {
        const o = 1 - m - n
        if (m < -0.00001 || n < -0.00001 || o < -0.00001) continue
        const index = y * width + x
        const z = perspective ? 1 / (m * ia + n * ib + o * ic) : m * a.z + n * b.z + o * c.z
        if (z > depth[index] + 0.000001) continue
        const p = perspective ? m * ia * z : m,
          q = perspective ? n * ib * z : n,
          r = 1 - p - q
        let red = mat.r,
          green = mat.g,
          blue = mat.b
        let shade = a.shade * p + b.shade * q + c.shade * r
        let spec = a.shine * p + b.shine * q + c.shine * r
        if (mat.chrome) {
          const u = a.u * p + b.u * q + c.u * r
          const v = a.v * p + b.v * q + c.v * r
          shade = (0.17 + 0.68 * Math.abs(v)) * Math.min(1, 0.15 + Math.abs(u - 0.14) * 7)
          shade +=
            1.12 / (1 + ((u + 0.34) * 9) ** 4) +
            0.84 / (1 + ((u - 0.48) * 32) ** 2) +
            0.67 / (1 + ((v + 0.21) * 17) ** 2)
          spec *= 0.24
        }
        if (mat.blade) {
          // On the flat broad nib the softbox crosses the entire face, so
          // vertex lighting alone would lose the highlight between the edges.
          const offset = (a.u * p + b.u * q + c.u * r + mat.shift) / 0.022
          const band = 1 / (1 + offset * offset)
          spec += mat.gloss * (81 * band * band + 15 * band)
        }
        let alpha = 1
        if (mat.tex) {
          let tex = mat.tex
          let u = p * a.u + q * b.u + r * c.u,
            v = p * a.v + q * b.v + r * c.v
          if (mat.sheet) {
            const wx = (u - 0.5) * mat.w,
              wz = (v - 0.5) * mat.h
            shade = paperLight(wx - mat.x, wz - mat.z, mat)
            if (mat.detail) {
              const du = (wx - mat.detail.x) / mat.detail.size + 0.5
              const dv = (wz - mat.detail.z) / mat.detail.size + 0.5
              if (du >= 0 && du < 1 && dv >= 0 && dv < 1) {
                u = du
                v = dv
                tex = mat.patch
              }
            }
          }
          const tx = Math.max(0, Math.min(tex.width - 1, u * tex.width - 0.5))
          const ty = Math.max(0, Math.min(tex.height - 1, v * tex.height - 0.5))
          const data = tex.data
          const left = Math.floor(tx),
            top = Math.floor(ty)
          const i = 4 * (top * tex.width + left)
          if (filtered || mat.shadow || mat.decal || mat.sheet) {
            const next = left === tex.width - 1 ? i : i + 4
            const row = top === tex.height - 1 ? 0 : tex.width * 4
            const fx = tx - left,
              fy = ty - top
            const tl = (1 - fx) * (1 - fy),
              tr = fx * (1 - fy)
            const bl = (1 - fx) * fy,
              br = fx * fy
            if (mat.shadow || mat.decal) {
              alpha =
                tl * data[i + 3] + tr * data[next + 3] + bl * data[i + row + 3] + br * data[next + row + 3]
              if (!alpha) continue
              alpha /= 255
            }
            if (mat.shadow) {
              const luma = Math.round(backgroundLuma - (backgroundLuma - 30) * alpha)
              bytes[index] = 0xff000000 | (luma * 65793)
              continue
            }
            red = tl * data[i] + tr * data[next] + bl * data[i + row] + br * data[next + row]
            green =
              tl * data[i + 1] + tr * data[next + 1] + bl * data[i + row + 1] + br * data[next + row + 1]
            blue = tl * data[i + 2] + tr * data[next + 2] + bl * data[i + row + 2] + br * data[next + row + 2]
          } else {
            const sample = 4 * (Math.round(ty) * tex.width + Math.round(tx))
            red = data[sample]
            green = data[sample + 1]
            blue = data[sample + 2]
          }
        }
        if (mat.plate) {
          const wx = (a.u * p + b.u * q + c.u * r - 0.5) * mat.w
          const wz = (a.v * p + b.v * q + c.v * r - 0.5) * mat.h
          const cut = a.cut * p + b.cut * q + c.cut * r
          const falloff = paperLight(wx - mat.x, wz - mat.z, mat)
          // Two broad reflection cards across the brushed stock. The
          // recessed tool paths reflect a narrower cone of the studio.
          const band = wx * 0.8 - wz * 0.36 + mat.phase
          const gloss = 37 / (1 + 2.6 * band * band) + 17 / (1 + 13 * (band - 1.42) ** 2)
          spec = (spec + (gloss + 7) * (1 - 0.66 * cut)) * falloff
          if (scallop)
            spec += scallop * cut * falloff * Math.sin(880 * (a.feed * p + b.feed * q + c.feed * r) + mat.phase)
          shade *= falloff
        }
        if (mat.plate || mat.tint) {
          red *= a.red * p + b.red * q + c.red * r
          green *= a.green * p + b.green * q + c.green * r
          blue *= a.blue * p + b.blue * q + c.blue * r
        }
        if (mat.diffuser || mat.decal) {
          const edge = a.u * p + b.u * q + c.u * r
          if (mat.diffuser) alpha = mat.diffuser + (0.92 - mat.diffuser) * edge
          const under = bytes[index]
          const mix = (color, base) => Math.min(255, base * (1 - alpha) + alpha * (color * shade + spec)) | 0
          bytes[index] =
            0xff000000 |
            (mix(blue, (under >> 16) & 255) << 16) |
            (mix(green, (under >> 8) & 255) << 8) |
            mix(red, under & 255)
          continue
        }
        const rr = Math.min(255, red * shade + spec) | 0
        const gg = Math.min(255, green * shade + spec) | 0
        const bb = Math.min(255, blue * shade + spec) | 0
        bytes[index] = 0xff000000 | (bb << 16) | (gg << 8) | rr
        depth[index] = z
      }
    }
  }
  const nibRadius = {
    Fineliner: 0.012,
    Pencil: 0.008,
    Marker: 0.024,
    Jumbo: 0.068,
    'Broad nib': 0.022,
    'End mill': 0.016,
    'Fine mill': 0.008,
    'Face mill': 0.04,
    'Ball nose': 0.025,
    'V-bit': 0.02,
  }
  const backgroundPixel = 0xffe9e9e9
  const backgroundLuma = backgroundPixel & 255
  function render(scene, camera, detail = paper.detail, surfaceOnly = false) {
    if (
      fast &&
      !scene.userData.separating &&
      scene.userData.machine === 'plotter' &&
      !camera.isPerspectiveCamera &&
      camera.rotation.x === -Math.PI / 2
    ) {
      topView(scene, camera)
      return
    }
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    perspective = !!camera.isPerspectiveCamera
    const matrix = camera.projectionMatrix.elements
    const sx = width * 0.5 * matrix[0],
      sy = -height * 0.5 * matrix[5]
    const holder =
      scene.userData.machine === 'plotter'
        ? scene.getObjectByName('Steel_nib').parent
        : scene.getObjectByName('Workhead')
    const nib = holder.position
    const page = scene.getObjectByName('A4')
    const tool = holder.userData.tool
    const lift = Math.max(0, nib.y - 0.326)
    const radius = (nibRadius[tool] || 0.018) + 0.55 * lift
    const detailLayer = detail?.canvas && detail.size > 0 ? detail : null
    bytes.fill(layer ? 0 : backgroundPixel)
    depth.fill(Infinity)
    view.set(0, 0, 1).transformDirection(camera.matrixWorld)
    right.set(1, 0, 0).transformDirection(camera.matrixWorld)
    light.copy(view).add(key).normalize()
    bathHalf.copy(view).add(bathLight).normalize()
    const foreground = [],
      parts = [],
      covers = [],
      background = []
    scene.traverseVisible((mesh) => {
      if (!mesh.isMesh || mesh.geometry.drawRange.count === 0) return
      if (layer && kind(mesh, holder) !== layer) return
      // Avoid transforming the entire chassis in a magnified view.
      const geometry = mesh.geometry
      if (!geometry.boundingSphere) geometry.computeBoundingSphere()
      const sphere = geometry.boundingSphere
      const radius = sphere.radius * mesh.matrixWorld.getMaxScaleOnAxis()
      position.copy(sphere.center).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
      const extent = perspective ? -position.z + radius : 1
      // A disassembled batch can be outside its resting bounding sphere.
      if (mesh.frustumCulled && (
        position.z > radius ||
        (Math.abs(position.x) - radius) * matrix[0] > extent ||
        (Math.abs(position.y) - radius) * matrix[5] > extent
      ))
        return
      if (mesh.material.name === 'Diffuser') covers.push(mesh)
      else if (mesh.parent === holder || mesh.name === 'A4_2') foreground.push(mesh)
      else if (mesh.material.transparent) background.push(mesh)
      else parts.push(mesh)
    })
    // Draw the nib before the page, then the rails and finally the ground
    // shadow. Close-ups can reject hidden pixels before sampling textures.
    for (const mesh of [...foreground.reverse(), ...parts, ...background, ...covers]) {
      const geometry = mesh.geometry,
        material = mesh.material
      const { position: coords, normal: normals, uv } = geometry.attributes
      const rgb = material.color.getHex()
      // A masked canvas contains printed labels or a readout. Preserve its
      // colour even when it shares the transparent floor's depth settings.
      const decal = material.userData.panelInk || (material.map?.isCanvasTexture && material.alphaTest > 0)
      const mat = {
        r: rgb >> 16,
        g: (rgb >> 8) & 255,
        b: rgb & 255,
        tex: material.map ? texture(material.map.image, material.map.image === paper) : null,
        shadow: !decal && material.transparent && material.depthWrite === false,
        decal,
        sheet: mesh.name === 'A4_2',
        diffuser: material.name === 'Diffuser' ? material.opacity : 0,
        chrome: material.name === 'Loom chrome',
        chromeAngle: view.x + 0.39 * view.z,
        mirror: mesh.name === 'Mirrors',
        plate: mesh.name === 'MachinedPlate',
        silicone: mesh.name === 'GelPrint' || material.name === 'Polished silicone',
        tint: mesh.name === 'GelPrint' || mesh.name === 'BathTray' ? geometry.attributes.color : null,
        pen: mesh.parent === holder,
        blade: mesh.parent === holder && geometry.type === 'ExtrudeGeometry',
        shift: (view.z - view.x) * 0.038,
        tipY: nib.y,
        metal: material.metalness || 0,
        gloss: 1 - (material.roughness ?? 1) * 0.95,
      }
      if (mat.sheet || mat.plate) {
        Object.assign(mat, {
          phase: view.x * 0.87 + view.z * 0.27 + 0.34,
          x: nib.x,
          z: nib.z,
          w: page.scale.x * 2.97,
          h: page.scale.z * 2.1,
          radius,
          along: 1 / (radius * radius),
          across: 1 / (tool === 'Broad nib' ? (radius - 0.013) ** 2 : radius * radius),
          surfaceOnly,
          strength: 1 / (1 + 31 * lift),
          shadowOffset: 0.72 * lift,
          detail: detailLayer,
          patch: detailLayer && texture(detailLayer.canvas, true),
        })
      }
      const indices = geometry.index?.array
      const start = geometry.drawRange.start
      const stop = Math.min(indices?.length || coords.count, start + geometry.drawRange.count)
      const vertices = mat.plate ? projectPlate(geometry, camera, sx, sy, stop) : vertexBuffer(geometry)
      if (mat.silicone) mesh.normalMatrix.getNormalMatrix(mesh.matrixWorld)
      if (!mat.plate)
        for (let i = 0; i < coords.count; i++) {
          const v = vertices[i]
          if (mat.mirror)
            v.rgb =
              i % 4
                ? vertices[i - (i % 4)].rgb
                : tile.fromBufferAttribute(geometry.attributes.color, i).getHex()
          position.fromBufferAttribute(coords, i).applyMatrix4(mesh.matrixWorld)
          if (mat.tint) {
            // Convert the shared linear absorption and tray colours for the byte framebuffer.
            v.red = Math.sqrt(mat.tint.getX(i))
            v.green = Math.sqrt(mat.tint.getY(i))
            v.blue = Math.sqrt(mat.tint.getZ(i))
          }
          normal.fromBufferAttribute(normals, i)
          if (mat.silicone) normal.applyNormalMatrix(mesh.normalMatrix)
          else normal.transformDirection(mesh.matrixWorld)
          illuminate(v, normal, mat)
          position.applyMatrix4(camera.matrixWorldInverse)
          v.x = position.x * sx
          v.y = position.y * sy
          v.z = -position.z
          if (mat.diffuser) {
            v.u = (1 - Math.max(0, normal.dot(view))) ** 2
            v.v = 0
            continue
          }
          if (mat.chrome) {
            const f = 2 * normal.dot(view)
            v.u =
              f * (normal.x + 0.39 * normal.z) -
              mat.chromeAngle +
              0.32 *
                (mesh.matrixWorld.elements[12] +
                  0.39 * mesh.matrixWorld.elements[14] +
                  coords.getX(i) +
                  0.39 * coords.getZ(i))
            v.v = f * (normal.y - 0.16 * normal.x) - view.y + 0.16 * view.x
            continue
          }
          v.u = mat.blade ? coords.getX(i) + coords.getY(i) * 0.17 : uv ? uv.getX(i) : 0
          v.v = uv ? (material.map?.flipY ? 1 - uv.getY(i) : uv.getY(i)) : 0
        }
      for (let i = start; i < stop; i += 3) {
        const a = vertices[indices ? indices[i] : i],
          b = vertices[indices ? indices[i + 1] : i + 1],
          c = vertices[indices ? indices[i + 2] : i + 2]
        if (a.z >= 0.008 && b.z >= 0.008 && c.z >= 0.008) raster(a, b, c, mat)
        else if (a.z >= 0.008 || b.z >= 0.008 || c.z >= 0.008) clipped(a, b, c, mat)
      }
    }
    if (layer) return
    if (width === canvas.width && height === canvas.height) {
      output.putImageData(pixels, 0, 0)
    } else {
      if (image.width !== width) image.width = width
      if (image.height !== height) image.height = height
      surface.putImageData(pixels, 0, 0)
      output.drawImage(image, 0, 0, canvas.width, canvas.height)
    }
  }

  // With the orthographic camera directly overhead, translation and rotation
  // are exact in screen space. Cache the original top projections of the
  // chassis, moving rail and head, and composite live ink at display resolution.
  let layer, atlas
  function kind(mesh, holder) {
    if (
      mesh.parent === holder ||
      /^(Slider|Carriage|Bracket|Pen_yoke|Collet|Clamp|Finger|Bolt00[89]|Hex00[89])/.test(mesh.name)
    )
      return 'head'
    if (
      /^(Linear_bearing|Gantry|End_cap|Belt_cover|Crossbar|T_slot|X_|Bolt00[4-7]|Hex00[4-7])/.test(mesh.name)
    )
      return 'rail'
    if (mesh.name === 'A4_2') return 'paper'
    if (/^(Paper_stop|Bolt00[0-3]|Hex00[0-3])/.test(mesh.name)) return 'stops'
    return 'bed'
  }
  function project(scene, name, x, z, w, h, density) {
    const saved = { pixels, depth, bytes, width, height, filtered, fast }
    const view = new OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.01, 60)
    view.rotation.x = -Math.PI / 2
    view.position.set(x, 12, z)
    layer = name
    fast = false
    filtered = true
    width = Math.round(w * density)
    height = Math.round(h * density)
    pixels = surface.createImageData(width, height)
    bytes = new Uint32Array(pixels.data.buffer)
    depth = new Float32Array(bytes.length)
    render(scene, view, null)
    const result = document.createElement('canvas')
    result.width = width
    result.height = height
    result.getContext('2d').putImageData(pixels, 0, 0)
    layer = null
    ;({ pixels, depth, bytes, width, height, filtered, fast } = saved)
    return (ctx, cx, cz) => ctx.drawImage(result, cx - w / 2, cz - h / 2, w, h)
  }
  function topView(scene, camera) {
    const holder = scene.getObjectByName('Steel_nib').parent
    const { x, z } = holder.position
    const page = scene.getObjectByName('A4')
    const w = page.scale.x * 2.97,
      h = page.scale.z * 2.1
    if (atlas?.page !== page) {
      const density = Math.min(260, 1750 / (w + 3.33), 1750 / (h + 2.4))
      atlas = {
        page,
        heads: new Map(),
        bed: project(scene, 'bed', 0, 0, w + 3.33, h + 2.4, density),
        stops: project(scene, 'stops', 0, 0, w + 0.3, h + 0.3, density),
        rail: project(scene, 'rail', 0, z - 0.28, w + 1.23, 0.54, density * 1.6),
      }
    }
    const key = [holder.userData.tool, scene.getObjectByName('Barrel').material.color.getHex(), holder.userData.color2].join(':')
    if (!atlas.heads.has(key)) {
      if (atlas.heads.size > 40) atlas.heads.delete(atlas.heads.keys().next().value)
      atlas.heads.set(key, project(scene, 'head', x, z - 0.14, 0.54, 0.66, 640))
    }
    const ctx = output
    ctx.save()
    ctx.fillStyle = '#e9e9e9'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.translate(canvas.width / 2, canvas.height / 2)
    const scale = canvas.height / (camera.top - camera.bottom)
    ctx.scale(scale, scale)
    ctx.rotate(camera.rotation.y)
    ctx.translate(-camera.position.x, -camera.position.z)
    atlas.bed(ctx, 0, 0)
    ctx.drawImage(paper, -w / 2, -h / 2, w, h)
    atlas.stops(ctx, 0, 0)
    const shadow = ctx.createLinearGradient(0, z - 0.69, 0, z - 0.14)
    shadow.addColorStop(0, '#0000')
    shadow.addColorStop(0.5, '#0000001b')
    shadow.addColorStop(1, '#0000')
    ctx.fillStyle = shadow
    ctx.fillRect(-w / 2 - 0.2, z - 0.69, w + 0.4, 0.55)
    const shade = ctx.createRadialGradient(x + 0.08, z - 0.12, 0, x + 0.08, z - 0.12, 0.31)
    shade.addColorStop(0, '#0003')
    shade.addColorStop(1, '#0000')
    ctx.fillStyle = shade
    ctx.fillRect(x - 0.23, z - 0.43, 0.62, 0.62)
    atlas.rail(ctx, 0, z - 0.28)
    atlas.heads.get(key)(ctx, x, z - 0.14)
    ctx.restore()
  }
  return { setSize, render }
}
