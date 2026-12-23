export function editorLift(entry, bottom, top, iphone, installed) {
  // iOS can draw its input toolbar and Safari's compact address pill
  // inside the reported visual viewport. Keep a gap above both, bounded
  // by the visible top when the phone is sideways or the page has panned.
  const toolbar = iphone ? 58 : 0
  const address = iphone && !installed ? 40 : 0
  const target = bottom - toolbar - address - 10 - entry.offsetHeight
  return Math.max(top, target) - entry.offsetTop
}

// The homepage extends its iframe under Safari's bars. Measure the main
// panel, which always occupies the visible area inside the safe insets.
export function mobileDock(resizeView, colours, showViewer) {
  const main = document.querySelector('main')
  const get = id => document.getElementById(id)
  const words = get('words'), entry = get('entry'), draw = get('draw')
  const inkHex = get('inkHex'), inkEditor = get('inkEditor')
  const viewport = window.visualViewport
  const embedded = window.parent !== window
  const iphone = /iPhone|iPod/.test(navigator.userAgent)
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches ||
    !!document.querySelector('meta[name="plotter-bleed"][content="installed"]')
  const touch = matchMedia('(any-pointer: coarse)')
  const legacy = embedded && document.querySelector('meta[name="plotter-downloads"]') &&
    !document.querySelector('meta[name="plotter-viewport"]')
  main.classList.toggle('legacy-host', !!legacy)
  let compact, wide, frame, parentInset = 0, clippedTop = 0, focusHeight = 0
  let opening, lastKeyboard = 0, inkLift = 0

  function endOpening() {
    clearTimeout(opening)
    opening = null
  }

  function align() {
    frame = null
    const active = document.activeElement === words
    const rect = main.getBoundingClientRect()
    let covered = embedded ? parentInset : Math.max(0, rect.bottom -
      ((viewport?.offsetTop ?? 0) + (viewport?.height ?? innerHeight)))
    const top = main.scrollTop + (embedded ? clippedTop : Math.max(0, (viewport?.offsetTop ?? 0) - rect.top))
    const bottom = main.clientHeight - covered + main.scrollTop
    // Keep the hex value and its confirmation button together above the
    // keyboard. The mixer is anchored to the dock, independent of #entry.
    if (document.activeElement === inkHex && covered > 36) {
      const row = get('inkValues')
      const offsetTop = row.getBoundingClientRect().top - rect.top + main.scrollTop - inkLift
      inkLift = Math.min(0, editorLift({ offsetTop, offsetHeight: row.offsetHeight }, bottom, top, iphone, installed))
      inkEditor.style.setProperty('--ink-lift', inkLift + 'px')
    } else if (inkLift) {
      inkLift = 0
      inkEditor.style.removeProperty('--ink-lift')
    }
    const editing = active && (compact || (embedded && touch.matches))
    main.classList.toggle('editing', editing)
    if (!compact) {
      const pan = (viewport?.offsetTop ?? 0) - rect.top + main.scrollTop
      const inset = editing ? Math.max(clippedTop, main.clientHeight * .29) : 0
      main.style.setProperty('--editor-offset', Math.max(0, pan, inset) + 'px')
      return
    }

    // Measure against the untransformed row so intermediate animation
    // frames cannot feed their own offset back into the next calculation.
    const resized = focusHeight - main.clientHeight > 80
    if (active && (covered > 36 || resized)) {
      endOpening()
      if (!resized) lastKeyboard = covered
    } else if (active && touch.matches && (opening || legacy)) {
      // Safari may send the first viewport resize only once the keyboard
      // has landed. Start moving on focus, then follow its measured edge.
      const estimate = lastKeyboard || focusHeight * (wide ? .6 : legacy ? .47 : .39)
      covered = Math.max(0, estimate - clippedTop)
    }
    const keyboard = active && (covered > 36 || resized)
    const shift = keyboard ? editorLift(entry, main.clientHeight - covered + main.scrollTop, top, iphone, installed) : 0
    main.classList.toggle('keyboard', keyboard)
    main.style.setProperty('--lift', Math.round(shift) + 'px')
    if (wide && keyboard) {
      // In landscape the shortcuts flank the machine. Use the full height
      // above the editor, without changing the user's zoom or camera.
      const available = entry.offsetTop + shift
      const fit = (available - 12) / Math.max(1, 2 * entry.offsetTop - main.clientHeight)
      main.style.setProperty('--fit', Math.max(.25, Math.min(1, fit)))
    }
  }
  function schedule() {
    frame ??= requestAnimationFrame(align)
  }
  function layout() {
    const w = main.clientWidth, h = main.clientHeight
    const phone = w <= 760 || (w > h && h <= 520)
    const landscape = phone && w >= 560 && h <= 520 && w > h
    if (compact !== phone || wide !== landscape) {
      lastKeyboard = 0
      compact = phone
      wide = landscape
      main.classList.toggle('compact', compact)
      main.classList.toggle('wide', wide)
      main.classList.remove('keyboard')
      main.style.removeProperty('--editor-offset')
      main.style.removeProperty('--lift')
      // Only the print button changes rows. The machine, tool and colour
      // controls stay in the same visual and keyboard order at every size.
      const row = compact ? entry : get('actions')
      if (draw.parentElement !== row) row.append(draw)
      get('colourOpen').hidden = !compact
      colours.open(false)
      resizeView()
    }
    schedule()
  }
  if (embedded) {
    // The homepage slides the entire iframe, including fixed controls.
    // Wait for its actual transition end before revealing the shortcut.
    const synced = document.querySelector('meta[name="plotter-switch"]')
    if (synced) {
      main.classList.add('switching-view')
      showViewer?.(false)
    } else if (document.querySelector('meta[name="plotter-viewport"]')) main.classList.add('legacy-switch')
    window.addEventListener('message', ({ source, data }) => {
      if (source !== window.parent || data?.type !== 'plotter-viewport' || !Number.isFinite(data.inset)) return
      if (synced && typeof data.settled === 'boolean') {
        main.classList.toggle('switching-view', !data.settled)
        showViewer?.(data.settled)
      }
      parentInset = Math.max(0, Math.min(main.clientHeight, data.inset))
      schedule()
    })
    new IntersectionObserver(([record]) => {
      if (!record.isIntersecting) return
      clippedTop = record.intersectionRect.top - record.boundingClientRect.top
      schedule()
    }, { threshold: Array.from({ length: 51 }, (_, i) => i / 50) }).observe(main)
  }
  for (const target of [window, viewport, main]) target?.addEventListener('scroll', schedule)
  viewport?.addEventListener('resize', schedule)
  new ResizeObserver(layout).observe(main)
  words.addEventListener('focus', () => {
    focusHeight = main.clientHeight
    if (compact && touch.matches && !legacy) {
      // Restore the dock if a physical keyboard leaves the viewport intact.
      endOpening()
      opening = setTimeout(() => {
        opening = null
        schedule()
      }, 550)
    }
    schedule()
  })
  inkHex.addEventListener('focus', schedule)
  inkHex.addEventListener('blur', schedule)
  words.addEventListener('blur', () => {
    endOpening()
    schedule()
  })
  main.addEventListener('pointerdown', e => {
    if (e.target === main && compact) words.blur()
  })
  // Keep focus until the click lands. Cancelling pointerdown would also
  // suppress WebKit's synthetic click after a touch.
  for (const button of [draw, get('type'), get('empty')]) {
    button.addEventListener('mousedown', e => {
      if (document.activeElement === words) e.preventDefault()
    })
  }
  layout()
}
