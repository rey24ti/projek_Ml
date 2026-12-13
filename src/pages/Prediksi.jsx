import { useState } from 'react'
import data from '../data/dashboard.json'
import { KELAS, WARNA, BMI_ORDER } from '../lib/constants'
import { predict, jumlahPohon } from '../lib/predict'
import { PageHeader, Card } from '../components/ui'

const OCCS = [...new Set(data.rows.map((r) => r.occupation))].sort()

const DEFAULT = {
  Gender: 'Male',
  Age: 35,
  Occupation: OCCS[0],
  'BMI Category': 'Normal',
  'Sleep Duration': 7.0,
  'Quality of Sleep': 7,
  'Stress Level': 5,
  'Physical Activity Level': 60,
  'Daily Steps': 7000,
  Systolic: 120,
  Diastolic: 80,
  'Heart Rate': 70,
}

// Contoh profil diambil dari pola data (bukan data asli seseorang)
const CONTOH = {
  Sehat: { ...DEFAULT, Gender: 'Female', Age: 30, Occupation: 'Doctor', 'Sleep Duration': 7.8, 'Quality of Sleep': 8, 'Stress Level': 4, 'Physical Activity Level': 75, 'Daily Steps': 8000, Systolic: 120, Diastolic: 80, 'Heart Rate': 68 },
  'Profil Insomnia': { ...DEFAULT, Gender: 'Male', Age: 44, Occupation: 'Salesperson', 'BMI Category': 'Overweight', 'Sleep Duration': 6.4, 'Quality of Sleep': 6, 'Stress Level': 7, 'Physical Activity Level': 45, 'Daily Steps': 6000, Systolic: 130, Diastolic: 85, 'Heart Rate': 72 },
  'Profil Sleep Apnea': { ...DEFAULT, Gender: 'Female', Age: 55, Occupation: 'Nurse', 'BMI Category': 'Overweight', 'Sleep Duration': 8.1, 'Quality of Sleep': 9, 'Stress Level': 3, 'Physical Activity Level': 75, 'Daily Steps': 7000, Systolic: 140, Diastolic: 95, 'Heart Rate': 68 },
}

const PESAN = {
  None: { judul: 'Tidak terindikasi gangguan tidur', icon: '✓' },
  Insomnia: { judul: 'Terindikasi Insomnia', icon: '!' },
  'Sleep Apnea': { judul: 'Terindikasi Sleep Apnea', icon: '!' },
}

export default function Prediksi() {
  const [f, setF] = useState(DEFAULT)
  const [hasil, setHasil] = useState(null)
  const [err, setErr] = useState('')

  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))

  const submit = (e) => {
    e.preventDefault()
    if (f.Diastolic >= f.Systolic) {
      setErr('Tekanan diastolik harus lebih kecil dari sistolik.')
      setHasil(null)
      return
    }
    setErr('')
    setHasil(predict(f))
  }

  return (
    <>
      <PageHeader
        eyebrow="Inference"
        title="Prediksi Gangguan Tidur"
        desc={`Isi data lalu klik Prediksi. Model Random Forest (${jumlahPohon} pohon) berjalan langsung di browser — hasilnya sama dengan predict_proba() di sklearn.`}
      />

      <div className="presets">
        <span className="muted">Isi contoh:</span>
        {Object.keys(CONTOH).map((k) => (
          <button key={k} className="chip" type="button" onClick={() => { setF(CONTOH[k]); setHasil(null) }}>
            {k}
          </button>
        ))}
        <button className="chip" type="button" onClick={() => { setF(DEFAULT); setHasil(null) }}>
          Reset
        </button>
      </div>

      <form onSubmit={submit} className="predict-layout">
        <div className="form-cols">
          <Card title="Data Diri">
            <Field label="Gender">
              <div className="seg full">
                {['Male', 'Female'].map((g) => (
                  <button type="button" key={g} className={f.Gender === g ? 'on' : ''} onClick={() => set('Gender', g)}>
                    {g}
                  </button>
                ))}
              </div>
            </Field>
            <Num label="Usia" unit="tahun" k="Age" f={f} set={set} min={18} max={80} />
            <Field label="Pekerjaan">
              <select className="input" value={f.Occupation} onChange={(e) => set('Occupation', e.target.value)}>
                {OCCS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="BMI Category">
              <div className="seg full">
                {BMI_ORDER.map((b) => (
                  <button type="button" key={b} className={f['BMI Category'] === b ? 'on' : ''} onClick={() => set('BMI Category', b)}>
                    {b}
                  </button>
                ))}
              </div>
            </Field>
          </Card>

          <Card title="Pola Tidur & Gaya Hidup">
            <Slider label="Durasi Tidur" unit="jam" k="Sleep Duration" f={f} set={set} min={4} max={10} step={0.1} />
            <Slider label="Kualitas Tidur" unit="/10" k="Quality of Sleep" f={f} set={set} min={1} max={10} />
            <Slider label="Tingkat Stres" unit="/10" k="Stress Level" f={f} set={set} min={1} max={10} />
            <Slider label="Aktivitas Fisik" unit="menit/hari" k="Physical Activity Level" f={f} set={set} min={0} max={120} />
            <Num label="Langkah per Hari" unit="langkah" k="Daily Steps" f={f} set={set} min={1000} max={20000} step={500} />
          </Card>

          <Card title="Kesehatan">
            <Num label="Tekanan Darah Sistolik" unit="mmHg" k="Systolic" f={f} set={set} min={90} max={180} />
            <Num label="Tekanan Darah Diastolik" unit="mmHg" k="Diastolic" f={f} set={set} min={60} max={120} />
            <Num label="Detak Jantung" unit="bpm" k="Heart Rate" f={f} set={set} min={50} max={110} />
            <p className="note">Detak jantung di-capping ke rentang 62–78 bpm seperti saat preprocessing.</p>
            <button className="btn primary block" type="submit">
              Prediksi
            </button>
            {err && <div className="callout danger">{err}</div>}
          </Card>
        </div>

        <Result hasil={hasil} />
      </form>
    </>
  )
}

