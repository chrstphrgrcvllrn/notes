import { getActive, restoreSelection, toast } from './active'
import { STATUSES } from './highlights'

export const FONTS = ['Plus Jakarta Sans', 'Inter', 'System', 'Avenir Next', 'Helvetica Neue', 'Georgia', 'Palatino', 'Optima', 'Gill Sans', 'Verdana', 'Trebuchet MS', 'American Typewriter']
export const SIZES = [11, 12, 13, 14, 15, 16, 18, 20, 24, 28, 32, 40, 48]
export const HIGHLIGHTS = [['Yellow', '#FDFFA8'], ['Orange', '#FFDFC4'], ['Red', '#FFC9CC'], ['Blue', '#C6EBFF'], ['Green', '#D2FBA4'], ['Purple', '#F5CCFC']]
export const TEXT_COLORS = [['Default', null], ['Indigo', '#4B3DD6'], ['Blue', '#175CD3'], ['Green', '#067647'], ['Amber', '#B54708'], ['Red', '#B42318'], ['Purple', '#6941C6'], ['Gray', '#667085']]

const ed = () => getActive()
const exec = (cmd, val) => { ed()?.focus(); document.execCommand('styleWithCSS', false, true); return document.execCommand(cmd, false, val) }
const changed = () => ed()?.dispatchEvent(new Event('input', { bubbles: true }))
const run = (fn) => { if (!ed()) return; restoreSelection(); fn(); changed() }

const blockOf = () => {
  const n = document.getSelection().anchorNode
  const el = n?.nodeType === 3 ? n.parentElement : n
  return el?.closest('li,p,div,h1,h2,h3,blockquote,pre,td')
}
const closestTag = (sel) => {
  const n = document.getSelection().anchorNode
  const el = n?.nodeType === 3 ? n.parentElement : n
  const hit = el?.closest(sel)
  return hit && ed()?.contains(hit) ? hit : null
}

export const bold = () => run(() => exec('bold'))
export const italic = () => run(() => exec('italic'))
export const underline = () => run(() => exec('underline'))
export const strike = () => run(() => exec('strikeThrough'))
export const align = (a) => run(() => exec({ left: 'justifyLeft', center: 'justifyCenter', right: 'justifyRight', justify: 'justifyFull' }[a]))
export const fontFamily = (f) => run(() => exec('fontName', f === 'System' ? 'system-ui' : f))
export const textColor = (c) => run(() => (c ? exec('foreColor', c) : exec('removeFormat')))
export const highlight = (c) => run(() => exec('hiliteColor', c || 'transparent'))
export const indent = () => run(() => exec('indent'))
export const outdent = () => run(() => exec('outdent'))

export function fontSize(px) {
  run(() => {
    exec('fontSize', '7')
    ed().querySelectorAll('font[size="7"]').forEach((f) => {
      const s = document.createElement('span')
      s.style.fontSize = px + 'px'
      s.innerHTML = f.innerHTML
      f.replaceWith(s)
    })
  })
}

export const toggleBlock = (tag) => run(() => {
  const cur = (document.queryCommandValue('formatBlock') || '').toLowerCase()
  exec('formatBlock', cur === tag ? 'div' : tag)
})

export function list(kind) {
  run(() => {
    const ul = closestTag('ul,ol')
    const want = kind === 'number' ? 'OL' : 'UL'
    if (ul && ul.tagName === want && (kind === 'todo') === ul.classList.contains('todo')) { exec(kind === 'number' ? 'insertOrderedList' : 'insertUnorderedList'); return }
    if (!ul || ul.tagName !== want) exec(kind === 'number' ? 'insertOrderedList' : 'insertUnorderedList')
    const now = closestTag('ul,ol')
    if (now) now.classList.toggle('todo', kind === 'todo')
  })
}

export function link() {
  if (!ed()) return
  restoreSelection()
  const existing = closestTag('a')
  const url = window.prompt('Link address (leave empty to remove)', existing?.href || 'https://')
  if (url === null) return
  run(() => {
    if (!url.trim() || url === 'https://') exec('unlink')
    else exec('createLink', /^[a-z]+:/i.test(url) ? url : 'https://' + url)
  })
}

