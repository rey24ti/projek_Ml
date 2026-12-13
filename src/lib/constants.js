// Warna kelas mengikuti urutan palet kategorikal (biru, oranye, aqua)
export const KELAS = ['None', 'Insomnia', 'Sleep Apnea']
export const WARNA = {
  None: '#257de0',
  Insomnia: '#f47230',
  'Sleep Apnea': '#00b894',
}
export const LABEL_KELAS = {
  None: 'None',
  Insomnia: 'Insomnia',
  'Sleep Apnea': 'Sleep Apnea',
}
export const BMI_ORDER = ['Normal', 'Overweight', 'Obese']

// Fitur numerik yang bisa dipilih di halaman Eksplorasi
export const NUM_OPSI = [
  { key: 'sleepDuration', label: 'Sleep Duration', unit: 'jam' },
  { key: 'quality', label: 'Quality of Sleep', unit: '/10' },
  { key: 'activity', label: 'Physical Activity Level', unit: 'menit' },
  { key: 'stress', label: 'Stress Level', unit: '/10' },
  { key: 'heartRate', label: 'Heart Rate', unit: 'bpm' },
  { key: 'steps', label: 'Daily Steps', unit: 'langkah' },
  { key: 'age', label: 'Age', unit: 'tahun' },
  { key: 'systolic', label: 'Systolic', unit: 'mmHg' },
  { key: 'diastolic', label: 'Diastolic', unit: 'mmHg' },
  { key: 'sleepEfficiency', label: 'Sleep Efficiency', unit: '' },
  { key: 'activityIndex', label: 'Activity Index', unit: '' },
]
export const labelOf = (key) => NUM_OPSI.find((o) => o.key === key)?.label ?? key
