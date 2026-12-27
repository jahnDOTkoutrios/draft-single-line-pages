// Store the existing GLB Blob directly. Read small windows for the ZIP checksum
// so even a long animation doesn't need a second full-size buffer on the JS heap.
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0)
  return n
})

async function crc32(blob, signal) {
  let crc = -1
  const chunk = 2 ** 20
  for (let i = 0; i < blob.size; i += chunk) {
    signal?.throwIfAborted()
    const bytes = new Uint8Array(await blob.slice(i, i + chunk).arrayBuffer())
    for (let j = 0; j < bytes.length; j++) crc = table[(crc ^ bytes[j]) & 255] ^ (crc >>> 8)
  }
  return ~crc
}

// A short, fixed list of uncompressed files. Store Unix permissions so Finder
// can open the launcher after extraction. No executable runs during export.
async function archive(entries, signal) {
  const data = [], directory = []
  let offset = 0, length = 0
  const now = new Date()
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)
  for (const [path, file, mode = 0o100644] of entries) {
    const name = new TextEncoder().encode(path)
    if (offset + file.size + length + 2 * name.length + 98 >= 2 ** 32)
      throw Error('The download is too large for ZIP32.')
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    local.setUint16(6, 0x800, true) // UTF-8
    local.setUint16(10, time, true)
    local.setUint16(12, date, true)
    local.setUint32(14, await crc32(file, signal), true)
    local.setUint32(18, file.size, true)
    local.setUint32(22, file.size, true)
    local.setUint16(26, name.length, true)
    const central = new DataView(new ArrayBuffer(46))
    central.setUint32(0, 0x02014b50, true)
    central.setUint16(4, 0x0314, true)
    new Uint8Array(central.buffer).set(new Uint8Array(local.buffer, 4), 6)
    central.setUint32(38, mode << 16, true)
    central.setUint32(42, offset, true)
    data.push(local, name, file)
    directory.push(central, name)
    offset += local.byteLength + name.length + file.size
    length += central.byteLength + name.length
  }
  signal?.throwIfAborted()
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, entries.length, true)
  end.setUint16(10, entries.length, true)
  end.setUint32(12, length, true)
  end.setUint32(16, offset, true)
  return new Blob([...data, ...directory, end], { type: 'application/zip' })
}

export async function restoreBundle(stem, glb, setup, signal) {
  signal?.throwIfAborted()
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(stem)) throw Error('Invalid export name.')
  const launcher = 'Restore Blender Rigs.command'
  const [command, helper, instructions] = await Promise.all(
    [launcher, 'relink.py', 'Read me.txt'].map(async name => {
      const url = new URL('./restore/' + name, import.meta.url)
      const response = await fetch(url, { signal, mode: 'same-origin', redirect: 'error' })
      if (!response.ok || response.headers.get('content-type')?.includes('text/html'))
        throw Error('Cannot download ' + name)
      const file = await response.blob()
      if (!file.size) throw Error('Missing ' + name)
      return file
    })
  )
  const root = stem + '/'
  return archive([
    [root + stem + '.glb', glb],
    [root + stem + '.py', setup],
    [root + launcher, command, 0o100755],
    [root + 'Helpers/relink.py', helper],
    [root + 'Read me.txt', instructions],
  ], signal)
}
