import { useMemo, useState } from 'react'
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis } from 'recharts'
import data from '../data/dashboard.json'
import { KELAS, WARNA, BMI_ORDER, NUM_OPSI, labelOf } from '../lib/constants'
import { mean, pearson, fmt, fmtInt } from '../lib/stats'
import { PageHeader, Card, Kpi, Legend, MultiChips } from '../components/ui'
import { BoxPlot, CorrHeatmap, StackedShare } from '../components/charts'

const ALL = data.rows
const GENDERS = [...new Set(ALL.map((r) => r.gender))].sort()
const OCCS = [...new Set(ALL.map((r) => r.occupation))].sort()
const AGE_MIN = Math.min(...ALL.map((r) => r.age))
const AGE_MAX = Math.max(...ALL.map((r) => r.age))

export default function Eksplorasi() {
  const [gender, setGender] = useState(GENDERS)
  const [bmi, setBmi] = useState(BMI_ORDER)
  const [occ, setOcc] = useState(OCCS)
  const [umur, setUmur] = useState([AGE_MIN, AGE_MAX])
  const [boxField, setBoxField] = useState('sleepDuration')
  const [sx, setSx] = useState('stress')
  const [sy, setSy] = useState('quality')

  const rows = useMemo(
    () =>
      ALL.filter(
        (r) => gender.includes(r.gender) && bmi.includes(r.bmi) && occ.includes(r.occupation) && r.age >= umur[0] && r.age <= umur[1]
      ),
    [gender, bmi, occ, umur]
  )

  const reset = () => {
    setGender(GENDERS)
    setBmi(BMI_ORDER)
    setOcc(OCCS)
    setUmur([AGE_MIN, AGE_MAX])
  }

  const occShare = useMemo(() => {
    return OCCS.map((o) => {
      const sub = rows.filter((r) => r.occupation === o)
      const out = { name: o, n: sub.length }
      KELAS.forEach((k) => (out[k] = sub.length ? sub.filter((r) => r.disorder === k).length / sub.length : 0))
      return out
    })
      .filter((d) => d.n > 0)
      .sort((a, b) => b.n - a.n)
  }, [rows])

  const corr = useMemo(() => {
    const cols = NUM_OPSI.map((o) => o.key)
    return cols.map((a) => cols.map((b) => (rows.length > 2 ? pearson(rows.map((r) => r[a]), rows.map((r) => r[b])) : 0)))
  }, [rows])

  // Jitter kecil agar titik yang bertumpuk (banyak baris kembar) tetap terlihat
  const scatter = useMemo(
    () =>
      KELAS.map((k) => ({
        k,
        pts: rows
          .filter((r) => r.disorder === k)
          .map((r, i) => ({ x: r[sx], y: r[sy], jx: r[sx] + jit(i, 1, sx), jy: r[sy] + jit(i, 2, sy), occ: r.occupation, age: r.age })),
      })),
    [rows, sx, sy]
  )

  return (
    <>
      <PageHeader eyebrow="EDA" title="Eksplorasi Data Interaktif" desc="Filter data dan lihat bagaimana pola tidur, gaya hidup, dan kesehatan berbeda antar kelas gangguan tidur." />

      <Card className="filters">
        <div className="filter-grid">
          <div>
            <label className="flabel">Gender</label>
            <MultiChips options={GENDERS} value={gender} onChange={setGender} />
          </div>
          <div>
            <label className="flabel">BMI Category</label>
            <MultiChips options={BMI_ORDER} value={bmi} onChange={setBmi} />
          </div>
          <div className="range">
            <label className="flabel">
              Rentang Usia <b>{umur[0]} – {umur[1]} th</b>
            </label>
            <div className="dual-range">
              <input type="range" min={AGE_MIN} max={AGE_MAX} value={umur[0]} onChange={(e) => setUmur([Math.min(+e.target.value, umur[1]), umur[1]])} />
              <input type="range" min={AGE_MIN} max={AGE_MAX} value={umur[1]} onChange={(e) => setUmur([umur[0], Math.max(+e.target.value, umur[0])])} />
            </div>
          </div>
          <div className="span-all">
            <label className="flabel">
              Occupation
              <button className="link" onClick={() => setOcc(occ.length === OCCS.length ? [] : OCCS)}>
                {occ.length === OCCS.length ? 'Kosongkan' : 'Pilih semua'}
              </button>
            </label>
            <MultiChips options={OCCS} value={occ} onChange={setOcc} />
          </div>
        </div>
        <div className="filter-foot">
          <span>
            Menampilkan <b>{rows.length}</b> dari {ALL.length} data
          </span>
          <button className="btn ghost sm" onClick={reset}>
            Reset filter
          </button>
        </div>
      </Card>

      {rows.length === 0 ? (
        <div className="empty">Tidak ada data yang cocok dengan filter.</div>
      ) : (
        <>
          <div className="kpi-grid">
            <Kpi label="Rata-rata Durasi Tidur" value={`${fmt(mean(rows.map((r) => r.sleepDuration)))} jam`} />
            <Kpi label="Rata-rata Kualitas Tidur" value={`${fmt(mean(rows.map((r) => r.quality)))} / 10`} />
            <Kpi label="Rata-rata Stres" value={`${fmt(mean(rows.map((r) => r.stress)))} / 10`} />
            <Kpi label="Rata-rata Langkah" value={fmtInt(mean(rows.map((r) => r.steps)))} hint="langkah per hari" />
          </div>

          <div className="grid-2">
            <Card
              title={`${labelOf(boxField)} per Sleep Disorder`}
              subtitle="Boxplot: kotak = Q1–Q3, garis putih = median"
              action={<FieldSelect value={boxField} onChange={setBoxField} />}
            >
              <BoxPlot rows={rows} field={boxField} label={labelOf(boxField)} />
            </Card>

            <Card
              title={`${labelOf(sx)} vs ${labelOf(sy)}`}
              subtitle="Titik diberi jitter kecil karena banyak data bertumpuk"
              action={
                <div className="sel-pair">
                  <FieldSelect value={sx} onChange={setSx} prefix="X" />
                  <FieldSelect value={sy} onChange={setSy} prefix="Y" />
                </div>
              }
            >
              <ResponsiveContainer width="100%" height={276}>
                <ScatterChart margin={{ top: 10, right: 10, bottom: 18, left: -6 }}>
                  <CartesianGrid stroke="var(--grid)" />
                  <XAxis type="number" dataKey="jx" name={labelOf(sx)} domain={['auto', 'auto']} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-3)', fontSize: 12 }} tickFormatter={(v) => fmtTick(v)} label={{ value: labelOf(sx), position: 'insideBottom', offset: -10, fill: 'var(--ink-2)', fontSize: 12 }} />
                  <YAxis type="number" dataKey="jy" name={labelOf(sy)} domain={['auto', 'auto']} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-3)', fontSize: 12 }} tickFormatter={(v) => fmtTick(v)} />
                  <ZAxis range={[46, 46]} />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<ScatterTip sx={sx} sy={sy} />} />
                  {scatter.map((s) => (
                    <Scatter key={s.k} name={s.k} data={s.pts} fill={WARNA[s.k]} fillOpacity={0.7} stroke="var(--surface)" strokeWidth={1} />
                  ))}
                </ScatterChart>
              </ResponsiveContainer>
              <Legend />
            </Card>
          </div>

          <div className="grid-2">
            <Card title="Proporsi Sleep Disorder per Pekerjaan" subtitle="Diurutkan dari jumlah data terbanyak" action={<Legend />}>
              <StackedShare rows={occShare} />
            </Card>
            <Card title="Matriks Korelasi" subtitle="Pearson, dihitung ulang sesuai filter">
              <CorrHeatmap labels={NUM_OPSI.map((o) => o.label)} matrix={corr} />
            </Card>
          </div>
        </>
      )}
    </>
  )
}

