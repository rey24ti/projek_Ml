import { useState } from 'react'
import { KELAS, WARNA } from '../lib/constants'
import { boxStats, fmt } from '../lib/stats'

/* ---------- Boxplot per kelas (SVG) ---------- */
export function BoxPlot({ rows, field, label }) {
  const [hover, setHover] = useState(null)
  const groups = KELAS.map((k) => ({ k, s: boxStats(rows.filter((r) => r.disorder === k).map((r) => r[field])) })).filter(
    (g) => g.s
  )
  const all = rows.map((r) => r[field])
  if (!all.length) return null
  let lo = Math.min(...all)
  let hi = Math.max(...all)
  const pad = (hi - lo) * 0.08 || 1
  lo -= pad
  hi += pad
  const W = 520
  const H = 300
  const m = { t: 16, r: 16, b: 40, l: 52 }
  const iw = W - m.l - m.r
  const ih = H - m.t - m.b
  const y = (v) => m.t + ih - ((v - lo) / (hi - lo)) * ih
  const bw = iw / groups.length
  const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4)

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="svg-chart" role="img" aria-label={`Boxplot ${label}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={m.l - 8} y={y(t) + 4} className="axis-text" textAnchor="end">
              {Math.abs(t) >= 1000 ? Math.round(t).toLocaleString('id-ID') : fmt(t, 1)}
            </text>
          </g>
        ))}
        {groups.map(({ k, s }, i) => {
          const cx = m.l + bw * i + bw / 2
          const w = Math.min(70, bw * 0.45)
          return (
            <g key={k} onMouseEnter={() => setHover({ k, s, x: cx })} onMouseLeave={() => setHover(null)}>
              <rect x={cx - bw / 2} y={m.t} width={bw} height={ih} fill="transparent" />
              <line x1={cx} x2={cx} y1={y(s.max)} y2={y(s.q3)} stroke="var(--ink-2)" strokeWidth="1.5" />
              <line x1={cx} x2={cx} y1={y(s.q1)} y2={y(s.min)} stroke="var(--ink-2)" strokeWidth="1.5" />
              <line x1={cx - w / 4} x2={cx + w / 4} y1={y(s.max)} y2={y(s.max)} stroke="var(--ink-2)" strokeWidth="1.5" />
              <line x1={cx - w / 4} x2={cx + w / 4} y1={y(s.min)} y2={y(s.min)} stroke="var(--ink-2)" strokeWidth="1.5" />
              <rect
                x={cx - w / 2}
                y={y(s.q3)}
                width={w}
                height={Math.max(2, y(s.q1) - y(s.q3))}
                rx="4"
                fill={WARNA[k]}
                fillOpacity={hover && hover.k !== k ? 0.35 : 0.85}
              />
              <line x1={cx - w / 2} x2={cx + w / 2} y1={y(s.med)} y2={y(s.med)} stroke="#fff" strokeWidth="2.5" />
              {s.outliers.map((o, j) => (
                <circle key={j} cx={cx} cy={y(o)} r="4" fill="none" stroke={WARNA[k]} strokeWidth="1.5" />
              ))}
              <text x={cx} y={H - 14} className="axis-text strong" textAnchor="middle">
                {k}
              </text>
            </g>
          )
        })}
      </svg>
      {hover && (
        <div className="tt floating" style={{ left: `${(hover.x / W) * 100}%` }}>
          <div className="tt-title">
            {hover.k} · {label}
          </div>
          {[
            ['Maks', hover.s.max],
            ['Q3', hover.s.q3],
            ['Median', hover.s.med],
            ['Q1', hover.s.q1],
            ['Min', hover.s.min],
            ['Rata-rata', hover.s.mean],
          ].map(([a, b]) => (
            <div className="tt-row" key={a}>
              <span className="tt-name">{a}</span>
              <span className="tt-val">{fmt(b, 2)}</span>
            </div>
          ))}
          <div className="tt-row">
            <span className="tt-name">n</span>
            <span className="tt-val">{hover.s.n}</span>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------- Heatmap korelasi (diverging biru–abu–merah) ---------- */
function divergingColor(v) {
  // -1 biru, 0 abu-abu netral, +1 merah
  const neg = [37, 125, 224]
  const mid = [239, 239, 239]
  const pos = [236, 70, 71]
  const t = Math.min(1, Math.abs(v))
  const end = v < 0 ? neg : pos
  const c = mid.map((m, i) => Math.round(m + (end[i] - m) * t))
  return `rgb(${c.join(',')})`
}

export function CorrHeatmap({ labels, matrix }) {
  const [hover, setHover] = useState(null)
  return (
    <div className="heatmap-wrap">
      <div className="heatmap" style={{ gridTemplateColumns: `150px repeat(${labels.length}, minmax(26px, 1fr))` }}>
        <div />
        {labels.map((l) => (
          <div key={l} className="hm-col">
            <span>{l}</span>
          </div>
        ))}
        {matrix.map((row, i) => (
          <div key={labels[i]} className="hm-row">
            <div className="hm-label">{labels[i]}</div>
            {row.map((v, j) => (
              <div
                key={j}
                className={`hm-cell ${hover && (hover.i === i || hover.j === j) ? 'hl' : ''}`}
                style={{ background: divergingColor(v), color: Math.abs(v) > 0.55 ? '#fff' : 'var(--ink)' }}
                onMouseEnter={() => setHover({ i, j, v })}
                onMouseLeave={() => setHover(null)}
                title={`${labels[i]} × ${labels[j]}: ${v.toFixed(2)}`}
              >
                {Math.abs(v) >= 0.5 && i !== j ? v.toFixed(1) : ''}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="hm-foot">
        <div className="hm-scale">
          <span>−1</span>
          <div className="hm-bar" />
          <span>+1</span>
        </div>
        <div className="hm-info">
          {hover ? (
            <>
              <b>{labels[hover.i]}</b> × <b>{labels[hover.j]}</b> = {hover.v.toFixed(2)}
            </>
          ) : (
            'Arahkan kursor ke sel untuk melihat nilai korelasi'
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- Confusion matrix ---------- */
export function ConfusionMatrix({ labels, matrix, mode = 'count' }) {
  const rowSum = matrix.map((r) => r.reduce((a, b) => a + b, 0))
  const max = Math.max(...matrix.flat())
  return (
    <div className="cm">
      <div className="cm-axis-y">Aktual</div>
      <div className="cm-grid" style={{ gridTemplateColumns: `110px repeat(${labels.length}, 1fr)` }}>
        <div />
        {labels.map((l) => (
          <div key={l} className="cm-head">
            {l}
          </div>
        ))}
        {matrix.map((row, i) => (
          <div className="cm-row" key={i}>
            <div className="cm-rlabel">{labels[i]}</div>
            {row.map((v, j) => {
              const share = rowSum[i] ? v / rowSum[i] : 0
              const t = mode === 'pct' ? share : v / max
              const bg = `rgba(37,125,224,${0.06 + t * 0.9})`
              return (
                <div key={j} className={`cm-cell ${i === j ? 'diag' : ''}`} style={{ background: bg, color: t > 0.5 ? '#fff' : 'var(--ink)' }}>
                  <b>{mode === 'pct' ? `${(share * 100).toFixed(1)}%` : v}</b>
                  <small>{mode === 'pct' ? `${v} data` : `${(share * 100).toFixed(0)}%`}</small>
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <div className="cm-axis-x">Prediksi</div>
    </div>
  )
}

/* ---------- Bar horizontal sederhana untuk proporsi 100% ---------- */
export function StackedShare({ rows }) {
  // rows: [{ name, None, Insomnia, 'Sleep Apnea', n }]
  const [hover, setHover] = useState(null)
  return (
    <div className="share-list">
      {rows.map((r) => (
        <div
          key={r.name}
          className="share-row"
          onMouseEnter={() => setHover(r.name)}
          onMouseLeave={() => setHover(null)}
        >
          <div className="share-name">
            {r.name} <span className="muted">n={r.n}</span>
          </div>
          <div className="share-bar">
            {KELAS.map((k) =>
              r[k] > 0 ? (
                <div key={k} className="share-seg" style={{ width: `${r[k] * 100}%`, background: WARNA[k] }}>
                  {r[k] >= 0.14 ? `${Math.round(r[k] * 100)}%` : ''}
                </div>
              ) : null
            )}
          </div>
          {hover === r.name && (
            <div className="share-detail">
              {KELAS.map((k) => (
                <span key={k}>
                  <span className="swatch" style={{ background: WARNA[k] }} />
                  {k}: {(r[k] * 100).toFixed(1)}%
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
