import { useRef } from 'react'
import Icon from './Icon'

export default function RecentSidebar({ notes, currentId, onOpen, onNew, onDelete, onImport, onExport }) {
  const file = useRef(null)
  const sorted = [...notes].sort((a, b) => b.updated - a.updated)
  return (
    <aside className="recent">
      <div className="recent-actions">
        <button className="primary" onClick={onNew}><Icon name="plus" size={14} /> New note</button>
        <button className="secondary" onClick={() => file.current.click()}>Open…</button>
        <input ref={file} type="file" accept=".linkpad,.txt,text/plain" hidden onChange={(e) => { if (e.target.files[0]) onImport(e.target.files[0]); e.target.value = '' }} />
      </div>
      <h4>Recent</h4>
      <ul>
        {sorted.map((n) => (
          <li key={n.id} className={n.id === currentId ? 'cur' : ''} onClick={() => onOpen(n.id)}>
            <Icon name="document-text" size={16} />
            <span>{n.name || 'Untitled'}</span>
            <button title="Delete note" onClick={(e) => { e.stopPropagation(); onDelete(n.id) }}><Icon name="x-mark" size={14} /></button>
          </li>
        ))}
      </ul>
      <button className="secondary save" onClick={onExport}>Save as .linkpad file</button>
    </aside>
  )
}
