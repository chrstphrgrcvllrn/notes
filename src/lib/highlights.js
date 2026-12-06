// Display-only coloring (status words, #hashtags, @mentions, [Status] markers) using the CSS Custom Highlight API.
// Nothing is written into the note, so it follows the words as you edit — like the macOS app.
const supported = typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined'

export const STATUSES = [
  { name: 'To do', cls: 'gray' },
  { name: 'In progress', cls: 'indigo' },
  { name: 'Completed', cls: 'success', grey: true },
  { name: 'Done', cls: 'skyblue', grey: true },
  { name: 'Submitted', cls: 'blue' },
  { name: 'On Hold', cls: 'warning' },
  { name: 'To be continued tomorrow', cls: 'purple' },
  { name: 'Cancelled', cls: 'error', grey: true, strike: true },
]

const EXACT = [['TO DO', 'gray'], ['IN PROGRESS', 'blue'], ['FOR PEER REVIEW', 'purple'], ['FOR TECH REVIEW', 'warning']]
const ANY = [['PEER REVIEW', 'purple'], ['TECH REVIEW', 'warning'], ['FOR QA', 'skyblue'], ['ON HOLD', 'warning']]
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const WORDS = new RegExp(`\\b(?:(${EXACT.map((e) => esc(e[0])).join('|')})|((?:${ANY.map((e) => esc(e[0])).join('|')})))\\b`, 'gi')
const COLOR = Object.fromEntries([...EXACT, ...ANY])
const HASH = /(^|\s)(#[\p{L}\p{N}_-]+)/gu
const MENTION = /(^|\s)(@[\p{L}\p{N}_.-]+)/gu
const MARKER = new RegExp(`^\\[(${STATUSES.map((s) => esc(s.name)).join('|')})\\] `, 'i')

const perEditor = new Map()

function scan(root) {
  const out = {}
  const add = (name, range) => (out[name] ||= []).push(range)
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement.closest('pre,.lp-linkbtn')) continue
    const text = node.data
    const mk = (a, b) => { const r = new Range(); r.setStart(node, a); r.setEnd(node, b); return r }
    for (const m of text.matchAll(WORDS)) {
      const w = m[0].toUpperCase()
      const exactHit = m[1] !== undefined
      if (exactHit && m[0] !== w) continue // exact phrases only match in capitals
      add('hl-' + COLOR[w], mk(m.index, m.index + m[0].length))
    }
    for (const m of text.matchAll(HASH)) add('hl-hash', mk(m.index + m[1].length, m.index + m[0].length))
    for (const m of text.matchAll(MENTION)) add('hl-mention', mk(m.index + m[1].length, m.index + m[0].length))
    const mm = text.match(MARKER)
    if (mm) {
      const block = node.parentElement.closest('li,p,div,h1,h2,h3,td,blockquote') || node.parentElement
      const first = document.createTreeWalker(block, NodeFilter.SHOW_TEXT).nextNode()
      if (first === node) {
        const st = STATUSES.find((s) => s.name.toLowerCase() === mm[1].toLowerCase())
        add('hl-' + st.cls, mk(0, mm[0].length - 1))
        if (st.grey || st.strike) {
          const r = new Range()
          r.setStart(node, mm[0].length)
          r.setEnd(block, block.childNodes.length)
          if (st.grey) add('hl-grey', r)
          if (st.strike) add('hl-strike', r)
        }
      }
    }
  }
  return out
}

function publish() {
  const merged = {}
  for (const o of perEditor.values()) for (const [k, v] of Object.entries(o)) (merged[k] ||= []).push(...v)
  CSS.highlights.clear()
  for (const [k, ranges] of Object.entries(merged)) CSS.highlights.set(k, new Highlight(...ranges))
}

export function updateHighlights(id, root) {
  if (!supported) return
  perEditor.set(id, scan(root))
  publish()
}
export function removeHighlights(id) {
  if (!supported) return
  perEditor.delete(id)
  publish()
}
