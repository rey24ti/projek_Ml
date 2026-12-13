import { useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, ReferenceLine, Cell, ErrorBar,
} from 'recharts'
import data from '../data/dashboard.json'
import { WARNA } from '../lib/constants'
import { PageHeader, Card, Kpi, Legend, ChartTooltip, Badge } from '../components/ui'
import { ConfusionMatrix } from '../components/charts'

const M = data.model
const metricRows = [
  ['Accuracy', 'accuracy'],
  ['Precision (macro)', 'precision'],
  ['Recall (macro)', 'recall'],
  ['F1-score (macro)', 'f1'],
]
const SERIES = { accuracy: '#257de0', precision: '#f47230', recall: '#00b894', f1: '#f2a600' }

export default function Performa() {
  const [cmMode, setCmMode] = useState('count')
  const [impMode, setImpMode] = useState('mdi')
  const best = M.comparison[0]

  const rocData = []
  M.roc.forEach((c) => c.points.forEach((p) => rocData.push({ ...p, kelas: c.kelas })))

  const cvMean = (k) => M.cv.reduce((a, f) => a + f[k], 0) / M.cv.length

  return (
    <>
      <PageHeader
        eyebrow="Evaluasi Model"
        title="Performa Model Random Forest"
        desc={`Model terbaik: ${M.nama}. Dievaluasi pada ${M.testSize} data uji (20% data, stratified, random_state=42).`}
      />

      <div className="kpi-grid five">
        <Kpi label="Accuracy" value={M.metrics.accuracy.toFixed(4)} hint={`baseline ${M.baseline.accuracy.toFixed(4)}`} />
        <Kpi label="Precision" value={M.metrics.precision.toFixed(4)} hint="macro average" />
        <Kpi label="Recall" value={M.metrics.recall.toFixed(4)} hint="macro average" />
        <Kpi label="F1-score" value={M.metrics.f1.toFixed(4)} hint={`baseline ${M.baseline.f1.toFixed(4)}`} />
        <Kpi label="ROC-AUC" value={M.metrics.rocAuc.toFixed(4)} hint="One-vs-Rest" />
      </div>

      <div className="params">
        <span className="muted">Hyperparameter hasil GridSearchCV:</span>
        {Object.entries(M.params).map(([k, v]) => (
          <code key={k}>
            {k}={String(v)}
          </code>
        ))}
      </div>

      <div className="grid-2">
        <Card
          title="Confusion Matrix"
          subtitle={`Hanya ${M.misclassified.length} dari ${M.testSize} data uji yang salah prediksi`}
          action={
            <div className="seg">
              <button className={cmMode === 'count' ? 'on' : ''} onClick={() => setCmMode('count')}>
                Jumlah
              </button>
              <button className={cmMode === 'pct' ? 'on' : ''} onClick={() => setCmMode('pct')}>
                Persen
              </button>
            </div>
          }
        >
          <ConfusionMatrix labels={M.labels} matrix={M.confusion} mode={cmMode} />
        </Card>

        <Card title="Kurva ROC (One-vs-Rest)" subtitle="Garis putus-putus = tebakan acak">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart margin={{ top: 8, right: 12, bottom: 18, left: -8 }}>
              <CartesianGrid stroke="var(--grid)" />
              <XAxis type="number" dataKey="fpr" domain={[0, 1]} tickCount={6} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-3)', fontSize: 12 }} label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -10, fill: 'var(--ink-2)', fontSize: 12 }} />
              <YAxis type="number" domain={[0, 1]} tickCount={6} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-3)', fontSize: 12 }} />
              <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="var(--ink-3)" strokeDasharray="4 4" />
              <Tooltip content={<ChartTooltip title="ROC" formatter={(v) => `TPR ${Number(v).toFixed(3)}`} />} />
              {[...M.roc].sort((a, b) => (a.kelas === 'None' ? -1 : b.kelas === 'None' ? 1 : 0)).map((c) => (
                <Line key={c.kelas} data={c.points} dataKey="tpr" name={`${c.kelas} (AUC ${c.auc.toFixed(3)})`} stroke={WARNA[c.kelas]} strokeWidth={2} dot={false} type="stepAfter" isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
          <div className="legend">
            {[...M.roc].sort((a, b) => (a.kelas === 'None' ? -1 : b.kelas === 'None' ? 1 : 0)).map((c) => (
              <span key={c.kelas} className="legend-item">
                <span className="swatch" style={{ background: WARNA[c.kelas] }} />
                {c.kelas} · AUC {c.auc.toFixed(3)}
              </span>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid-2">
        <Card title="Metrik per Kelas" subtitle="Precision, recall, dan F1 tiap kelas target">
          <table className="table">
            <thead>
              <tr>
                <th>Kelas</th>
                <th className="num">Precision</th>
                <th className="num">Recall</th>
                <th className="num">F1-score</th>
                <th className="num">Data uji</th>
              </tr>
            </thead>
            <tbody>
              {M.perClass.map((c) => (
                <tr key={c.kelas}>
                  <td>
                    <Badge kelas={c.kelas} />
                  </td>
                  {['precision', 'recall', 'f1'].map((k) => (
                    <td key={k} className="num">
                      <div className="meter">
                        <div style={{ width: `${c[k] * 100}%`, background: WARNA[c.kelas] }} />
                      </div>
                      {c[k].toFixed(4)}
                    </td>
                  ))}
                  <td className="num">{c.support}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="vs">
            <div>
              <span className="muted">Baseline (selalu tebak "None")</span>
              <b>F1 {M.baseline.f1.toFixed(4)}</b>
            </div>
            <div className="vs-arrow">→</div>
            <div className="good">
              <span className="muted">Random Forest (Tuned)</span>
              <b>F1 {M.metrics.f1.toFixed(4)}</b>
            </div>
          </div>
        </Card>

        <Card
          title={impMode === 'mdi' ? '15 Fitur Terpenting (MDI)' : 'Permutation Importance'}
          subtitle={impMode === 'mdi' ? 'Mean Decrease in Impurity dari Random Forest' : 'Penurunan F1 saat satu fitur diacak (20 kali)'}
          action={
            <div className="seg">
              <button className={impMode === 'mdi' ? 'on' : ''} onClick={() => setImpMode('mdi')}>
                MDI
              </button>
              <button className={impMode === 'perm' ? 'on' : ''} onClick={() => setImpMode('perm')}>
                Permutation
              </button>
            </div>
          }
        >
          {impMode === 'mdi' ? (
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={M.importance} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }}>
                <CartesianGrid horizontal={false} stroke="var(--grid)" />
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-3)', fontSize: 11 }} />
                <YAxis type="category" dataKey="fitur" width={185} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-2)', fontSize: 12 }} interval={0} />
                <Tooltip cursor={{ fill: 'var(--hover)' }} content={<ChartTooltip formatter={(v) => Number(v).toFixed(4)} />} />
                <Bar dataKey="nilai" name="Importance" radius={[0, 4, 4, 0]} maxBarSize={16} label={{ position: 'right', fill: 'var(--ink-2)', fontSize: 11, formatter: (v) => v.toFixed(3) }}>
                  {M.importance.map((d, i) => (
                    <Cell key={d.fitur} fill={i < 5 ? '#257de0' : '#9dc8f7'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={M.permutation} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }}>
                <CartesianGrid horizontal={false} stroke="var(--grid)" />
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-3)', fontSize: 11 }} />
                <YAxis type="category" dataKey="fitur" width={185} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-2)', fontSize: 12 }} interval={0} />
                <ReferenceLine x={0} stroke="var(--ink-3)" />
                <Tooltip cursor={{ fill: 'var(--hover)' }} content={<ChartTooltip formatter={(v, p) => `${Number(v).toFixed(4)} ± ${p.payload.std.toFixed(4)}`} />} />
                <Bar dataKey="mean" name="Penurunan F1" maxBarSize={14} radius={[0, 4, 4, 0]}>
                  {M.permutation.map((d) => (
                    <Cell key={d.fitur} fill={d.mean > 0 ? '#f47230' : '#c9c9c9'} />
                  ))}
                  <ErrorBar dataKey="std" width={4} strokeWidth={1} stroke="var(--ink-3)" direction="x" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <Card
        title="Perbandingan Algoritma"
        subtitle="ID3 & C4.5 (implementasi sendiri) vs Random Forest, sebelum & sesudah tuning — diurutkan dari F1 tertinggi"
        action={
          <div className="legend">
            {metricRows.map(([l, k]) => (
              <span key={k} className="legend-item">
                <span className="swatch" style={{ background: SERIES[k] }} />
                {l.replace(' (macro)', '')}
              </span>
            ))}
          </div>
        }
      >
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={M.comparison} barGap={2} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="model" tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-2)', fontSize: 11 }} interval={0} />
            <YAxis domain={[0.85, 1]} ticks={[0.85, 0.9, 0.95, 1]} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-3)', fontSize: 12 }} allowDataOverflow />
            <Tooltip cursor={{ fill: 'var(--hover)' }} content={<ChartTooltip formatter={(v) => Number(v).toFixed(4)} />} />
            {metricRows.map(([l, k]) => (
              <Bar key={k} dataKey={k} name={l} fill={SERIES[k]} radius={[4, 4, 0, 0]} maxBarSize={22} />
            ))}
          </BarChart>
        </ResponsiveContainer>
        <p className="note">Sumbu Y dimulai dari 0.85 agar selisih antar model terlihat. Pemenang: <b>{best.model}</b> (F1 {best.f1.toFixed(4)}).</p>
      </Card>

      <div className="grid-2">
        <Card title="Cross-Validation 5-Fold" subtitle={`Rata-rata F1 validasi ${cvMean('valF1').toFixed(4)} · train ${cvMean('trainF1').toFixed(4)}`}>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={M.cv} margin={{ top: 10, right: 16, bottom: 0, left: -10 }}>
              <CartesianGrid stroke="var(--grid)" vertical={false} />
              <XAxis dataKey="fold" tickFormatter={(v) => `Fold ${v}`} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-2)', fontSize: 12 }} padding={{ left: 16, right: 16 }} />
              <YAxis domain={[0.75, 1]} ticks={[0.75, 0.8, 0.85, 0.9, 0.95, 1]} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-3)', fontSize: 12 }} />
              <Tooltip content={<ChartTooltip formatter={(v) => Number(v).toFixed(4)} />} labelFormatter={(v) => `Fold ${v}`} />
              <Line dataKey="trainF1" name="Train F1" stroke="#257de0" strokeWidth={2} dot={{ r: 4 }} />
              <Line dataKey="valF1" name="Val F1" stroke="#f47230" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
          <div className="legend">
            <span className="legend-item"><span className="swatch" style={{ background: '#257de0' }} />Train F1</span>
            <span className="legend-item"><span className="swatch" style={{ background: '#f47230' }} />Validasi F1</span>
          </div>
        </Card>

        <Card title="Model Awal (Eksperimen Pertama)" subtitle="Fitur hasil one-hot manual + StandardScaler">
          <table className="table">
            <thead>
              <tr>
                <th>Model</th>
                <th className="num">Accuracy</th>
                <th className="num">F1 (test)</th>
                <th className="num">CV F1</th>
              </tr>
            </thead>
            <tbody>
              {M.classic.map((c) => (
                <tr key={c.model}>
                  <td>{c.model}</td>
                  <td className="num">{c.accuracy.toFixed(4)}</td>
                  <td className="num">{c.f1.toFixed(4)}</td>
                  <td className="num">{c.cvF1.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="callout warn">
            <b>Eksperimen data unik.</b> Dataset punya {data.prep.twinRowsNoId} baris kembar yang bisa masuk ke data latih dan uji sekaligus. Saat dilatih ulang hanya dengan {M.uniqueExperiment.rows} baris unik, akurasi turun menjadi{' '}
            {M.uniqueExperiment.hasil.map((h, i) => (
              <span key={h.model}>
                {h.model} {(h.accuracy * 100).toFixed(1)}%{i < M.uniqueExperiment.hasil.length - 1 ? ', ' : '.'}
              </span>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Data Uji yang Salah Prediksi" subtitle="Semua kesalahan terjadi antara Insomnia dan Sleep Apnea">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                {['Gender', 'Age', 'Occupation', 'BMI', 'Sleep Dur.', 'Stress', 'Systolic', 'Diastolic', 'Aktual', 'Prediksi', 'Prob.'].map((h) => (
                  <th key={h} className={['Age', 'Sleep Dur.', 'Stress', 'Systolic', 'Diastolic', 'Prob.'].includes(h) ? 'num' : ''}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {M.misclassified.map((r, i) => (
                <tr key={i}>
                  <td>{r.Gender}</td>
                  <td className="num">{r.Age}</td>
                  <td>{r.Occupation}</td>
                  <td>{r['BMI Category']}</td>
                  <td className="num">{r['Sleep Duration']}</td>
                  <td className="num">{r['Stress Level']}</td>
                  <td className="num">{r.Systolic}</td>
                  <td className="num">{r.Diastolic}</td>
                  <td><Badge kelas={r.Aktual} /></td>
                  <td><Badge kelas={r.Prediksi} /></td>
                  <td className="num">{r.Prob.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
