// Synchronous by design. A refresh immediately after a keystroke must be safe.
// Persist editor state separately so moving the playhead cannot overwrite
// another tab's project or rotate a good backup.
const key = 'draft-animator-v1'
const backup = key + ':backup'
const ui = key + ':editor'
const damaged = key + ':unreadable'

function get(area, name) {
  try {
    if (area === 'history') return history.state?.[name] ?? null
    return globalThis[area].getItem(name)
  } catch {
    return null
  }
}
function put(area, name, data) {
  try {
    if (area === 'history') {
      history.replaceState({ ...history.state, [name]: data }, '')
      return get(area, name) === data
    }
    const target = globalThis[area]
    target.setItem(name, data)
    return target.getItem(name) === data
  } catch {
    return false
  }
}
const scopes = ['localStorage', 'sessionStorage', 'history']
function write(name, raw) {
  for (const scope of scopes) if (put(scope, name, raw)) return scope
  return null
}
function unpack(raw) {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}
const stamp = (raw) => Number(unpack(raw)?.savedAt) || 0
function entries(name) {
  return scopes
    .map((scope) => ({ scope, raw: get(scope, name) }))
    .filter((e) => e.raw !== null)
    .sort((a, b) => stamp(b.raw) - stamp(a.raw))
}
export function drafts(parse, report) {
  let current = null,
    previous = null,
    invalid = null,
    lastCheckpoint = 0
  let nextCheckpoint = false
  const decode = (entry) => {
    if (!entry) return null
    try {
      const project = parse(entry.raw)
      const data = JSON.parse(entry.raw)
      return {
        ...entry,
        project,
        id: data.revision || 'legacy',
        savedAt: Number.isSafeInteger(data.savedAt) ? data.savedAt : 0,
        version: data.formatVersion,
      }
    } catch {
      return null
    }
  }
  function load() {
    const originals = entries(key)
    const copies = entries(backup)
    for (const entry of [...originals, ...copies]) {
      const parsed = decode(entry)
      if (!parsed) {
        if (!invalid) invalid = entry.raw
        continue
      }
      if (!current) current = parsed
      else if (!previous && parsed.raw !== current.raw) previous = parsed
    }
    const view = entries(ui)
      .map((e) => unpack(e.raw))
      .find((e) => e?.revision === current?.id)
    const recovered = !!current && originals[0]?.raw !== current.raw
    report(current?.scope, current?.savedAt, recovered, invalid !== null)
    return current ? { ...current, view, recovered } : null
  }
  function save(project) {
    // Ensure an unreadable or newer-version project remains available for download.
    if (invalid !== null && !entries(damaged).length) write(damaged, invalid)
    const latest = entries(key)[0]
    const other = latest && latest.raw !== current?.raw ? decode(latest) : null
    const savedAt = Math.max(Date.now(), (current?.savedAt || 0) + 1, (other?.savedAt || 0) + 1)
    const revision = savedAt.toString(36) + '-' + Math.random().toString(36).slice(2, 10)
    const raw = JSON.stringify({ ...project, formatVersion: 4, savedAt, revision })
    const before = other || current
    if (before && (nextCheckpoint || other || savedAt - lastCheckpoint > 30000)) {
      if (write(backup, before.raw)) {
        previous = { raw: before.raw, scope: before.scope }
        lastCheckpoint = savedAt
      }
    }
    nextCheckpoint = false
    const currentInDanger = invalid !== null && !scopes.some((scope) => get(scope, damaged) === invalid)
    const scope = currentInDanger
      ? scopes.find((k) => get(k, key) !== invalid && put(k, key, raw))
      : write(key, raw)
    if (scope) current = { raw, id: revision, savedAt, scope }
    report(scope || 'failed', savedAt, false, invalid !== null)
    return !!scope
  }
  function remember(view) {
    if (!current) return
    const primary = entries(key)[0]
    if (primary && primary.raw !== current.raw && decode(primary)) return
    const data = JSON.stringify({ ...view, revision: current.id, savedAt: Date.now() })
    if (!put(current.scope, ui, data)) write(ui, data)
  }
  return {
    load,
    save,
    remember,
    checkpoint() {
      nextCheckpoint = true
    },
    previous: () => decode(previous),
    invalid: () => invalid ?? entries(damaged)[0]?.raw,
    current: () => current,
    view: () => entries(ui).map(entry => unpack(entry.raw)).find(view => view?.revision === current?.id),
  }
}

// Keep at most one finished video. Browser storage may be disabled or full.
// The in-memory download remains usable if the database write is refused.
export async function videoCache(action, value) {
  const request = indexedDB.open('draft-video', 1)
  const db = await new Promise((resolve, reject) => {
    request.onupgradeneeded = () => request.result.createObjectStore('exports')
    request.onsuccess = () => resolve(request.result)
    request.onerror = request.onblocked = () => reject(new Error('Video storage unavailable.'))
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('exports', action === 'read' ? 'readonly' : 'readwrite')
      const table = tx.objectStore('exports')
      const op =
        action === 'read'
          ? table.get('last')
          : action === 'remove'
            ? table.delete('last')
            : table.put(value, 'last')
      tx.oncomplete = () => resolve(op.result)
      tx.onabort = tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
