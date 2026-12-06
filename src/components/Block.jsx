import { useRef, useState } from 'react'
import Editor from './Editor'
import Icon from './Icon'

const MIN = 280, MAX = 1100

export default function Block({ block, index, count, focus, onChange, onMove, onAdd, onRemove }) {
  const [live, setLive] = useState(null)
  const drag = useRef(null)

  const startResize = (e) => {
    e.preventDefault()
    drag.current = { x: e.clientX, w: block.width }
    const move = (ev) => setLive(Math.min(MAX, Math.max(MIN, drag.current.w + ev.clientX - drag.current.x)))
    const up = (ev) => {
      const w = Math.min(MAX, Math.max(MIN, drag.current.w + ev.clientX - drag.current.x))
      onChange({ width: w })
      setLive(null)
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  const del = () => {
    const hasContent = block.title || (block.html && block.html.replace(/<[^>]*>/g, '').trim())
    if (!hasContent || window.confirm('Delete this block? Its title and text will be removed from the note.')) onRemove()
  }

  return (
    <section className="block" style={{ width: live ?? block.width }}>
      <header>
        <input
          className="block-title"
          placeholder="Untitled block"
          value={block.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
        <div className="block-actions">
          <button title="Move left" disabled={index === 0} onClick={() => onMove(-1)}><Icon name="chevron-left" size={16} /></button>
          <button title="Move right" disabled={index === count - 1} onClick={() => onMove(1)}><Icon name="chevron-right" size={16} /></button>
          <button title="Add a block to the right" onClick={onAdd}><Icon name="plus" size={16} /></button>
          <button title="Delete this block" disabled={count < 2} onClick={del}><Icon name="x-mark" size={16} /></button>
        </div>
      </header>
      <Editor id={block.id} html={block.html} autoFocus={focus} onChange={(html) => onChange({ html })} />
      <div className="resize" title="Drag to change the width" onMouseDown={startResize} />
    </section>
  )
}
