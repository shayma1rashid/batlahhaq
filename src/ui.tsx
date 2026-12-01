import type { CSSProperties, ReactNode } from 'react'
import { DIFF_LABELS, type Difficulty } from './lib/planner'

export const BASE = import.meta.env.BASE_URL

export function Streaks() {
  return (
    <div className="streaks" aria-hidden="true">
      <span
        className="rb"
        style={{
          left: '-30%', top: '18%', width: '160%', height: '34%', borderRadius: '50%',
          background: 'linear-gradient(90deg,rgba(149,176,223,0) 0%,rgba(149,176,223,0.10) 48%,rgba(170,192,230,0.13) 54%,rgba(149,176,223,0) 100%)',
          filter: 'blur(48px)', animation: 'rb1 17s ease-in-out infinite alternate',
        }}
      />
      <span
        className="rb"
        style={{
          left: '-15%', top: '40%', width: '140%', height: '5%', borderRadius: '50%',
          background: 'linear-gradient(90deg,rgba(149,176,223,0) 0%,rgba(149,176,223,0.10) 48%,rgba(200,214,240,0.14) 52%,rgba(149,176,223,0) 100%)',
          filter: 'blur(10px)', animation: 'rb2 12s ease-in-out infinite alternate',
        }}
      />
    </div>
  )
}

export function Star({ size = 30 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="-50 -50 100 100" style={{ flex: 'none', filter: 'drop-shadow(0 0 10px rgba(245,255,199,0.45))' }}>
      <g fill="#F5FFC7">
        <polygon points="-50,0 0,-2.2 50,0 0,2.2" />
        <polygon points="0,-50 2.2,0 0,50 -2.2,0" />
        <g transform="rotate(45)">
          <polygon points="-32,0 0,-1.6 32,0 0,1.6" />
          <polygon points="0,-32 1.6,0 0,32 -1.6,0" />
        </g>
      </g>
    </svg>
  )
}

const ON = { background: '#FBFBFB', color: '#040404' }
const OFF = { background: 'rgba(255,255,255,0.07)', color: '#FBFBFB' }

/** Segmented control. `tone` blue is for "where you are" (difficulty), white for plain choices. */
export function Seg<T extends string | number>({
  options, value, onChange, height = 60, tone = 'white', fontSize = 20, style,
}: {
  options: { label: ReactNode; value: T }[]
  value: T | null
  onChange: (v: T) => void
  height?: number
  tone?: 'white' | 'blue' | 'lime'
  fontSize?: number
  style?: CSSProperties
}) {
  const active =
    tone === 'blue' ? { background: '#95B0DF', color: '#0B1220' } : tone === 'lime' ? { background: '#F5FFC7', color: '#040404' } : ON
  return (
    <div className="seg" role="radiogroup" style={{ gridTemplateColumns: `repeat(${options.length},minmax(0,1fr))`, ...style }}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          style={{ height, fontSize, fontWeight: tone === 'blue' ? 400 : 600, ...(value === o.value ? active : OFF) }}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function DiffSeg({ value, onChange, width = 300, height = 40 }: { value: Difficulty; onChange: (d: Difficulty) => void; width?: number | string; height?: number }) {
  return (
    <Seg
      tone="blue"
      height={height}
      fontSize={15}
      value={value}
      onChange={onChange}
      style={{ width, flex: 'none', maxWidth: '100%' }}
      options={DIFF_LABELS.map((label, i) => ({ label, value: i as Difficulty }))}
    />
  )
}

export function Choice({ label, picked, onClick, height = 60 }: { label: string; picked: boolean; onClick: () => void; height?: number }) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={onClick}
      className="btn"
      style={{ height, padding: '0 12px', border: '1px solid rgba(251,251,251,0.14)', fontSize: 18, ...(picked ? ON : OFF) }}
    >
      {label}
    </button>
  )
}

export function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`${label} ${on ? 'مشغّل' : 'مطفّى'}`}
      onClick={onClick}
      style={{
        width: 72, height: 40, border: 'none', borderRadius: 999, flex: 'none',
        background: on ? '#95B0DF' : '#26282D', display: 'flex', alignItems: 'center',
        justifyContent: on ? 'flex-start' : 'flex-end', padding: '0 4px', boxSizing: 'border-box',
      }}
    >
      <span style={{ width: 28, height: 28, borderRadius: 999, background: on ? '#0B1220' : '#8E9096' }} />
    </button>
  )
}

export const NavIcon = {
  today: (s: number) => (
    <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="12" r="5" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
        <rect key={r} x="11" y="0.5" width="2" height="4" rx="1" transform={`rotate(${r} 12 12)`} />
      ))}
    </svg>
  ),
  subjects: (s: number) => (
    <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="currentColor">
      <rect x="2.5" y="4" width="5" height="16" rx="1.5" />
      <rect x="9" y="4" width="5" height="16" rx="1.5" />
      <rect x="15.5" y="5" width="5" height="15" rx="1.5" transform="rotate(-14 18 12.5)" />
    </svg>
  ),
  plan: (s: number) => (
    <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="currentColor">
      <rect x="7" y="1.5" width="2.4" height="5" rx="1.2" />
      <rect x="14.6" y="1.5" width="2.4" height="5" rx="1.2" />
      <path d="M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v1.5H3z" />
      <path d="M3 11h18v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" />
    </svg>
  ),
  settings: (s: number) => (
    <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="currentColor">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
        <rect key={r} x="10.25" y="1" width="3.5" height="5" rx="1.2" transform={`rotate(${r} 12 12)`} />
      ))}
      <path fillRule="evenodd" d="M12 5a7 7 0 1 1 0 14a7 7 0 1 1 0-14zm0 4.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6z" />
    </svg>
  ),
}
