export function editorLift(entry, bottom, top, iphone, installed) {
  // Only reserve browser chrome when using a full-screen estimate.
  // A measured keyboard edge already excludes it.
  const toolbar = iphone ? 58 : 0
  const address = iphone && !installed ? 40 : 0
  const target = bottom - toolbar - address - 10 - entry.offsetHeight
  return Math.max(top, target) - entry.offsetTop
}

// Safari reports both a shrinking viewport and a temporary page pan.
// Commit the final edge once, after the keyboard has stopped moving.
export function keyboardEdge(onChange) {
  let timer, candidate, edge, openingUntil
  function reset() {
    clearTimeout(timer)
    edge = candidate = undefined
    openingUntil = 0
  }
  function measure(inset) {
    if (inset === candidate) return
    candidate = inset
    clearTimeout(timer)
    if (edge === inset) return
    const delay = Math.max(100, openingUntil - performance.now() + (inset ? 0 : 200))
    timer = setTimeout(() => {
      edge = inset
      onChange(edge)
    }, delay)
  }
  function open(estimate) {
    reset()
    edge = estimate
    openingUntil = performance.now() + 350
  }
  return { open, measure, reset, get value() { return edge } }
}

// The homepage extends its iframe under Safari's bars. Measure the main
// panel, which always occupies the visible area inside the safe insets.
export function mobileDock(resizeView, colours, showViewer) {
  const main = document.querySelector('main')
  const get = id => document.getElementById(id)
  const words = get('words'), entry = get('entry'), draw = get('draw')
  const stage = get('stage'), tools = get('lineTools'), shortcut = get('openExport')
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
  let lastKeyboard = 0, inkLift = 0
  const edge = keyboardEdge(value => {
    if (value) lastKeyboard = value
    schedule()
  })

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
    if (active && touch.matches && !resized) {
      if (legacy) covered = Math.max(0, focusHeight * (wide ? .6 : .47) - clippedTop)
      else {
        edge.measure(covered > 36 ? covered : 0)
        covered = edge.value ?? 0
      }
    }
    const keyboard = active && (covered > 36 || resized)
    const shift = keyboard ? editorLift(entry, main.clientHeight - covered + main.scrollTop,
      legacy ? top : 0, legacy && iphone, installed) : 0
    main.classList.toggle('keyboard', keyboard)
    main.style.setProperty('--lift', Math.round(shift) + 'px')
    if (!keyboard) return
    if (wide) {
      // In landscape the shortcuts flank the machine. Use the full height
      // above the editor, without changing the user's zoom or camera.
      const available = entry.offsetTop + shift
      const fit = (available - 12) / Math.max(1, 2 * entry.offsetTop - main.clientHeight)
      main.style.setProperty('--fit', Math.max(.25, Math.min(1, fit)))
    } else {
      // The camera is framed between the shortcuts and the resting field.
      // Move just the drawing surface and guide, leaving the toolbar pinned.
      const start = shortcut.offsetTop + shortcut.offsetHeight
      const center = (start + entry.offsetTop) / 2
      const strip = parseFloat(getComputedStyle(tools).getPropertyValue('--strip-height')) || tools.offsetHeight
      const from = tools.inert ? start : stage.offsetTop + tools.offsetTop + strip
      const to = entry.offsetTop + shift
      const room = Math.max(0, to - from)
      const fit = (room - 20) / Math.max(1, Math.min(main.clientWidth * .68, entry.offsetTop - start))
      main.style.setProperty('--bed-center', center - stage.offsetTop + 'px')
      // The physical bed extends a little farther towards the foreground.
      const lift = (from + to) / 2 - center - Math.min(10, room * .06)
      main.style.setProperty('--bed-lift', Math.round(lift) + 'px')
      main.style.setProperty('--fit', Math.max(.18, Math.min(1, fit)))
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
      edge.reset()
      if (document.activeElement === words) focusHeight = h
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
  // Aa can dismiss placement without dismissing the keyboard.
  new MutationObserver(schedule).observe(tools, { attributeFilter: ['inert'] })
  words.addEventListener('mousedown', e => {
    if (iphone && compact && e.button === 0 && document.activeElement !== words)
      words.focus({ preventScroll: true })
  })
  words.addEventListener('focus', () => {
    focusHeight = main.clientHeight
    if (compact && touch.matches && !legacy) {
      if (iphone) {
        // WebKit can scroll the entire host to reveal a bottom-aligned
        // input even with preventScroll. Skip its focus reveal calculation.
        words.style.opacity = '0'
        requestAnimationFrame(() => words.style.removeProperty('opacity'))
      }
      edge.open(lastKeyboard || focusHeight * (wide ? .6 : installed ? .44 : .43))
    }
    schedule()
  })
  inkHex.addEventListener('focus', schedule)
  inkHex.addEventListener('blur', schedule)
  words.addEventListener('blur', () => {
    edge.reset()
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
