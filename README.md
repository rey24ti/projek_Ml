# SleepSense — Dashboard Klasifikasi Gangguan Tidur (React)

Versi React dari dashboard Streamlit di `ProjekFinal_ML.ipynb`.
Dataset: **Sleep Health and Lifestyle** · Model: **Random Forest (Tuned)**.

## Halaman
| Menu | Isi |
|---|---|
| Beranda | KPI, distribusi Sleep Disorder, Sleep Disorder per BMI, insight, contoh data mentah |
| Eksplorasi Data | Filter (Gender, BMI, Occupation, usia), boxplot, scatter, proporsi per pekerjaan, matriks korelasi |
| Preprocessing | 7 tahap data preparation, tabel outlier IQR, rumus feature engineering |
| Performa Model | Accuracy/Precision/Recall/F1/ROC-AUC, confusion matrix, kurva ROC, metrik per kelas, feature importance (MDI & permutation), perbandingan ID3/C4.5/RF, CV 5-fold, data salah prediksi |
| Prediksi | Form input → prediksi Random Forest langsung di browser + probabilitas per kelas |

Prediksi **tidak butuh server Python**: 100 pohon Random Forest diekspor ke `src/data/model.json`,
lalu `src/lib/predict.js` menelusuri tiap pohon dan merata-ratakan probabilitasnya
(sama seperti `predict_proba()` sklearn; sudah dicek identik untuk 374 baris data).

## Menjalankan
Butuh Node.js 18+.

```bash
npm install
npm run dev        # buka http://localhost:5173
npm run build      # hasil di folder dist/ (siap upload ke Netlify / Vercel / GitHub Pages)
```

## Memakai model .pkl kamu sendiri (opsional)
Data JSON di `src/data/` sudah dibuat dari pipeline notebook (scikit-learn 1.6.1, sama dengan Colab).
Kalau kamu melatih ulang model, perbarui JSON-nya:

```bash
pip install scikit-learn pandas joblib
python scripts/export_dashboard.py data/Sleep_health_and_lifestyle_dataset.csv model_rf_sleep.pkl
```

Kalau `model_rf_sleep.pkl` tidak ada, skrip melatih ulang Random Forest dengan parameter terbaik
GridSearchCV (n_estimators=100, max_depth=6, min_samples_split=2, min_samples_leaf=1, class_weight='balanced').

## Struktur
```
src/
  App.jsx              sidebar + navigasi (hash: #beranda, #prediksi, ...)
  pages/               Beranda, Eksplorasi, Preprocessing, Performa, Prediksi
  components/          ui.jsx (card, KPI, legend), charts.jsx (boxplot, heatmap, confusion matrix)
  lib/predict.js       feature engineering + inferensi Random Forest
  data/                dashboard.json (data + metrik), model.json (pohon RF)
scripts/export_dashboard.py   ekspor dari CSV + .pkl ke JSON
```

> Hasil prediksi hanya untuk keperluan akademik, bukan diagnosis medis.
