import { useEffect, useRef } from 'react'
import { setActive } from '../lib/active'
import { handleClick, linkifyBeforeCaret, textToFragment } from '../lib/links'
import { updateHighlights, removeHighlights } from '../lib/highlights'
import { insertImageFile, indent, outdent, link, strike, highlight } from '../lib/commands'

/** One block's rich-text editor. Uncontrolled: the HTML is set once, then read back on every change. */
export default function Editor({ id, html, onChange, autoFocus }) {
  const ref = useRef(null)
  const timer = useRef(null)

  useEffect(() => {
    const el = ref.current
    el.innerHTML = html
    updateHighlights(id, el)
    if (autoFocus) { el.focus(); setActive(el) }
    return () => removeHighlights(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const flush = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => onChange(ref.current.innerHTML), 250)
  }
  const onInput = () => { updateHighlights(id, ref.current); flush() }

  const onPaste = (e) => {
    const files = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/'))
    e.preventDefault()
    if (files.length) { files.forEach(insertImageFile); return }
    const text = e.clipboardData.getData('text/plain')
    if (!text) return
    const sel = document.getSelection()
    const r = sel.getRangeAt(0)
    r.deleteContents()
    const frag = textToFragment(text)
    const last = frag.lastChild
    r.insertNode(frag)
    if (last) { r.setStartAfter(last); r.collapse(true); sel.removeAllRanges(); sel.addRange(r) }
    onInput()
  }

  const onDrop = (e) => {
    const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/'))
    if (f) { e.preventDefault(); setActive(ref.current); insertImageFile(f) }
  }

  const onKeyDown = (e) => {
    const mod = e.metaKey || e.ctrlKey
    if (mod && e.key.toLowerCase() === 'k' && !e.shiftKey) { e.preventDefault(); link(); return }
    if (mod && e.shiftKey && e.key.toLowerCase() === 'x') { e.preventDefault(); strike(); return }
    if (mod && e.shiftKey && e.key.toLowerCase() === 'h') { e.preventDefault(); highlight('#FDFFA8'); return }
    if (e.key === 'Tab') {
      const sel = document.getSelection()
      const n = sel.anchorNode
      const el = n?.nodeType === 3 ? n.parentElement : n
      const cell = el?.closest('td,th')
      if (cell) {
        e.preventDefault()
        const cells = [...cell.closest('table').querySelectorAll('td,th')]
        const next = cells[cells.indexOf(cell) + (e.shiftKey ? -1 : 1)]
        if (next) { const r = document.createRange(); r.selectNodeContents(next); sel.removeAllRanges(); sel.addRange(r) }
      } else if (el?.closest('li')) {
        e.preventDefault()
        if (e.shiftKey) outdent()
        else indent()
      }
      return
    }
    if (e.key === ' ' || e.key === 'Enter') {
      if (e.key === 'Enter') { linkifyBeforeCaret(ref.current, false); onInput() }
      else queueMicrotask(() => { linkifyBeforeCaret(ref.current); onInput() })
    }
  }

  const onClick = (e) => {
    const li = e.target.closest?.('ul.todo > li')
    if (li && e.target === li && e.offsetX < 26) {
      li.classList.toggle('done')
      onInput()
      return
    }
    if (handleClick(e)) return
    const img = e.target.closest?.('img')
    if (img) img.classList.toggle('sel')
  }

  return (
    <div
      ref={ref}
      className="editor"
      contentEditable
      suppressContentEditableWarning
      spellCheck
      data-placeholder="Paste text or links here…"
      onInput={onInput}
      onPaste={onPaste}
      onDrop={onDrop}
      onKeyDown={onKeyDown}
      onClick={onClick}
      onFocus={() => { setActive(ref.current); document.execCommand('styleWithCSS', false, true) }}
      onBlur={() => { clearTimeout(timer.current); onChange(ref.current.innerHTML) }}
    />
  )
}

