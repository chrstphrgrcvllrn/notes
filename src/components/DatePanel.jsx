import { useEffect, useMemo, useState } from 'react'
import Icon from './Icon'
import { insertText } from '../lib/commands'
import { toast } from '../lib/active'

const OOO_KEY = 'linkpad.ooo'
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const fmt = (d, o) => d.toLocaleDateString(undefined, o)

function useOOO() {
  const [dates, setDates] = useState(() => { try { return JSON.parse(localStorage.getItem(OOO_KEY)) || [] } catch { return [] } })
  useEffect(() => localStorage.setItem(OOO_KEY, JSON.stringify(dates)), [dates])
  const toggle = (k) => setDates((d) => (d.includes(k) ? d.filter((x) => x !== k) : [...d, k].sort()))
  return [dates, toggle, (k) => setDates((d) => d.filter((x) => x !== k))]
}

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])
  const h = now.getHours()
  const hh = String(h % 12 || 12).padStart(2, '0')
  return (
    <div className="clock">
      <span className="time">{hh}:{String(now.getMinutes()).padStart(2, '0')}</span>
      <span className="ampm">{h >= 12 ? 'PM' : 'AM'}</span>
    </div>
  )
}

function Month({ selected, setSelected, ooo }) {
  const [today] = useState(() => iso(new Date()))
  const [view, setView] = useState(new Date(selected.getFullYear(), selected.getMonth(), 1))
  const first = new Date(view.getFullYear(), view.getMonth(), 1)
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()
  const cells = [...Array(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1))]
  const step = (n) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1))
  return (
    <div className="month">
      <div className="month-head">
        <button onClick={() => step(-1)} title="Previous month"><Icon name="chevron-left" size={16} /></button>
        <strong>{fmt(view, { month: 'long', year: 'numeric' })}</strong>
        <button onClick={() => step(1)} title="Next month"><Icon name="chevron-right" size={16} /></button>
      </div>
      <div className="grid">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="dow">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />
          const k = iso(d)
          const cls = ['day', k === iso(selected) && 'sel', k === today && 'today', ooo.includes(k) && 'ooo', [0, 6].includes(d.getDay()) && 'wknd'].filter(Boolean).join(' ')
          return <button key={i} className={cls} onClick={() => setSelected(d)}>{d.getDate()}</button>
        })}
      </div>
    </div>
  )
}

function groups(dates) {
  const out = []
  for (const k of dates) {
    const d = parse(k)
    const last = out[out.length - 1]
    if (last && (d - parse(last[last.length - 1])) / 864e5 === 1) last.push(k)
    else out.push([k])
  }
  return out
}

export default function DatePanel() {
  const [selected, setSelected] = useState(() => new Date())
  const [ooo, toggle, remove] = useOOO()
  const key = iso(selected)
  const marked = ooo.includes(key)
  const runs = useMemo(() => groups(ooo), [ooo])
  const label = (r) => {
    const a = parse(r[0]), b = parse(r[r.length - 1])
    const s = fmt(a, { weekday: 'short', day: 'numeric', month: 'short' })
    return r.length === 1 ? s : `${s} – ${fmt(b, { weekday: 'short', day: 'numeric', month: 'short' })}`
  }
  const typeIntoNote = () => {
    const text = 'Out of office:\n' + runs.map((r) => `• ${label(r)}`).join('\n') + '\n'
    if (!insertText(text)) toast('Click into a block first')
  }

  return (
    <aside className="datepanel">
      <div className="date-top">
        <Clock />
        <div className="weekday">{fmt(selected, { weekday: 'long' })}</div>
        <div className="fulldate">{fmt(selected, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
      </div>
      <Month selected={selected} setSelected={setSelected} ooo={ooo} />
      <hr />
      <div className="ooo">
        <div className="ooo-head"><span>Out of office</span><em>{ooo.length}</em></div>
        <button className={`ooo-btn ${marked ? 'on' : ''}`} onClick={() => toggle(key)}>
          {marked ? 'Unmark' : 'Mark'} {fmt(selected, { day: 'numeric', month: 'short' })} as out of office
        </button>
        {!runs.length && <p className="hint">Pick a day in the calendar, then add it here.</p>}
        {runs.map((r) => (
          <div className="ooo-row" key={r[0]}>
            <span>{label(r)}</span>
            <small>{r.length} day{r.length === 1 ? '' : 's'}</small>
            <button title="Remove" onClick={() => r.forEach(remove)}><Icon name="x-mark" size={14} /></button>
          </div>
        ))}
        {!!runs.length && <button className="ooo-btn" onClick={typeIntoNote}>Type the list into the note</button>}
      </div>
    </aside>
  )
}
