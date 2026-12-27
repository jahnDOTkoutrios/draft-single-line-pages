// Import this viewer on demand. Start with the selected face, then follow
// the public gallery order. A local SVG is never sent to a server.
const boards = [
  ['mono', 'draft-mono', 'Draft Mono'],
  ['proportional', 'draft-proportional', 'Draft Text'],
  ['chesa-regular', 'chesa-regular', 'Chesa Regular'],
  ['chesa-serif', 'chesa-serif', 'Chesa Serif'],
  [null, 'offgrid', 'Offgrid'],
  [null, 'offgrid-thin-thin-regular', 'Offgrid Thin Thin Regular'],
  [null, 'offgrid-thin-thin-wide', 'Offgrid Thin Thin Wide'],
  ['variable', 'offgrid-thin-thin-variable', 'Offgrid Variable'],
]

export function playSpecimen(id, onClose) {
  const dialog = document.createElement('dialog')
  dialog.id = 'specimen'
  dialog.setAttribute('aria-label', 'Font specimens')
  dialog.innerHTML = `
    <div class="cinema">
      <div class="screen"></div>
      <span class="notice" role="status"></span>
      <div class="transport">
        <button type="button" aria-label="Previous specimen"><svg viewBox="0 0 20 20"><path d="m12 5-5 5 5 5"/></svg></button>
        <button type="button" aria-label="Pause" autofocus><svg viewBox="0 0 20 20" fill="currentColor"><path/></svg></button>
        <button type="button" aria-label="Next specimen"><svg viewBox="0 0 20 20"><path d="m8 5 5 5-5 5"/></svg></button>
        <span aria-live="polite"></span>
        <button type="button" aria-label="Close specimen"><svg viewBox="0 0 20 20"><path d="m5 5 10 10M5 15 15 5"/></svg></button>
      </div>
    </div>`
  const cinema = dialog.firstElementChild
  const screen = dialog.querySelector('.screen')
  const label = dialog.querySelector('.transport span')
  const message = dialog.querySelector('.notice')
  const [prev, toggle, next, close] = dialog.querySelectorAll('button')
  const events = new AbortController()
  let current, displayed, position, timer, loading, fullscreen = false
  function reveal() {
    clearTimeout(timer)
    cinema.classList.remove('idle')
    if (current && !current.paused && !message.textContent)
      timer = setTimeout(() => cinema.classList.add('idle'), 1800)
  }
  function state(playing) {
    toggle.setAttribute('aria-label', playing ? 'Pause' : 'Play')
    toggle.querySelector('path').setAttribute('d', playing ? 'M6 4h2v12H6zM12 4h2v12h-2z' : 'M5 4 16 10 5 16Z')
    reveal()
  }
  function release(video) {
    if (!video) return
    video.onplaying = video.onended = video.onerror = video.onpause = null
    video.pause()
    video.removeAttribute('src')
    video.load()
    video.remove()
  }
  function start(index) {
    position = (index + boards.length) % boards.length
    const [, file, name] = boards[position]
    label.textContent = name
    clearTimeout(loading)
    message.textContent = ''
    // Hold the outgoing frame until its replacement can play. Never
    // request other clips just because the menu or viewer is open.
    if (current !== displayed) release(current)
    displayed?.pause()
    const video = document.createElement('video')
    current = video
    video.muted = video.playsInline = true
    video.setAttribute('aria-label', name)
    video.onplaying = () => {
      clearTimeout(loading)
      if (displayed !== video) release(displayed)
      displayed = video
      message.textContent = ''
      state(true)
    }
    video.onpause = () => { if (video === current) state(false) }
    video.onended = () => start(position + 1)
    video.onerror = () => {
      clearTimeout(loading)
      message.textContent = 'Could not load this specimen.'
      state(false)
    }
    loading = setTimeout(() => { message.textContent = 'Loading…' }, 450)
    screen.prepend(video)
    video.src = new URL('./specimens/' + file + '.mp4', import.meta.url)
    resume()
  }
  function resume() {
    const video = current
    state(true)
    video.play().catch(() => {
      if (current !== video) return
      clearTimeout(loading)
      if (!video.error) message.textContent = ''
      state(false)
    })
  }
  prev.onclick = () => start(position - 1)
  next.onclick = () => start(position + 1)
  toggle.onclick = () => {
    if (current.error) start(position)
    else if (current.paused) resume()
    else current.pause()
  }
  close.onclick = () => dialog.close()
  screen.onclick = () => cinema.classList.contains('idle') ? reveal() : toggle.click()
  cinema.onpointermove = e => { if (e.pointerType === 'mouse') reveal() }
  dialog.onkeydown = e => {
    e.stopPropagation()
    reveal()
    const action = { ArrowLeft: prev, ArrowRight: next, ' ': toggle, Escape: close }[e.key]
    if (!action) return
    e.preventDefault()
    if (!e.repeat) action.click()
  }
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement === cinema) fullscreen = true
    else if (fullscreen) dialog.close()
  }, { signal: events.signal })
  dialog.onclose = () => {
    events.abort()
    clearTimeout(timer)
    clearTimeout(loading)
    if (document.fullscreenElement === cinema) document.exitFullscreen().catch(() => {})
    if (displayed !== current) release(displayed)
    release(current)
    current = null
    dialog.remove()
    document.getElementById('playSpecimen').focus({ preventScroll: true })
    onClose()
  }
  document.body.append(dialog)
  dialog.showModal()
  // The viewport-sized dialog also works inside a restricted embed or on
  // phones without the element fullscreen API.
  if (document.fullscreenEnabled && !document.fullscreenElement)
    cinema.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})
  start(Math.max(0, boards.findIndex(([key]) => key === id)))
}
