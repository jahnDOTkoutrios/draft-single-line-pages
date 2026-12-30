// Import this viewer on demand. Each board loops until the viewer navigates.
// The last columns mark the first visible motion at 24 fps, counting
// from zero. Portrait uses the same cue unless its tile order differs.
const boards = [
  ['mono', 'draft-mono', 'Draft Mono', 51],
  ['proportional', 'draft-proportional', 'Draft Text', 34, 37],
  ['chesa-regular', 'chesa-regular', 'Chesa Regular', 12, 13],
  ['chesa-serif', 'chesa-serif', 'Chesa Serif', 15, 14],
  ['offgrid-single', 'offgrid', 'Offgrid Single', 22],
  [null, 'offgrid-regular', 'Offgrid Regular', 43, 44],
  [null, 'offgrid-wide', 'Offgrid Wide', 29],
  ['variable', 'offgrid-variable', 'Offgrid Variable', 8],
]

// Let small taps reach the click handler. Longer drags consume the click
// even when they are too short or too vertical to change the board.
export function swipeStep(dx, dy) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return null
  if (Math.abs(dx) < 44 || Math.abs(dx) <= Math.abs(dy) * 1.5) return 0
  return dx < 0 ? 1 : -1
}

// The portfolio already yields its terminal switch to the export overlay.
function notifyHost(open) {
  if (window.parent !== window && document.querySelector('meta[name="plotter-viewport"]'))
    window.parent.postMessage({ type: 'plotter-export', open }, '*')
}

// Extend the light and shade at the edges of the seated board. Capture once
// per clip, without reading back pixels or decoding a second video.
function extendSurface(screen, video) {
  const { videoWidth: w, videoHeight: h } = video
  const [ends, sides] = screen.querySelectorAll('canvas')
  const vertical = ends.getContext('2d')
  const horizontal = sides.getContext('2d')
  if (!vertical || !horizontal) return
  for (const i of [0, 1]) {
    vertical.drawImage(video, 0, i * (h - 4), w, 4, 0, i * 8, 24, 8)
    horizontal.drawImage(video, i * (w - 4), 0, 4, h, i * 8, 0, 8, 24)
  }
}