function Result({ hasil }) {
  if (!hasil)
    return (
      <Card className="result empty-result">
        <div className="placeholder">
          <div className="ph-icon">◔</div>
          <p>Hasil prediksi akan muncul di sini.</p>
        </div>
      </Card>
    )
  const { kelas, proba, fitur } = hasil
  const p = PESAN[kelas]
  return (
    <Card className="result">
      <div className="result-hero" style={{ '--c': WARNA[kelas] }}>
        <div className="rh-icon">{p.icon}</div>
        <div>
          <div className="rh-label">Hasil prediksi</div>
          <div className="rh-title">{p.judul}</div>
          <div className="rh-conf">
            Keyakinan model <b>{(proba[kelas] * 100).toFixed(1)}%</b>
          </div>
        </div>
      </div>

      <h4 className="sub-h">Probabilitas per kelas</h4>
      <div className="proba">
        {KELAS.map((k) => (
          <div key={k} className="proba-row">
            <span className="proba-name">
              <span className="swatch" style={{ background: WARNA[k] }} />
              {k}
            </span>
            <div className="proba-track">
              <div className="proba-fill" style={{ width: `${proba[k] * 100}%`, background: WARNA[k] }} />
            </div>
            <span className="proba-val">{(proba[k] * 100).toFixed(1)}%</span>
          </div>
        ))}
      </div>

      <details className="details">
        <summary>Lihat fitur yang dikirim ke model</summary>
        <table className="table compact">
          <tbody>
            {Object.entries(fitur).map(([k, v]) => (
              <tr key={k}>
                <td>{k}</td>
                <td className="num">{String(v)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <p className="note">Hasil ini hanya prediksi model untuk keperluan akademik, bukan diagnosis medis.</p>
    </Card>
  )
}

function Field({ label, children }) {
  return (
    <div className="field">
      <label className="flabel">{label}</label>
      {children}
    </div>
  )
}

function Num({ label, unit, k, f, set, min, max, step = 1 }) {
  return (
    <Field label={label}>
      <div className="input-unit">
        <input
          className="input"
          type="number"
          value={f[k]}
          min={min}
          max={max}
          step={step}
          onChange={(e) => set(k, e.target.value === '' ? '' : Number(e.target.value))}
          onBlur={() => set(k, Math.min(max, Math.max(min, Number(f[k]) || min)))}
        />
        <span>{unit}</span>
      </div>
    </Field>
  )
}

function Slider({ label, unit, k, f, set, min, max, step = 1 }) {
  return (
    <div className="field">
      <label className="flabel">
        {label}
        <b>
          {step < 1 ? Number(f[k]).toFixed(1) : f[k]} {unit}
        </b>
      </label>
      <input type="range" className="slider" min={min} max={max} step={step} value={f[k]} onChange={(e) => set(k, Number(e.target.value))} />
    </div>
  )
}
