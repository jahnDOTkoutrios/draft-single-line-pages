import { toolLabel } from './silicone.js?v=2'
import { toolArt as penIcons } from './tool-art.js?v=4'

// Keep the real form controls for labels, validation, live playback and saved files.
// Only their pickers are replaced. Pointer input lands on the surrounding pill.
const styles = `
.select.hasPicker, #inspector .select.hasPicker {
  border-radius: 100px;
  cursor: pointer;
  touch-action: manipulation;
  background: white;
  box-shadow: inset 0 0 0 1px #00000016, 0 2px 6px #00000004;
  transition: box-shadow .15s, color .15s;
}
.tools .quality.hasPicker { box-shadow: var(--shadow) }
.hasPicker > select { pointer-events: none; text-overflow: ellipsis }
.hasPicker > select option { color: var(--ink); background: white }
.hasPicker:has(select:disabled) { opacity:.45; cursor: default }
.hasPicker:has(select:focus-visible) { outline:2px solid var(--action); outline-offset:2px }
.hasPicker:after {
  border-color:currentColor; transform:translateY(-2px) rotate(45deg);
  transition:transform .23s var(--bounce);
}
.hasPicker.open:after { transform:translateY(2px) rotate(225deg) }
.hasPicker.open, #inspector .hasPicker.open { color:#007ba9; box-shadow:var(--shadow) }
.hasPicker #penArt { left:15px; width:24px }
.hasPicker #penArt svg, .draftPicker.pens svg { height:30px; width:24px; flex-shrink:0; transform:rotate(30deg) }
:is(.hasPicker #penArt, .draftPicker.pens, #inkStops, .clip) svg:has(.doubleNib) { transform:rotate(-30deg) }
.hasPicker #tool { padding-left:47px; height:max(41px, var(--ui)) }
.hasPicker #camera { padding-left:39px }
.hasPicker > select:first-child { padding-left:15px }
.hasPicker > svg { left:13px }
.draftPicker {
  position:fixed; z-index:200; inset:auto; margin:0; border:0; padding:7px;
  width:max-content; max-width:calc(100vw - 20px);
  overflow:auto; overscroll-behavior:contain; scrollbar-width:none;
  border-radius:26px; background:white; color:var(--ink);
  box-shadow:0 10px 40px #0001, 0 2px 8px #0001;
  font:16px/1.35 Draft, monospace;
  transform-origin:top;
}
.draftPicker.above { transform-origin:bottom }
.draftPicker::-webkit-scrollbar { display:none }
.draftPicker .pickerRow {
  display:flex; align-items:center; gap:8px; padding:0 13px;
  min-height:44px; border-radius:100px; cursor:pointer;
  user-select:none; white-space:nowrap; touch-action:manipulation;
  transition:color .12s, background .12s;
}
.draftPicker .pickerRow::after {
  content:''; flex:0 0 20px; height:20px; margin-left:auto;
}
.draftPicker .pickerRow:is([aria-selected=true], [aria-checked=true])::after {
  background:var(--check-mark) center / 100% no-repeat;
}
.draftPicker .pickerRow:focus-visible { outline:1.5px solid var(--sky);outline-offset:-2px }
.draftPicker .pickerRow:is([aria-selected=true], [aria-checked=true]) { background:var(--ink); color:white }
.draftPicker.pens { color:white; background:#141414 }
.draftPicker.pens .pickerRow[aria-selected=true] { background:none; color:var(--sky) }
@media (hover:hover) {
  .draftPicker .pickerRow:is([aria-selected=false], [aria-checked=false]):hover { background:#0001 }
  .draftPicker.pens [role=option]:hover { color:#65ceff; background:none }
  .hasPicker:not(:has(:disabled)):hover { color:#007ba9 }
}
@media (prefers-reduced-motion:no-preference) {
  .draftPicker.placed { animation:pickerIn .18s var(--bounce) }
  @keyframes pickerIn { from { opacity:.4; transform:scale(.94) } }
}
@media (max-width:1050px) {
  .hasPicker #penArt { left:11px }
  .hasPicker #tool { padding-left:42px }
  .hasPicker #bed { font-size:15px; padding-left:12px }
}
`

let current

export function installMenus() {
  const style = document.createElement('style')
  style.textContent = styles
  document.head.append(style)
  for (const select of document.querySelectorAll('.select > select')) {
    const pill = select.parentElement
    pill.classList.add('hasPicker')
    select.setAttribute('aria-expanded', 'false')
    pill.addEventListener('click', (event) => {
      event.preventDefault()
      openMenu(select)
    })
    select.addEventListener('keydown', (event) => {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp', 'F4'].includes(event.key)) {
        event.preventDefault()
        openMenu(select)
      }
    })
  }
}

