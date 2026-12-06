const KEY = 'linkpad.notes.v1'
export const uid = () => Math.random().toString(36).slice(2, 10)
export const newBlock = () => ({ id: uid(), title: '', width: 690, html: '' })
export const newNote = (name = 'Untitled') => ({ id: uid(), name, updated: Date.now(), blocks: [newBlock()] })

export function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s?.notes?.length) return s
  } catch { /* fall through to a fresh state */ }
  const n = newNote('My note')
  return { notes: [n], currentId: n.id }
}

export function saveState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full */ }
}

// ---- .linkpad files: JSON with a magic header ----
const MAGIC = 'LINKPAD-WEB-1'

export function sanitize(html) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  doc.querySelectorAll('script,style,iframe,object,embed,link,meta').forEach((n) => n.remove())
  doc.body.querySelectorAll('*').forEach((el) => {
    for (const a of [...el.attributes]) {
      const v = a.value.trim().toLowerCase()
      if (a.name.startsWith('on') || ((a.name === 'href' || a.name === 'src') && v.startsWith('javascript:'))) el.removeAttribute(a.name)
    }
  })
  return doc.body.innerHTML
}

export function exportNote(note) {
  const blob = new Blob([MAGIC + '\n' + JSON.stringify({ name: note.name, blocks: note.blocks })], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${note.name || 'Untitled'}.linkpad`
  a.click()
  URL.revokeObjectURL(a.href)
}

export async function importNote(file) {
  const text = await file.text()
  const name = file.name.replace(/\.linkpad$/i, '')
  if (text.startsWith(MAGIC)) {
    const data = JSON.parse(text.slice(MAGIC.length))
    const blocks = (data.blocks || []).map((b) => ({ id: uid(), title: b.title || '', width: b.width || 690, html: sanitize(b.html || '') }))
    return { id: uid(), name: data.name || name, updated: Date.now(), blocks: blocks.length ? blocks : [newBlock()] }
  }
  // Plain text fallback
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const html = esc.split('\n').map((l) => `<div>${l || '<br>'}</div>`).join('')
  return { id: uid(), name, updated: Date.now(), blocks: [{ ...newBlock(), html }] }
}
