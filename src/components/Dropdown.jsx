import { useEffect, useRef, useState } from 'react'

/** A popover menu that opens upward from a button; fixed-positioned so the scrolling format bar doesn't clip it. */
export default function Dropdown({ label, children, className = '', title, width }) {
  const [pos, setPos] = useState(null)
  const btn = useRef(null)
  useEffect(() => {
    if (!pos) return
    const close = (e) => { if (!e.target.closest?.('.menu')) setPos(null) }
    window.addEventListener('mousedown', close)
    window.addEventListener('resize', () => setPos(null))
    return () => window.removeEventListener('mousedown', close)
  }, [pos])
  const toggle = () => {
    if (pos) return setPos(null)
    const r = btn.current.getBoundingClientRect()
    setPos({ left: Math.min(r.left, window.innerWidth - 240), bottom: window.innerHeight - r.top + 6 })
  }
  return (
    <>
      <button ref={btn} className={`chip ${className}`} style={{ width }} title={title} onMouseDown={(e) => e.preventDefault()} onClick={toggle}>
        {label}
      </button>
      {pos && (
        <div className="menu" style={pos} onMouseDown={(e) => e.preventDefault()} onClick={() => setPos(null)}>
          {children}
        </div>
      )}
    </>
  )
}
