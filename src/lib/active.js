// Tracks the editor that last had focus, so toolbar buttons and the side panel can act on it.
let el = null
let range = null

export function setActive(node) { el = node }
export function getActive() { return el }

document.addEventListener('selectionchange', () => {
  const s = document.getSelection()
  if (el && s.rangeCount && el.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange()
})

export function restoreSelection() {
  if (!el || !range) return false
  el.focus()
  const s = document.getSelection()
  s.removeAllRanges()
  s.addRange(range)
  return true
}

export function toast(msg) { window.dispatchEvent(new CustomEvent('lp-toast', { detail: msg })) }