export function applyStatus(name) {
  run(() => {
    const b = blockOf()
    if (!b) return
    const re = new RegExp(`^\\[(${STATUSES.map((s) => s.name).join('|')})\\] `, 'i')
    const first = document.createTreeWalker(b, NodeFilter.SHOW_TEXT).nextNode()
    if (first) {
      const had = first.data.match(re)
      if (had) first.data = first.data.slice(had[0].length)
      first.data = `[${name}] ` + first.data
    } else b.prepend(`[${name}] `)
  })
}

const cell = (tag) => `<${tag}>&nbsp;</${tag}>`
export function insertTable(rows, cols) {
  const head = `<tr>${cell('th').repeat(cols)}</tr>`
  const body = Array.from({ length: rows - 1 }, () => `<tr>${cell('td').repeat(cols)}</tr>`).join('')
  run(() => exec('insertHTML', `<table class="lp-table"><tbody>${head}${body}</tbody></table><div><br></div>`))
}
export const inTable = () => !!closestTag('td,th')
export function tableOp(op) {
  run(() => {
    const c = closestTag('td,th')
    if (!c) return
    const row = c.parentElement
    const table = c.closest('table')
    const idx = [...row.children].indexOf(c)
    if (op === 'addRow') {
      const copy = row.cloneNode(true)
      ;[...copy.children].forEach((x) => { x.innerHTML = '&nbsp;' })
      row.after(copy)
    }
    if (op === 'addCol') table.querySelectorAll('tr').forEach((r) => r.children[idx].after(Object.assign(document.createElement(r.children[idx].tagName), { innerHTML: '&nbsp;' })))
    if (op === 'delRow') row.remove()
    if (op === 'delCol') table.querySelectorAll('tr').forEach((r) => r.children[idx]?.remove())
    if (op === 'delTable' || !table.rows.length || !table.rows[0].children.length) table.remove()
  })
}

export function insertImage() {
  if (!ed()) return
  restoreSelection()
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = () => input.files[0] && insertImageFile(input.files[0])
  input.click()
}
export function insertImageFile(file) {
  const reader = new FileReader()
  reader.onload = () => run(() => exec('insertImage', reader.result))
  reader.readAsDataURL(file)
}

export const TEMPLATE = [['link:', ['', '']], ['to do:', ['', '']], ['daily:', ['time in', 'time out', 'Bundy/ESS', 'Dash']]]
export function insertTemplate() {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const html = TEMPLATE.map(([t, items]) => `<div><b>${t}</b></div><ul>${items.map((i) => `<li>${esc(i) || '<br>'}</li>`).join('')}</ul>`).join('')
  run(() => exec('insertHTML', html))
}

export function copyToClipboard() {
  const e = ed()
  if (!e) return
  const sel = document.getSelection()
  const text = sel && !sel.isCollapsed && e.contains(sel.anchorNode) ? sel.toString() : e.innerText
  navigator.clipboard?.writeText(text)
  toast(sel && !sel.isCollapsed ? 'Copied selection' : 'Copied whole note')
}

export function insertText(text) {
  if (!ed()) return false
  restoreSelection()
  exec('insertText', text)
  changed()
  return true
}

/** Toolbar state, read from the current selection. */
export function formatState() {
  const e = ed()
  const s = document.getSelection()
  const inside = e && s.anchorNode && e.contains(s.anchorNode)
  const q = (c) => { try { return inside && document.queryCommandState(c) } catch { return false } }
  const blockTag = inside ? (document.queryCommandValue('formatBlock') || '').toLowerCase() : ''
  const el = inside ? (s.anchorNode.nodeType === 3 ? s.anchorNode.parentElement : s.anchorNode) : null
  const size = el ? Math.round(parseFloat(getComputedStyle(el).fontSize)) : 15
  const bg = el ? getComputedStyle(el).backgroundColor : ''
  return {
    bold: q('bold'), italic: q('italic'), underline: q('underline'), strike: q('strikeThrough'),
    left: q('justifyLeft'), center: q('justifyCenter'), right: q('justifyRight'), justify: q('justifyFull'),
    heading: /^h[1-3]$/.test(blockTag), quote: blockTag === 'blockquote', code: blockTag === 'pre',
    link: !!el?.closest('a'), table: !!el?.closest('td,th'), size,
    highlight: !!bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent',
    family: el ? getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim().replace('ui-rounded', 'Plus Jakarta Sans') : '',
  }
}