export function playSpecimen(id, onClose) {
  const dialog = document.createElement('dialog')
  dialog.id = 'specimen'
  dialog.setAttribute('aria-label', 'Font specimens')
  dialog.innerHTML = `
    <div class="cinema idle">
      <div class="screen">
        <canvas width="24" height="16" aria-hidden="true"></canvas>
        <canvas width="16" height="24" aria-hidden="true"></canvas>
      </div>
      <span class="notice" role="status"></span>
      <div class="transport">
        <button type="button" aria-label="Previous specimen"><svg viewBox="0 0 20 20"><path d="m12 5-5 5 5 5"/></svg></button>
        <button type="button" class="toggle" aria-label="Pause"><svg viewBox="0 0 20 20" fill="currentColor"><path d="M6 4h2v12H6zM12 4h2v12h-2z"/><path d="M5 4 16 10 5 16Z"/></svg></button>
        <button type="button" aria-label="Next specimen"><svg viewBox="0 0 20 20"><path d="m8 5 5 5-5 5"/></svg></button>
        <div class="caption"><span aria-live="polite"></span></div>
        <button type="button" aria-label="Close specimen"><svg viewBox="0 0 20 20"><path d="m5 5 10 10M5 15 15 5"/></svg></button>
      </div>
    </div>`
  const cinema = dialog.firstElementChild
  const screen = dialog.querySelector('.screen')
  const transport = dialog.querySelector('.transport')
  const label = transport.querySelector('span')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const message = dialog.querySelector('.notice')
  const [prev, toggle, next, close] = dialog.querySelectorAll('button')
  const events = new AbortController()
  const missingPortraits = new Set()
  let position = Math.max(0, boards.findIndex(([key]) => key === id))
  let current, displayed, aspect, timer, loading, resizeTimer, fullscreen = false, closing = false
  let phase, requestedPortrait
  function reveal() {
    if (closing) return
    clearTimeout(timer)
    cinema.classList.remove('idle')
    if (current && !current.paused && !message.textContent)
      timer = setTimeout(() => cinema.classList.add('idle'), 1800)
  }
  function state(playing) {
    toggle.setAttribute('aria-label', playing ? 'Pause' : 'Play')
    toggle.classList.toggle('paused', !playing)
    reveal()
  }
  function caption(name, direction) {
    const slot = label.parentElement
    slot.querySelector('i')?.remove()
    // Only the type travels. The dividers, touch targets and pill keep
    // their shape, including when navigation reverses partway through.
    if (label.textContent && label.textContent !== name && !reduced.matches) {
      const old = document.createElement('i')
      old.setAttribute('aria-hidden', 'true')
      old.textContent = label.textContent
      slot.append(old)
      const away = y => ({ transform: 'translateY(' + y + '%)', opacity: 0 })
      const rest = { transform: 'translateY(0)', opacity: 1 }
      old.animate([rest, away(-direction * 74)], { duration: 120, easing: 'ease-in' }).onfinish = () => old.remove()
      label.animate([away(direction * 80), rest], {
        duration: 225, delay: 65, fill: 'backwards', easing: getComputedStyle(transport).getPropertyValue('--wake').trim(),
      })
    }
    label.textContent = name
    slot.style.setProperty('--letters', Math.max(11, name.length) + 'ch')
  }
  function release(video) {
    if (!video) return
    video.onplay = video.onplaying = video.onerror = video.onpause = null
    video.onloadedmetadata = video.onloadeddata = video.onseeked = null
    video.pause()
    video.removeAttribute('src')
    video.load()
    video.remove()
  }
  function start(index) {
    if (closing) return
    const direction = index < position ? -1 : 1
    position = (index + boards.length) % boards.length
    if (!aspect) return
    const [, file, name] = boards[position]
    caption(name, direction)
    if (!displayed) cinema.classList.toggle('dark', file === 'draft-mono')
    phase = null
    load(false)
  }
  function portrait() {
    return aspect < 1 && !missingPortraits.has(position)
  }
  function fit() {
    if (displayed) screen.classList.toggle('sides', aspect >= displayed.videoWidth / displayed.videoHeight)
  }
  function reframe(paused) {
    if (current === displayed && current.duration)
      phase = (current.currentTime / current.duration) % 1
    load(paused)
  }
  function load(paused) {
    const [, file, name, first, firstTall = first] = boards[position]
    const tall = portrait()
    // Cue two frames before motion on selection only. The native loop
    // visits frame zero and plays the entire hold on subsequent passes.
    const cue = ((tall ? firstTall : first) - 2) / 24
    requestedPortrait = tall
    const path = tall ? 'portrait/' + file + '.mp4?v=2' : file + '.mp4?v=4'
    const src = new URL('./specimens/' + path, import.meta.url).href
    clearTimeout(loading)
    message.textContent = ''
    // Hold the outgoing frame until its replacement can play. Never
    // request other clips just because the menu or viewer is open.
    if (current !== displayed) release(current)
    displayed?.pause()
    // A quick turn back (or a missing portrait) can reuse the held frame.
    if (displayed?.src === src) {
      current = displayed
      if (phase == null) current.currentTime = cue
      if (paused) state(false)
      else resume()
      return
    }
    const video = document.createElement('video')
    current = video
    video.preload = 'auto'
    video.muted = video.playsInline = video.loop = true
    video.hidden = true
    video.setAttribute('aria-label', name)
    video.onloadedmetadata = () => {
      if (Number.isFinite(video.duration))
        video.currentTime = phase == null ? cue : phase * video.duration
    }
    function present() {
      if (closing || video !== current || video.seeking || video.readyState < 2) return
      clearTimeout(loading)
      if (displayed !== video) {
        extendSurface(screen, video)
        cinema.classList.toggle('dark', file === 'draft-mono')
        video.hidden = false
        release(displayed)
        displayed = video
        fit()
        screen.classList.add('visible')
      } else if (cinema.classList.contains('idle') && !message.textContent) return
      message.textContent = ''
      state(!video.paused)
    }
    video.onplaying = present
    // A paused rotation still needs to paint the matching decoded frame.
    // WebKit can also fire playing before it finishes the initial seek.
    video.onloadeddata = video.onseeked = () => { if (video !== displayed) present() }
    // A tap during loading should still apply if we need the fallback.
    video.onplay = () => { paused = false }
    video.onpause = () => {
      if (video !== current) return
      if (!video.error) paused = true
      state(false)
    }
    video.onerror = () => {
      if (closing || video !== current) return
      if (tall) {
        missingPortraits.add(position)
        reframe(paused)
        return
      }
      clearTimeout(loading)
      message.textContent = 'Could not load this specimen.'
      state(false)
    }
    loading = setTimeout(() => { message.textContent = 'Loading…' }, 450)
    screen.append(video)
    video.src = src
    if (paused) state(false)
    else resume()
  }
  // Observe the cinema's content box, which excludes the portfolio's
  // extra area behind iOS browser bars. Wait for its first measurement
  // before requesting a movie, and let transient rotation sizes settle.
  const sizing = new ResizeObserver(([{ contentRect: { width, height } }]) => {
    if (closing || !width || !height) return
    aspect = width / height
    if (!current) return start(position)
    fit()
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
      if (closing || portrait() === requestedPortrait) return
      reframe(current.paused)
    }, 100)
  })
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
    if (!current || closing) return
    if (current.error) start(position)
    else if (current.paused) resume()
    else current.pause()
  }
  async function dismiss() {
    if (closing) return
    closing = true
    clearTimeout(timer)
    clearTimeout(loading)
    cinema.classList.add('idle')
    screen.classList.remove('visible')
    // Keep the final frame until the surface and controls have folded away.
    // Reduced motion creates no transitions, so it can close immediately.
    const exit = [...transport.getAnimations(), ...screen.getAnimations()]
    await Promise.allSettled(exit.map(a => a.finished))
    dialog.close()
  }
  close.onclick = dismiss
  dialog.oncancel = event => {
    event.preventDefault()
    dismiss()
  }
  screen.onclick = () => cinema.classList.contains('idle') ? reveal() : toggle.click()
  // Keep taps and the transport independent of single-finger swipes.
  // A second contact anywhere in the viewer cancels the whole gesture.
  let swipe
  // Embedded views can dispatch touch events without exposing ontouch* properties.
  dialog.addEventListener('touchstart', e => {
    const finger = e.touches[0]
    swipe = e.touches.length === 1 && screen.contains(e.target) ? { x: finger.clientX, y: finger.clientY } : null
  }, { passive: true })
  dialog.addEventListener('touchcancel', () => { swipe = null }, { passive: true })
  dialog.addEventListener('touchend', e => {
    if (!swipe) return
    const finger = e.changedTouches[0]
    const step = swipeStep(finger.clientX - swipe.x, finger.clientY - swipe.y)
    swipe = null
    if (step === null) return
    if (e.cancelable) e.preventDefault()
    if (step) start(position + step)
  }, { passive: false })
  cinema.onpointermove = e => { if (e.pointerType === 'mouse') reveal() }
  dialog.onkeydown = e => {
    e.stopPropagation()
    if (e.key !== 'Escape') reveal()
    const action = { ArrowLeft: prev, ArrowRight: next, ' ': toggle, Escape: close }[e.key]
    if (!action) return
    e.preventDefault()
    if (!e.repeat) action.click()
  }
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement === cinema) fullscreen = true
    else if (fullscreen) dismiss()
  }, { signal: events.signal })
  dialog.onclose = () => {
    events.abort()
    sizing.disconnect()
    clearTimeout(resizeTimer)
    notifyHost(false)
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
  // Resolve the folded dimensions before play reveals the controls.
  transport.getBoundingClientRect()
  toggle.focus({ preventScroll: true })
  notifyHost(true)
  window.addEventListener('pagehide', () => notifyHost(false), { signal: events.signal })
  window.addEventListener('pageshow', () => notifyHost(true), { signal: events.signal })
  // The viewport-sized dialog also works inside a restricted embed or on
  // phones without the element fullscreen API.
  if (document.fullscreenEnabled && !document.fullscreenElement)
    cinema.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})
  sizing.observe(cinema)
}
