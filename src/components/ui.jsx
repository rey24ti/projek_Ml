import { KELAS, WARNA, LABEL_KELAS } from '../lib/constants'

export function PageHeader({ eyebrow, title, desc, right }) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {desc && <p className="page-desc">{desc}</p>}
      </div>
      {right}
    </header>
  )
}

export function Card({ title, subtitle, children, className = '', action }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="card-head">
          <div>
            {title && <h3>{title}</h3>}
            {subtitle && <p className="card-sub">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Kpi({ label, value, hint, accent }) {
  return (
    <div className="kpi">
      <div className="kpi-label">
        {accent && <span className="dot" style={{ background: accent }} />}
        {label}
      </div>
      <div className="kpi-value">{value}</div>
      {hint && <div className="kpi-hint">{hint}</div>}
    </div>
  )
}

export function Legend({ items = KELAS }) {
  return (
    <div className="legend">
      {items.map((k) => (
        <span key={k} className="legend-item">
          <span className="swatch" style={{ background: WARNA[k] }} />
          {LABEL_KELAS[k] ?? k}
        </span>
      ))}
    </div>
  )
}

export function ChartTooltip({ active, payload, label, formatter, title }) {
  if (!active || !payload?.length) return null
  return (
    <div className="tt">
      <div className="tt-title">{title ?? label}</div>
      {payload.map((p) => (
        <div key={p.dataKey + p.name} className="tt-row">
          <span className="swatch" style={{ background: p.color || p.payload?.fill }} />
          <span className="tt-name">{p.name}</span>
          <span className="tt-val">{formatter ? formatter(p.value, p) : p.value}</span>
        </div>
      ))}
    </div>
  )
}

export function Badge({ kelas }) {
  return (
    <span className="badge" style={{ '--c': WARNA[kelas] }}>
      {kelas}
    </span>
  )
}

export function MultiChips({ options, value, onChange }) {
  const toggle = (o) => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o])
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={o} type="button" className={`chip ${value.includes(o) ? 'on' : ''}`} onClick={() => toggle(o)}>
          {o}
        </button>
      ))}
    </div>
  )
}
