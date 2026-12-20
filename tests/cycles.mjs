import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync, inflateSync } from 'node:zlib'
import { readLighting } from '../animation/cycles.js'
import { machines } from '../animation/machines.js'

const asset = name => readFile(new URL('../assets/cycles/' + name, import.meta.url))

// Decode only the non-interlaced, 8-bit grayscale PNGs produced by pack.py.
// Compare in row order so a stale or vertically flipped bake fails as well.
function checkPixels(png, width, height, light) {
  assert.equal(png.readUInt32BE(16), width)
  assert.equal(png.readUInt32BE(20), height)
  assert.deepEqual([...png.subarray(24, 29)], [8, 0, 0, 0, 0])
  const chunks = []
  for (let i = 8; i < png.length;) {
    const end = i + 8 + png.readUInt32BE(i)
    if (png.toString('ascii', i + 4, i + 8) === 'IDAT') chunks.push(png.subarray(i + 8, end))
    i = end + 4
  }
  const rows = inflateSync(Buffer.concat(chunks))
  assert.equal(rows.length, (width + 1) * height)
  let i = 0, p = 0
  for (let y = 0; y < height; y++) {
    const filter = rows[i++]
    assert.ok(filter <= 4)
    // Previously matched pixels are the neighbours used by PNG prediction.
    for (let x = 0; x < width; x++, p++) {
      const a = x ? light[p - 1] : 0
      const b = y ? light[p - width] : 0
      const c = x && y ? light[p - width - 1] : 0
      let predict = 0
      if (filter === 1) predict = a
      if (filter === 2) predict = b
      if (filter === 3) predict = (a + b) >> 1
      if (filter === 4) {
        const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c)
        predict = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      if (((rows[i++] + predict) & 255) !== light[p]) assert.fail(`Lightmap differs at ${x}, ${y}`)
    }
  }
}

for (const machine of Object.keys(machines)) {
  test(machine + ' lighting matches the GLB and uses the second UV set', async () => {
    const [file, web] = await Promise.all([asset(machine + '.glb'), asset(machine + '.bin')])
    assert.equal(file.toString('ascii', 0, 4), 'glTF')
    assert.equal(file.readUInt32LE(8), file.length)
    const end = 20 + file.readUInt32LE(12)
    const gltf = JSON.parse(file.toString('utf8', 20, end))
    const { meshes, light, contact, width, height } = readLighting(new Uint8Array(gunzipSync(web)))
    assert.equal(light.length, width * height)
    assert.ok(light.some(x => x < 128) && light.some(x => x > 240))
    const tile = 512 * 256
    assert.equal(contact.length, 4 * tile)
    const [head, rail, floor] = [contact.subarray(0, tile), contact.subarray(tile, 2 * tile), contact.subarray(2 * tile)]
    assert.ok(head.some(x => x > 0))
    assert.equal(rail.some(x => x > 0), machine !== 'mirror')
    assert.ok(floor.some(x => x > 128))
    for (const layer of [head, rail, floor]) {
      // The clamp at each projection boundary must meet neutral padding.
      assert.ok(layer.subarray(0, 512).every(x => x === 0))
      assert.ok(layer.subarray(-512).every(x => x === 0))
      for (let i = 0; i < layer.length; i += 512) {
        assert.equal(layer[i] + layer[i + 511], 0)
      }
    }
    assert.ok(gltf.scenes.every(s => s.nodes.length > 0))
    const assemblies = new Set(gltf.nodes.map(n => n.extras.assembly).filter(Number.isInteger))
    assert.ok(assemblies.size > 1, 'Moving hardware needs independent bakes')
    const textures = new Set()
    const byPath = new Map(gltf.nodes.map(n => [n.extras.source, gltf.meshes[n.mesh].primitives[0]]))
    assert.equal(meshes.length, [...byPath.values()].filter(p => 'TEXCOORD_1' in p.attributes).length)
    function values(index) {
      const field = gltf.accessors[index]
      const view = gltf.bufferViews[field.bufferView]
      assert.equal(field.componentType, 5123)
      return new Uint16Array(file.buffer, file.byteOffset + end + 8 + view.byteOffset, view.byteLength / 2)
    }
    for (const { path, count, source, faces, u, v } of meshes) {
      const primitive = byPath.get(path)
      const attr = primitive.attributes
      const ao = gltf.materials[primitive.material].occlusionTexture
      assert.equal(ao.texCoord, 1)
      textures.add(ao.index)
      assert.ok(gltf.accessors[attr.TEXCOORD_1].normalized)
      assert.equal(gltf.accessors[attr.POSITION].count, source.length)
      assert.ok(source.every(i => i < count))
      assert.ok(faces.every(i => i < source.length))
      assert.deepEqual(values(primitive.indices), faces)
      const uv = values(attr.TEXCOORD_1)
      assert.equal(uv.length, 2 * source.length)
      assert.ok(u.every((x, i) => uv[2*i] === x && uv[2*i+1] === v[i]))
    }
    assert.equal(textures.size, 1)
    const [id] = textures
    const image = gltf.images[gltf.textures[id].source]
    const view = gltf.bufferViews[image.bufferView]
    const offset = end + 8 + view.byteOffset
    checkPixels(file.subarray(offset, offset + view.byteLength), width, height, light)
    assert.ok(Math.max(width, height) <= 2048, 'Lightmap exceeds the mobile texture budget')
  })
}
