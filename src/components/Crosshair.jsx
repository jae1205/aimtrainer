import { useState, useEffect } from 'react'

const C = '#4ade80'
const segStyle = { backgroundColor: C }

/* ── 5 crosshair variants ─────────────────────────────────────── */

function Classic() {
  return (
    <div className="relative w-3 h-3">
      <div className="absolute top-1/2 left-0 w-full h-px -translate-y-1/2" style={segStyle} />
      <div className="absolute left-1/2 top-0 w-px h-full -translate-x-1/2" style={segStyle} />
      <div className="absolute top-1/2 left-1/2 w-[2px] h-[2px] rounded-full bg-white -translate-x-1/2 -translate-y-1/2" />
    </div>
  )
}

function Dot() {
  return (
    <div
      className="w-1 h-1 rounded-full"
      style={segStyle}
    />
  )
}

function Circle() {
  return (
    <div className="relative w-4 h-4 flex items-center justify-center">
      <div
        className="absolute inset-0 rounded-full border"
        style={{ borderColor: C }}
      />
      <div className="w-[2px] h-[2px] rounded-full" style={segStyle} />
    </div>
  )
}

function Gap() {
  return (
    <div className="relative w-4 h-4">
      <div className="absolute top-1/2 left-0 w-1 h-px -translate-y-1/2" style={segStyle} />
      <div className="absolute top-1/2 right-0 w-1 h-px -translate-y-1/2" style={segStyle} />
      <div className="absolute left-1/2 top-0 w-px h-1 -translate-x-1/2" style={segStyle} />
      <div className="absolute left-1/2 bottom-0 w-px h-1 -translate-x-1/2" style={segStyle} />
    </div>
  )
}

const MAP = {
  classic: Classic,
  dot: Dot,
  circle: Circle,
  gap: Gap,
}

/* ── Main export ─────────────────────────────────────────────── */
export default function Crosshair({ visible = true }) {
  const [type, setType] = useState(
    () => localStorage.getItem('crosshairType') || 'classic'
  )

  useEffect(() => {
    const handler = (e) => setType(e.detail || 'classic')
    window.addEventListener('crosshair-change', handler)
    return () => window.removeEventListener('crosshair-change', handler)
  }, [])

  const Component = MAP[type] || Classic

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none z-20 flex items-center justify-center transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div style={{ filter: 'drop-shadow(0 0 1px #08110c)' }}>
        <Component />
      </div>
    </div>
  )
}

/* ── SVG mini-previews (for Layout dropdown) ─────────────────── */
export const CROSSHAIR_OPTIONS = [
  {
    key: 'classic',
    label: '클래식',
    preview: (
      <svg width="18" height="18" viewBox="0 0 18 18">
        <line x1="0" y1="9" x2="18" y2="9" stroke="#4ade80" strokeWidth="1.5" />
        <line x1="9" y1="0" x2="9" y2="18" stroke="#4ade80" strokeWidth="1.5" />
        <circle cx="9" cy="9" r="1.2" fill="white" />
      </svg>
    ),
  },
  {
    key: 'dot',
    label: '도트',
    preview: (
      <svg width="18" height="18" viewBox="0 0 18 18">
        <circle cx="9" cy="9" r="3" fill="#4ade80" />
      </svg>
    ),
  },
  {
    key: 'circle',
    label: '원형',
    preview: (
      <svg width="18" height="18" viewBox="0 0 18 18">
        <circle cx="9" cy="9" r="6" fill="none" stroke="#4ade80" strokeWidth="1.5" />
        <circle cx="9" cy="9" r="1.2" fill="#4ade80" />
      </svg>
    ),
  },
  {
    key: 'gap',
    label: '갭 크로스',
    preview: (
      <svg width="18" height="18" viewBox="0 0 18 18">
        <line x1="0" y1="9" x2="6" y2="9" stroke="#4ade80" strokeWidth="1.5" />
        <line x1="12" y1="9" x2="18" y2="9" stroke="#4ade80" strokeWidth="1.5" />
        <line x1="9" y1="0" x2="9" y2="6" stroke="#4ade80" strokeWidth="1.5" />
        <line x1="9" y1="12" x2="9" y2="18" stroke="#4ade80" strokeWidth="1.5" />
      </svg>
    ),
  },
]
