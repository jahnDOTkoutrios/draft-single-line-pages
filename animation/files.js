// Prepare real links before the user taps. A detached click after asynchronous
// rendering can lose the user gesture needed by file or share dialogs.
const el = (id) => document.getElementById(id)
const urls = new Map()
export function resetFile(name) {
  const prior = urls.get(name)
  if (prior) URL.revokeObjectURL(prior)
  urls.delete(name)
}
export function attachFile(name, link, blob, filename) {
  const url = URL.createObjectURL(blob)
  resetFile(name)
  urls.set(name, url)
  link.href = url
  link.download = filename
  return url
}
export function prepareFile(prefix, link, blob, filename) {
  const url = attachFile(prefix, link, blob, filename)
  const note = el(prefix + 'Note'),
    saveAs = el(prefix + 'SaveAs'),
    share = el(prefix + 'Share')
  const fallback =
    prefix === 'project'
      ? 'Copy JSON and keep it in a text file.'
      : 'Open the video and use your browser’s save controls.'
  const isProject = prefix === 'project'
  saveAs.hidden = typeof window.showSaveFilePicker !== 'function'
  saveAs.onclick = async () => {
    try {
      const file = await window.showSaveFilePicker({ suggestedName: filename })
      const writable = await file.createWritable()
      await writable.write(blob)
      await writable.close()
      note.textContent = 'Saved ' + file.name
    } catch (error) {
      if (error.name !== 'AbortError') note.textContent = 'Save as is unavailable. Try Download. ' + fallback
    }
  }
  let shared
  if (navigator.share && navigator.canShare && typeof File === 'function') {
    const formats = [[filename, blob.type]]
    if (isProject) formats.push([filename.replace(/\.json$/, '.txt'), 'text/plain'])
    for (const [name, type] of formats) {
      try {
        const file = new File([blob], name, { type })
        if (navigator.canShare({ files: [file] })) {
          shared = file
          break
        }
      } catch {}
    }
  }
  share.hidden = !shared
  share.onclick = async () => {
    if (!shared) return
    try {
      await navigator.share({ files: [shared] })
    } catch (error) {
      if (error.name !== 'AbortError') note.textContent = 'Sharing was blocked. Try Download. ' + fallback
    }
  }
  link.onclick = () => {
    const option = shared ? 'Share to save a copy.' : !saveAs.hidden ? 'Save as… to choose a folder.' : null
    note.textContent = 'No download? ' + (option ? 'Use ' + option + ' ' : '') + fallback
  }
  return url
}

export function projectFiles({ vault, getProject, parse, replace, pause, offerResume, toast }) {
  const dialog = el('projectDialog')
  const note = el('projectNote')
  const textBox = el('projectText')
  const transfer = el('transfer')
  const recover = el('recover')
  let json
  function open() {
    pause()
    offerResume()
    json = JSON.stringify({ ...getProject(), formatVersion: getProject().shots.some(s=>s.rig) ? 5 : 4 }, null, 2)
    prepareFile('project', el('save'), new Blob([json], { type: 'application/json' }), 'Draft-sequence.json')
    transfer.hidden = true
    textBox.value = ''
    note.textContent = ''
    const copy = vault.previous()
    recover.hidden = !copy
    if (copy) {
      const title =
        copy.project.shots
          .find((shot) => shot.text.trim())
          ?.text.trim()
          .replace(/\s+/g, ' ') || 'Untitled'
      const when = copy.savedAt
        ? new Date(copy.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : ''
      recover.querySelector('span').textContent = ['Restore backup', when, title].filter(Boolean).join(' · ')
      recover.onclick = () => {
        replace(copy.project)
        toast('Backup restored. Undo to return to your last draft.')
      }
    }
    const raw = vault.invalid()
    el('rescue').hidden = raw == null
    if (raw != null)
      attachFile('rescue', el('rescue'), new Blob([raw], { type: 'application/json' }), 'Draft-recovery.json')
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
  }
  function showText(value) {
    transfer.hidden = false
    textBox.value = value
    textBox.focus()
    textBox.select()
    textBox.scrollIntoView({ block: 'nearest' })
  }
  function importText(source) {
    let project
    try {
      project = parse(source.replace(/^\uFEFF/, ''))
    } catch {
      note.textContent =
        'Could not read this project. Open a Draft sequence JSON file or paste its full contents.'
      return
    }
    replace(project)
    toast('Project opened.')
  }
  el('projectOpen').onclick = el('saveStatus').onclick = open
  el('open').onclick = () => el('projectFile').click()
  el('projectFile').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    try {
      importText(await file.text())
    } catch {
      note.textContent = 'Unable to open the file. Try Paste JSON.'
    }
  }
  el('copyJSON').onclick = async () => {
    try {
      await navigator.clipboard.writeText(json)
      note.textContent = 'Copied. Use Paste JSON to open this project in another browser.'
    } catch {
      note.textContent = 'Copy the selected JSON to keep a backup.'
      showText(json)
    }
  }
  el('pasteJSON').onclick = () => {
    note.textContent = 'Paste your saved sequence below.'
    showText('')
  }
  el('importJSON').onclick = () => importText(textBox.value)
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && !el('exportDialog').open) {
      e.preventDefault()
      if (!dialog.open) open()
      el('save').click()
    }
  })
}