function FieldSelect({ value, onChange, prefix }) {
  return (
    <label className="select">
      {prefix && <span>{prefix}</span>}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {NUM_OPSI.map((o) => (
          <option key={o.key} value={o.key}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function ScatterTip({ active, payload, sx, sy }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="tt">
      <div className="tt-title">
        <span className="swatch" style={{ background: payload[0].color }} /> {payload[0].name}
      </div>
      <div className="tt-row">
        <span className="tt-name">{labelOf(sx)}</span>
        <span className="tt-val">{p.x}</span>
      </div>
      <div className="tt-row">
        <span className="tt-name">{labelOf(sy)}</span>
        <span className="tt-val">{p.y}</span>
      </div>
      <div className="tt-row">
        <span className="tt-name">{p.occ}</span>
        <span className="tt-val">{p.age} th</span>
      </div>
    </div>
  )
}

const fmtTick = (v) => (Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}k` : Number.isInteger(v) ? v : v.toFixed(1))

const SPREAD = { sleepDuration: 0.05, quality: 0.18, stress: 0.18, steps: 120, activity: 1.5, heartRate: 0.3, age: 0.3, systolic: 0.6, diastolic: 0.6, sleepEfficiency: 0.5, activityIndex: 0.6 }
function jit(i, seed, key) {
  const s = Math.sin((i + 1) * 12.9898 * seed + seed * 78.233) * 43758.5453
  return (s - Math.floor(s) - 0.5) * 2 * (SPREAD[key] ?? 0)
}
