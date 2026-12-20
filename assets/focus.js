// Shortcuts like E and S open a dialog without navigating to a button.
// Show the focus cue when the user actually starts navigating controls.
const root = document.documentElement
const hideCue = () => root.classList.add('quiet-focus')
document.addEventListener('pointerdown', hideCue, true)
document.addEventListener('keydown', event => {
  if (['Tab', 'Home', 'End'].includes(event.key) || event.key.startsWith('Arrow')) {
    root.classList.remove('quiet-focus')
  } else if (['e', 's'].includes(event.key.toLowerCase()) && !event.target.closest?.('input, textarea, dialog')) {
    hideCue()
  }
}, true)
