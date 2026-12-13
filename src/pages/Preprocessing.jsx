import data from '../data/dashboard.json'
import { PageHeader, Card } from '../components/ui'

const p = data.prep

const STEPS = [
  {
    no: '01',
    title: 'Missing Value',
    stat: `${p.missingSleepDisorder} NaN`,
    text: 'NaN di kolom Sleep Disorder bukan data hilang — pandas membaca teks "None" sebagai NaN. Diisi kembali dengan "None" (tidak punya gangguan tidur).',
  },
  {
    no: '02',
    title: 'Duplikasi',
    stat: `${p.duplicatesFull} duplikat`,
    text: `Person ID unik sehingga tidak ada baris yang dihapus. Kolom Person ID dibuang karena hanya identifier. Catatan: ada ${p.twinRowsNoId} baris kembar jika Person ID diabaikan.`,
  },
  {
    no: '03',
    title: 'Outlier (IQR)',
    stat: '15 outlier',
    text: `Hanya Heart Rate yang punya outlier (nilai 80–${p.hrMaxBefore} bpm). Ditangani dengan capping ke batas IQR [62, 78], bukan dihapus.`,
  },
  {
    no: '04',
    title: 'Inkonsistensi Kategori',
    stat: `${p.bmiNormalWeight} baris`,
    text: 'Kategori BMI "Normal Weight" digabung ke "Normal" sehingga BMI tersisa 3 kategori: Normal, Overweight, Obese.',
  },
  {
    no: '05',
    title: 'Transformasi',
    stat: '126/83 → 2 kolom',
    text: 'Blood Pressure (teks) dipecah menjadi Systolic & Diastolic. Gender, Occupation, dan BMI di-one-hot encoding di dalam Pipeline.',
  },
  {
    no: '06',
    title: 'Feature Engineering',
    stat: '+5 fitur',
    text: 'BP Category, Pulse Pressure, Sleep Efficiency (durasi × kualitas), Stress Sleep Ratio, dan Activity Index (aktivitas + langkah, skala 0–100).',
  },
  {
    no: '07',
    title: 'Split Data',
    stat: `${p.train} / ${p.test}`,
    text: 'train_test_split 80:20, stratify=y, random_state=42 — proporsi kelas di data latih dan uji tetap sama (±58% None, 21% Insomnia, 21% Sleep Apnea).',
  },
]

const FITUR_BARU = [
  ['BP Category', '0 = Normal, 1 = Hipertensi tahap 1 (≥130/80), 2 = Hipertensi tahap 2 (≥140/90)'],
  ['Pulse Pressure', 'Systolic − Diastolic'],
  ['Sleep Efficiency', 'Sleep Duration × Quality of Sleep'],
  ['Stress Sleep Ratio', 'Stress Level ÷ (Sleep Duration + 1)'],
  ['Activity Index', 'Physical Activity / 90 × 50 + Daily Steps / 10.000 × 50'],
]

export default function Preprocessing() {
  return (
    <>
      <PageHeader eyebrow="Data Preparation" title="Alur Preprocessing Data" desc="Ringkasan tahapan dari dataset mentah sampai siap dipakai model, sesuai notebook ProjekFinal_ML." />

      <div className="flow-top">
        <div className="flow-box">
          <span>Dataset mentah</span>
          <b>{p.rows} × {p.cols}</b>
        </div>
        <div className="flow-arrow">→</div>
        <div className="flow-box">
          <span>Siap model</span>
          <b>{p.rows} × {p.featuresModel + 1}</b>
        </div>
        <div className="flow-arrow">→</div>
        <div className="flow-box accent">
          <span>Train / Test</span>
          <b>{p.train} / {p.test}</b>
        </div>
      </div>

      <div className="steps">
        {STEPS.map((s) => (
          <div key={s.no} className="step">
            <div className="step-no">{s.no}</div>
            <div className="step-body">
              <div className="step-head">
                <h4>{s.title}</h4>
                <span className="step-stat">{s.stat}</span>
              </div>
              <p>{s.text}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <Card title="Deteksi Outlier (Metode IQR)" subtitle="Batas = Q1 − 1.5·IQR dan Q3 + 1.5·IQR">
          <table className="table compact">
            <thead>
              <tr>
                <th>Fitur</th>
                <th className="num">Batas bawah</th>
                <th className="num">Batas atas</th>
                <th className="num">Outlier</th>
              </tr>
            </thead>
            <tbody>
              {p.outliers.map((o) => (
                <tr key={o.fitur} className={o.n ? 'row-hl' : ''}>
                  <td>{o.fitur}</td>
                  <td className="num">{o.lower}</td>
                  <td className="num">{o.upper}</td>
                  <td className="num">{o.n ? <b>{o.n}</b> : 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Fitur Hasil Feature Engineering" subtitle="Dihitung otomatis juga di halaman Prediksi">
          <table className="table compact">
            <thead>
              <tr>
                <th>Fitur</th>
                <th>Rumus</th>
              </tr>
            </thead>
            <tbody>
              {FITUR_BARU.map(([a, b]) => (
                <tr key={a}>
                  <td>
                    <b>{a}</b>
                  </td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  )
}
