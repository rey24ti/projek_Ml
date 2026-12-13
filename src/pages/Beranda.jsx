import { useMemo } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import data from '../data/dashboard.json'
import { KELAS, WARNA, BMI_ORDER } from '../lib/constants'
import { PageHeader, Card, Kpi, Legend, ChartTooltip } from '../components/ui'
import { pct } from '../lib/stats'

export default function Beranda({ go }) {
  const rows = data.rows
  const m = data.model.metrics

  const dist = useMemo(
    () => KELAS.map((k) => ({ name: k, value: rows.filter((r) => r.disorder === k).length })),
    [rows]
  )
  const perBmi = useMemo(
    () =>
      BMI_ORDER.map((b) => {
        const o = { bmi: b }
        KELAS.forEach((k) => (o[k] = rows.filter((r) => r.bmi === b && r.disorder === k).length))
        return o
      }),
    [rows]
  )
  const gangguan = rows.filter((r) => r.disorder !== 'None').length / rows.length

  return (
    <>
      <PageHeader
        eyebrow="Individual Project · Machine Learning"
        title="Dashboard Klasifikasi Gangguan Tidur"
        desc="Hasil analisis dataset Sleep Health and Lifestyle dan model Random Forest untuk memprediksi gangguan tidur: None, Insomnia, atau Sleep Apnea."
        right={
          <button className="btn primary" onClick={() => go('prediksi')}>
            Coba Prediksi →
          </button>
        }
      />

      <div className="kpi-grid">
        <Kpi label="Jumlah Data" value={`${rows.length}`} hint="orang (baris dataset)" />
        <Kpi label="Fitur Model" value={data.prep.featuresModel} hint="12 asli + 5 hasil feature engineering" />
        <Kpi label="Punya Gangguan Tidur" value={pct(gangguan)} hint="Insomnia + Sleep Apnea" />
        <Kpi label="Akurasi Model" value={pct(m.accuracy, 2)} hint={`F1 macro ${m.f1.toFixed(4)} · ${data.model.testSize} data uji`} />
      </div>

      <div className="grid-2">
        <Card title="Distribusi Sleep Disorder" subtitle="Jumlah orang per kelas target">
          <div className="donut-row">
            <div className="donut">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={dist} dataKey="value" nameKey="name" innerRadius={68} outerRadius={104} paddingAngle={1.5} stroke="var(--surface)" strokeWidth={2}>
                    {dist.map((d) => (
                      <Cell key={d.name} fill={WARNA[d.name]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip formatter={(v) => `${v} orang`} title="Sleep Disorder" />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <b>{rows.length}</b>
                <span>orang</span>
              </div>
            </div>
            <ul className="donut-list">
              {dist.map((d) => (
                <li key={d.name}>
                  <span className="swatch lg" style={{ background: WARNA[d.name] }} />
                  <div>
                    <div className="dl-name">{d.name}</div>
                    <div className="dl-val">
                      {d.value} <span className="muted">· {pct(d.value / rows.length)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card title="Sleep Disorder per BMI Category" subtitle="Setelah 'Normal Weight' digabung ke 'Normal'" action={<Legend />}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={perBmi} barGap={2} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--grid)" />
              <XAxis dataKey="bmi" tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-2)', fontSize: 12 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-3)', fontSize: 12 }} />
              <Tooltip cursor={{ fill: 'var(--hover)' }} content={<ChartTooltip formatter={(v) => `${v} orang`} />} />
              {KELAS.map((k) => (
                <Bar key={k} dataKey={k} name={k} fill={WARNA[k]} radius={[4, 4, 0, 0]} maxBarSize={36} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid-3">
        <InsightCard
          title="BMI & tekanan darah paling berpengaruh"
          text="Systolic, Diastolic, Activity Index, dan BMI Category menjadi fitur teratas pada feature importance Random Forest."
        />
        <InsightCard
          title="Obese & Overweight rawan gangguan"
          text="Tidak ada orang Obese yang bebas gangguan tidur; ~87% Overweight punya Insomnia atau Sleep Apnea."
        />
        <InsightCard
          title="Waspadai baris kembar"
          text={`${data.prep.twinRowsNoId} baris identik (tanpa Person ID). Dengan data unik saja, akurasi turun ke ~70–74%.`}
        />
      </div>

      <Card title="Contoh Data Mentah" subtitle="10 baris pertama Sleep_health_and_lifestyle_dataset.csv">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                {Object.keys(data.rawSample[0]).map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rawSample.map((r, i) => (
                <tr key={i}>
                  {Object.entries(r).map(([c, v]) => (
                    <td key={c} className={typeof v === 'number' ? 'num' : ''}>
                      {String(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

function InsightCard({ title, text }) {
  return (
    <div className="insight">
      <h4>{title}</h4>
      <p>{text}</p>
    </div>
  )
}