export function openMenu(select, anchor = select.parentElement) {
  const pen = select.id === 'tool'
  const picker = document.createElement('div')
  picker.id = 'draftPicker'
  picker.className = 'draftPicker' + (pen ? ' pens' : '')
  picker.setAttribute('role', 'listbox')
  picker.setAttribute(
    'aria-label',
    select.getAttribute('aria-label') || select.labels[0]?.textContent || select.id,
  )
  const firstOption = select.options[0]
  const rows = [...select.options].map((option) => {
    const row = document.createElement('div')
    row.className = 'pickerRow'
    row.setAttribute('role', 'option')
    row.tabIndex = -1
    if (pen)
      row.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 32">' + penIcons[option.value] + '</svg>'
    row.append(pen ? toolLabel(option.label) : option.label)
    row.onclick = (event) => {
      menu.close(event.detail === 0)
      if (option.parentElement !== select || option.selected || option.disabled) return
      option.selected = true
      select.dispatchEvent(new Event('input', { bubbles: true }))
      select.dispatchEvent(new Event('change', { bubbles: true }))
    }
    picker.append(row)
    return row
  })

  // Follow the pen while the sequence runs, without moving the user's focus.
  let lastIndex, lastColor
  function sync() {
    if (firstOption !== select.options[0] || select.disabled || document.body.classList.contains('clean'))
      return menu.close()
    if (lastIndex !== select.selectedIndex) {
      lastIndex = select.selectedIndex
      rows.forEach((row, i) => row.setAttribute('aria-selected', String(i === lastIndex)))
    }
    if (pen) {
      const color = document.getElementById('penArt').style.getPropertyValue('--paint')
      if (color !== lastColor) picker.style.setProperty('--paint', (lastColor = color))
    }
  }
  const menu = showPicker(anchor, picker, rows, { select, pen, initial: rows[select.selectedIndex] })
  if (!menu) return
  const timer = setInterval(sync, 100)
  menu.signal.addEventListener('abort', () => clearInterval(timer))
  sync()
}

// Native select replacements and the two-group machine picker share one popover.
export function showPicker(anchor, picker, rows, { select, pen, initial, centered }) {
  const toggle = current?.anchor === anchor
  current?.close()
  if (toggle || select?.disabled) return
  const pill = select?.parentElement || anchor
  const control = select || anchor
  const dialog = control.closest('dialog')
  const events = new AbortController()
  const { signal } = events
  function close(restore = false) {
    events.abort()
    picker.remove()
    pill.classList.remove('open')
    control.setAttribute('aria-expanded', 'false')
    control.removeAttribute('aria-controls')
    current = null
    if (restore) (anchor === pill ? control : anchor).focus({ preventScroll: true })
  }
  current = { anchor, close }
  pill.classList.add('open')
  control.setAttribute('aria-expanded', 'true')
  control.setAttribute('aria-controls', picker.id)
  // A manual popover avoids clipping inside the export dialog and mobile inspector.
  if (picker.showPopover) picker.popover = 'manual'
  ;(dialog || document.body).append(picker)
  picker.showPopover?.()

  function position() {
    const rect = anchor.getBoundingClientRect()
    const viewport = window.visualViewport
    const left = (viewport?.offsetLeft || 0) + 10
    const top = (viewport?.offsetTop || 0) + 10
    const right = left + (viewport?.width || innerWidth) - 20
    const bottom = top + (viewport?.height || innerHeight) - 20
    const above = rect.top - top - 8
    const below = bottom - rect.bottom - 8
    picker.style.minWidth = Math.min(right - left, Math.max(rect.width, pen ? 187 : 130)) + 'px'
    const up = above >= picker.scrollHeight ? centered || pen || below < picker.scrollHeight : below < above
    picker.classList.toggle('above', up)
    picker.style.maxHeight = Math.max(50, up ? above : below) + 'px'
    const x = rect.left + (centered ? (rect.width - picker.offsetWidth) / 2 : 0)
    picker.style.left = Math.max(left, Math.min(x, right - picker.offsetWidth)) + 'px'
    picker.style.top = (up ? rect.top - 8 - picker.offsetHeight : rect.bottom + 8) + 'px'
  }
  position()
  picker.classList.add('placed')
  function focus(row) {
    row.focus({ preventScroll: true })
    row.scrollIntoView({ block: 'nearest' })
  }
  focus(initial || rows[0])

  let typed = '',
    lastKey = 0
  picker.onkeydown = (event) => {
    event.stopPropagation()
    if (event.key === 'Tab') return close(true)
    if (event.metaKey || event.ctrlKey) return
    event.preventDefault()
    const index = rows.indexOf(document.activeElement)
    if (event.key === 'Escape') close(true)
    else if (['Enter', ' '].includes(event.key)) rows[index]?.click()
    else if (event.key === 'Home') focus(rows[0])
    else if (event.key === 'End') focus(rows.at(-1))
    else if (event.key === 'ArrowDown') focus(rows[(index + 1) % rows.length])
    else if (event.key === 'ArrowUp') focus(rows[(index + rows.length - 1) % rows.length])
    else if (event.key.length === 1) {
      typed = (event.timeStamp - lastKey < 600 ? typed : '') + event.key.toLowerCase()
      lastKey = event.timeStamp
      const match = rows.find((row) => row.textContent.toLowerCase().startsWith(typed))
      if (match) focus(match)
    }
  }

  const outside = (event) => {
    if (!picker.contains(event.target) && !anchor.contains(event.target)) close()
  }
  document.addEventListener('pointerdown', outside, { signal, capture: true })
  document.addEventListener('focusin', outside, { signal })
  document.addEventListener(
    'scroll',
    (event) => {
      if (event.target.contains(anchor)) position()
    },
    { signal, capture: true, passive: true },
  )
  window.addEventListener('resize', position, { signal })
  window.visualViewport?.addEventListener('resize', position, { signal })
  dialog?.addEventListener('close', () => close(), { signal })
  return { close, signal }
}
