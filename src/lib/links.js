import { toast } from './active'

const URL_RE = /^(https?:\/\/|www\.)[^\s<>"]+$/i
export const isUrl = (s) => URL_RE.test(s)
export const normalize = (s) => (/^https?:\/\//i.test(s) ? s : 'https://' + s)

export function label(url) {
  try {
    const u = new URL(url)
    const rest = (u.pathname === '/' ? '' : u.pathname) + u.search
    const text = u.host.replace(/^www\./, '') + rest
    return text.length > 48 ? text.slice(0, 47) + '…' : text
  } catch { return url }
}

/** A link button:  ( 🔗 example.com/page | ⧉ ) */
export function linkButton(url) {
  const span = document.createElement('span')
  span.className = 'lp-linkbtn'
  span.contentEditable = 'false'
  span.dataset.url = url
  const a = document.createElement('a')
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.innerHTML = '<i class="icon" style="--i:url(/icons/link.svg)"></i>'
  a.append(label(url))
  const copy = document.createElement('button')
  copy.className = 'lp-copy'
  copy.type = 'button'
  copy.title = 'Copy link'
  copy.innerHTML = '<i class="icon" style="--i:url(/icons/document-duplicate.svg)"></i>'
  span.append(a, copy)
  return span
}

/** Replace a bare URL right before the caret (after a space / Enter) with a link button. */
export function linkifyBeforeCaret(root, needSpace = true) {
  const sel = document.getSelection()
  if (!sel.rangeCount || !sel.isCollapsed) return
  const node = sel.anchorNode
  if (node?.nodeType !== Node.TEXT_NODE || !root.contains(node) || node.parentElement.closest('a,.lp-linkbtn,pre')) return
  const before = node.data.slice(0, sel.anchorOffset)
  const m = before.match(needSpace ? /(\S+)(\s)$/ : /(\S+)()$/)
  if (!m || !isUrl(m[1])) return
  const start = sel.anchorOffset - m[0].length
  const r = document.createRange()
  r.setStart(node, start)
  r.setEnd(node, start + m[1].length)
  r.deleteContents()
  r.insertNode(linkButton(normalize(m[1])))
}

/** Turn every bare URL in pasted plain text into link buttons; returns a fragment. */
export function textToFragment(text) {
  const frag = document.createDocumentFragment()
  text.split('\n').forEach((line, i) => {
    if (i) frag.append(document.createElement('br'))
    line.split(/(\s+)/).forEach((part) => {
      frag.append(isUrl(part) ? linkButton(normalize(part)) : document.createTextNode(part))
    })
  })
  return frag
}

export function handleClick(e) {
  const copy = e.target.closest('.lp-copy')
  if (copy) {
    e.preventDefault()
    navigator.clipboard?.writeText(copy.parentElement.dataset.url)
    toast('Link copied')
    return true
  }
  const a = e.target.closest('a')
  if (a && !a.closest('.lp-linkbtn')) {
    e.preventDefault()
    window.open(a.href, '_blank', 'noopener')
    return true
  }
  return false
}
