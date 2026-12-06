import { useEffect, useMemo, useState } from 'react'
import Block from './components/Block'
import FormatBar from './components/FormatBar'
import DatePanel from './components/DatePanel'
import RecentSidebar from './components/RecentSidebar'
import Icon from './components/Icon'
import { loadState, saveState, newBlock, newNote, exportNote, importNote } from './lib/store'

const pref = (k, d) => { try { return JSON.parse(localStorage.getItem('linkpad.' + k)) ?? d } catch { return d } }
const usePref = (k, d) => {
  const [v, setV] = useState(() => pref(k, d))
  useEffect(() => localStorage.setItem('linkpad.' + k, JSON.stringify(v)), [k, v])
  return [v, setV]
}

function stats(blocks) {
  const div = document.createElement('div')
  let words = 0, links = 0
  for (const b of blocks) {
    div.innerHTML = b.html
    words += (div.innerText || div.textContent || '').trim().split(/\s+/).filter(Boolean).length
    links += div.querySelectorAll('.lp-linkbtn, a').length - div.querySelectorAll('.lp-linkbtn a').length
  }
  return { words, links }
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [showRecent, setShowRecent] = usePref('showRecent', false)
  const [showDate, setShowDate] = usePref('showDate', true)
  const [appearance, setAppearance] = usePref('appearance', 'system')
  const [toast, setToast] = useState(null)
  const [focusId, setFocusId] = useState(null)

  const note = state.notes.find((n) => n.id === state.currentId) || state.notes[0]

  useEffect(() => { saveState(state) }, [state])
  useEffect(() => { document.documentElement.dataset.theme = appearance }, [appearance])
  useEffect(() => {
    document.title = `${note.name || 'Untitled'} — LinkPad`
  }, [note.name])
  useEffect(() => {
    let t
    const f = (e) => { setToast(e.detail); clearTimeout(t); t = setTimeout(() => setToast(null), 1800) }
    window.addEventListener('lp-toast', f)
    return () => window.removeEventListener('lp-toast', f)
  }, [])

  const update = (fn) => setState((s) => ({ ...s, notes: s.notes.map((n) => (n.id === note.id ? { ...fn(n), updated: Date.now() } : n)) }))
  const setBlock = (id, patch) => update((n) => ({ ...n, blocks: n.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)) }))
  const addBlock = (afterId) => {
    const b = newBlock()
    setFocusId(b.id)
    update((n) => {
      const i = afterId ? n.blocks.findIndex((x) => x.id === afterId) + 1 : n.blocks.length
      return { ...n, blocks: [...n.blocks.slice(0, i), b, ...n.blocks.slice(i)] }
    })
  }
  const removeBlock = (id) => update((n) => (n.blocks.length > 1 ? { ...n, blocks: n.blocks.filter((b) => b.id !== id) } : n))
  const moveBlock = (id, by) => update((n) => {
    const blocks = [...n.blocks]
    const i = blocks.findIndex((b) => b.id === id)
    if (!blocks[i + by]) return n
    ;[blocks[i], blocks[i + by]] = [blocks[i + by], blocks[i]]
    return { ...n, blocks }
  })

  const openNote = (id) => { setFocusId(null); setState((s) => ({ ...s, currentId: id })) }
  const createNote = (n = newNote()) => { setState((s) => ({ ...s, notes: [n, ...s.notes], currentId: n.id })) }
  const deleteNote = (id) => {
    if (!window.confirm('Delete this note? This cannot be undone.')) return
    setState((s) => {
      const notes = s.notes.filter((n) => n.id !== id)
      if (!notes.length) { const n = newNote(); return { notes: [n], currentId: n.id } }
      return { notes, currentId: s.currentId === id ? notes[0].id : s.currentId }
    })
  }
  const doImport = async (file) => {
    try { createNote(await importNote(file)) } catch { window.alert('That file could not be opened.') }
  }

  const { words, links } = useMemo(() => stats(note.blocks), [note.blocks])

  return (
    <div className="app">
      <header className="titlebar">
        <button className={`chip ${showRecent ? 'on' : ''}`} title="Recent files" onClick={() => setShowRecent(!showRecent)}>
          <Icon name="queue-list" /> <span>Recent Files</span>
        </button>
        <input className="note-name" value={note.name} placeholder="Untitled" onChange={(e) => update((n) => ({ ...n, name: e.target.value }))} />
        <div className="title-right">
          <div className="seg" title="Light or dark mode">
            {[['system', '◐'], ['light', '☀'], ['dark', '☾']].map(([m, g]) => (
              <button key={m} className={appearance === m ? 'on' : ''} onClick={() => setAppearance(m)} title={m}>{g}</button>
            ))}
          </div>
          <button className={`chip ${showDate ? 'on' : ''}`} title="Date and time" onClick={() => setShowDate(!showDate)}>
            <Icon name="calendar-days" /> <span>Date and time</span>
          </button>
        </div>
      </header>
      <div className="body">
        {showRecent && (
          <RecentSidebar notes={state.notes} currentId={note.id} onOpen={openNote} onNew={() => createNote()} onDelete={deleteNote} onImport={doImport} onExport={() => exportNote(note)} />
        )}
        <main className="center">
          <div className="board" key={note.id}>
            {note.blocks.map((b, i) => (
              <Block
                key={b.id}
                block={b}
                index={i}
                count={note.blocks.length}
                focus={focusId ? focusId === b.id : i === 0}
                onChange={(p) => setBlock(b.id, p)}
                onMove={(by) => moveBlock(b.id, by)}
                onAdd={() => addBlock(b.id)}
                onRemove={() => removeBlock(b.id)}
              />
            ))}
            <button className="add-block" title="Add a new block to the right" onClick={() => addBlock()}><Icon name="plus" /></button>
          </div>
          <FormatBar showDate={showDate} toggleDate={() => setShowDate(!showDate)} />
          <div className="statusbar">
            {toast ? (
              <span className="toast"><Icon name="check-circle" size={14} /> {toast}</span>
            ) : (
              <>
                <span>{words} words</span><span>·</span>
                <span className="inl"><Icon name="link" size={13} /> {links} links</span>
                <span className="spacer" />
                <span className="faint">Click a link to open it · click ⧉ to copy it</span>
              </>
            )}
          </div>
        </main>
        {showDate && <DatePanel />}
      </div>
    </div>
  )
}

