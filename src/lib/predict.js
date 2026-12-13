import model from '../data/model.json'

// Batas IQR Heart Rate dari tahap Data Cleaning (capping)
const HR_LOW = 62
const HR_UP = 78

function kategoriBP(sys, dia) {
  if (sys >= 140 || dia >= 90) return 2
  if (sys >= 130 || dia >= 80) return 1
  return 0
}

const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d

// Sama dengan fungsi tambah_fitur() di notebook / app.py
export function tambahFitur(inp) {
  const d = { ...inp }
  d['Heart Rate'] = Math.min(Math.max(d['Heart Rate'], HR_LOW), HR_UP)
  d['BP Category'] = kategoriBP(d.Systolic, d.Diastolic)
  d['Pulse Pressure'] = d.Systolic - d.Diastolic
  d['Sleep Efficiency'] = round(d['Sleep Duration'] * d['Quality of Sleep'], 2)
  d['Stress Sleep Ratio'] = round(d['Stress Level'] / (d['Sleep Duration'] + 1), 3)
  d['Activity Index'] = round((d['Physical Activity Level'] / 90) * 50 + (d['Daily Steps'] / 10000) * 50, 2)
  return d
}

// Meniru ColumnTransformer: [fitur numerik (imputasi median)] + [one-hot fitur kategorik]
function toVector(row) {
  const v = model.numFeatures.map((f, i) => {
    const x = row[f]
    const val = x === undefined || x === null || Number.isNaN(x) ? model.numMedians[i] : Number(x)
    return Math.fround(val) // sklearn membandingkan dalam float32
  })
  model.catFeatures.forEach((f, i) => {
    model.categories[i].forEach((c) => v.push(String(row[f]) === c ? 1 : 0))
  })
  return v
}

// predict_proba Random Forest = rata-rata proporsi kelas di daun tiap pohon
export function predictProba(row) {
  const x = toVector(row)
  const total = new Array(model.classes.length).fill(0)
  for (const t of model.trees) {
    let n = 0
    while (t.l[n] !== -1) {
      n = x[t.f[n]] <= t.t[n] ? t.l[n] : t.r[n]
    }
    t.v[n].forEach((p, k) => (total[k] += p))
  }
  const proba = {}
  model.classes.forEach((c, k) => (proba[c] = total[k] / model.trees.length))
  return proba
}

export function predict(input) {
  const fitur = tambahFitur(input)
  const proba = predictProba(fitur)
  const kelas = Object.entries(proba).sort((a, b) => b[1] - a[1])[0][0]
  return { kelas, proba, fitur }
}

export const jumlahPohon = model.trees.length
