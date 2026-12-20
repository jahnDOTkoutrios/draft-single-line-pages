import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { readLighting } from '../animation/cycles.js'
import { machines } from '../animation/machines.js'

const asset = name => readFile(new URL('../assets/cycles/' + name, import.meta.url))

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
    assert.ok(contact.some(x => x > 0))
    assert.ok(gltf.scenes.every(s => s.nodes.length > 0))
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
      assert.ok(gltf.accessors[attr.TEXCOORD_1].normalized)
      assert.equal(gltf.accessors[attr.POSITION].count, source.length)
      assert.ok(source.every(i => i < count))
      assert.ok(faces.every(i => i < source.length))
      assert.deepEqual(values(primitive.indices), faces)
      const uv = values(attr.TEXCOORD_1)
      assert.equal(uv.length, 2 * source.length)
      assert.ok(u.every((x, i) => uv[2*i] === x && uv[2*i+1] === v[i]))
      const image = gltf.images[gltf.textures[ao.index].source]
      const png = end + 8 + gltf.bufferViews[image.bufferView].byteOffset
      assert.equal(file.readUInt32BE(png + 16), width)
      assert.equal(file.readUInt32BE(png + 20), height)
    }
  })
}
