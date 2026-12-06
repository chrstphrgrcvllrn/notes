import { useEffect, useState } from 'react'
import Icon from './Icon'
import Dropdown from './Dropdown'
import * as C from '../lib/commands'
import { STATUSES } from '../lib/highlights'

function Btn({ icon, title, on, onClick }) {
  return (
    <button className={`chip ${on ? 'on' : ''}`} title={title} aria-label={title} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}
const Sep = () => <span className="sep" />
const Swatch = ({ color }) => <i className="swatch" style={{ background: color || 'var(--text)' }} />

export default function FormatBar({ showDate, toggleDate }) {
  const [st, setSt] = useState(C.formatState())
  useEffect(() => {
    const f = () => setSt(C.formatState())
    document.addEventListener('selectionchange', f)
    document.addEventListener('input', f)
    return () => { document.removeEventListener('selectionchange', f); document.removeEventListener('input', f) }
  }, [])
  const sizes = [...new Set([...C.SIZES, st.size])].sort((a, b) => a - b)

  return (
    <div className="formatbar">
      <Dropdown width={150} title="Font family" label={<>{st.family || 'Plus Jakarta Sans'}<Icon name="chevron-up-down" size={14} /></>}>
        {C.FONTS.map((f) => <button key={f} style={{ fontFamily: f === 'System' ? 'system-ui' : f }} onClick={() => C.fontFamily(f)}>{f}</button>)}
      </Dropdown>
      <Dropdown width={70} title="Font size" label={<>{st.size}<Icon name="chevron-up-down" size={14} /></>}>
        {sizes.map((s) => <button key={s} onClick={() => C.fontSize(s)}>{s}</button>)}
      </Dropdown>
      <Sep />
      <Btn icon="h1" title="Heading" on={st.heading} onClick={() => C.toggleBlock('h2')} />
      <Btn icon="bold" title="Bold (⌘B)" on={st.bold} onClick={C.bold} />
      <Btn icon="italic" title="Italic (⌘I)" on={st.italic} onClick={C.italic} />
      <Btn icon="underline" title="Underline (⌘U)" on={st.underline} onClick={C.underline} />
      <Btn icon="strikethrough" title="Strikethrough (⇧⌘X)" on={st.strike} onClick={C.strike} />
      <Dropdown title="Highlight (⇧⌘H)" className={st.highlight ? 'on' : ''} label={<Icon name="paint-brush" />}>
        {C.HIGHLIGHTS.map(([n, c]) => <button key={n} onClick={() => C.highlight(c)}><Swatch color={c} />{n}</button>)}
        <hr />
        <button onClick={() => C.highlight(null)}>Remove Highlight</button>
      </Dropdown>
      <Dropdown title="Text color" label={<span className="atext">A</span>}>
        {C.TEXT_COLORS.map(([n, c]) => <button key={n} onClick={() => C.textColor(c)}><Swatch color={c} />{n}</button>)}
      </Dropdown>
      <Sep />
      <Btn icon="link" title="Add, change or remove a link (⌘K)" on={st.link} onClick={C.link} />
      <Btn icon="list-bullet" title="Bullet list" onClick={() => C.list('bullet')} />
      <Btn icon="numbered-list" title="Numbered list" onClick={() => C.list('number')} />
      <Btn icon="checklist" title="Checkbox list — click a box to tick it" onClick={() => C.list('todo')} />
      <Dropdown title="Mark a line with a status" label={<Icon name="tag" />}>
        {STATUSES.map((s) => <button key={s.name} onClick={() => C.applyStatus(s.name)}><i className={`swatch st-${s.cls}`} />{s.name}</button>)}
      </Dropdown>
      <Sep />
      <Btn icon="align-left" title="Align left" on={st.left} onClick={() => C.align('left')} />
      <Btn icon="align-center" title="Center" on={st.center} onClick={() => C.align('center')} />
      <Btn icon="align-right" title="Align right" on={st.right} onClick={() => C.align('right')} />
      <Btn icon="align-justify" title="Justify" on={st.justify} onClick={() => C.align('justify')} />
      <Sep />
      <Btn icon="photo" title="Insert image" onClick={C.insertImage} />
      <Dropdown title="Insert or edit a table. Tab moves between cells." className={st.table ? 'on' : ''} label={<Icon name="table-cells" />}>
        {[[2, 2], [3, 2], [3, 3], [4, 3], [5, 3], [4, 4], [5, 5]].map(([r, c]) => <button key={r + 'x' + c} onClick={() => C.insertTable(r, c)}>Insert {r} rows × {c} columns</button>)}
        <hr />
        <button disabled={!st.table} onClick={() => C.tableOp('addRow')}>Add Row Below</button>
        <button disabled={!st.table} onClick={() => C.tableOp('addCol')}>Add Column After</button>
        <button disabled={!st.table} onClick={() => C.tableOp('delRow')}>Delete Row</button>
        <button disabled={!st.table} onClick={() => C.tableOp('delCol')}>Delete Column</button>
        <button disabled={!st.table} onClick={() => C.tableOp('delTable')}>Delete Table</button>
      </Dropdown>
      <Btn icon="calendar-days" title="Show or hide the date and time panel" on={showDate} onClick={toggleDate} />
      <Btn icon="quote" title="Quote" on={st.quote} onClick={() => C.toggleBlock('blockquote')} />
      <Btn icon="code-bracket" title="Code block" on={st.code} onClick={() => C.toggleBlock('pre')} />
      <Btn icon="clipboard-document-list" title="Insert the link / to do / daily template" onClick={C.insertTemplate} />
      <Btn icon="clipboard-document" title="Copy the selection, or the whole block" onClick={C.copyToClipboard} />
    </div>
  )
}
