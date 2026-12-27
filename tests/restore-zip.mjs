import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { restoreBundle } from '../animation/restore-zip.js'

const stem = 'Draft-16x9'
const glb = Buffer.from([0x67, 0x6c, 0x54, 0x46, 0, 0xff, 0x80])
const setup = Buffer.from('# Blender setup\n')
const bundle = signal => restoreBundle(stem, new Blob([glb]), new Blob([setup]), signal)
const helper = name => readFileSync(new URL('../animation/restore/' + name, import.meta.url))

function localFiles(t, missing) {
  t.mock.method(globalThis, 'fetch', async (url, { signal } = {}) => {
    signal?.throwIfAborted()
    assert.equal(url.protocol, 'file:')
    if (missing && url.pathname.endsWith(missing)) return new Response(null, { status: 404 })
    return new Response(readFileSync(url))
  })
}

test('restore ZIP preserves the GLB, setup, three helpers and executable launcher', async t => {
  localFiles(t)
  const zip = await bundle(new AbortController().signal)
  assert.equal(zip.type, 'application/zip')
  // Read with an independent ZIP implementation, including CRC checks, entirely in memory.
  const files = JSON.parse(execFileSync('python3', ['-c', `
import base64, io, json, sys, zipfile
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as z:
    print(json.dumps([[f.filename, f.create_system, f.external_attr >> 16,
        base64.b64encode(z.read(f)).decode()] for f in z.infolist() if not f.is_dir()]))
`], { input: Buffer.from(await zip.arrayBuffer()) }))
  const launcher = 'Restore Blender Rigs.command'
  const expected = new Map([
    [stem + '.glb', glb], [stem + '.py', setup],
    ['Helpers/relink.py', helper('relink.py')],
    [launcher, helper(launcher)], ['Read me.txt', helper('Read me.txt')],
  ])
  assert.equal(files.length, expected.size)
  for (const [path, platform, mode, encoded] of files) {
    assert.ok(path.startsWith(stem + '/'), path)
    const name = path.slice(stem.length + 1)
    if (name === launcher) {
      assert.equal(platform, 3)
      assert.ok(mode & 0o100)
    }
    assert.deepEqual(Buffer.from(encoded, 'base64'), expected.get(name), path)
    assert.ok(expected.delete(name))
  }
})

test('a cancelled export aborts ZIP creation', async t => {
  localFiles(t)
  await assert.rejects(bundle(AbortSignal.abort()), { name: 'AbortError' })
})

test('a missing restore helper fails instead of producing a partial ZIP', async t => {
  localFiles(t, '/relink.py')
  await assert.rejects(bundle(new AbortController().signal), /relink\.py/)
})
