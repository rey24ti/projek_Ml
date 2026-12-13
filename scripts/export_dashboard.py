"""
Ekspor data + model untuk dashboard React.

Cara pakai (di Colab / lokal, satu folder dengan CSV & model):
    python export_dashboard.py Sleep_health_and_lifestyle_dataset.csv model_rf_sleep.pkl

- Jika model_rf_sleep.pkl tidak ada, model dilatih ulang dengan parameter terbaik
  hasil GridSearchCV di notebook (n_estimators=100, max_depth=6, min_samples_split=2,
  min_samples_leaf=1, class_weight='balanced', random_state=42).
- Output: src/data/dashboard.json  (data + metrik)
          src/data/model.json      (Random Forest dalam format JSON untuk prediksi di browser)
"""
import json
import os
import sys

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.metrics import (accuracy_score, auc, confusion_matrix, f1_score,
                             precision_recall_fscore_support, precision_score,
                             recall_score, roc_auc_score, roc_curve)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, label_binarize

CSV = sys.argv[1] if len(sys.argv) > 1 else "Sleep_health_and_lifestyle_dataset.csv"
PKL = sys.argv[2] if len(sys.argv) > 2 else "model_rf_sleep.pkl"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data")
os.makedirs(OUT, exist_ok=True)

KELAS = ["None", "Insomnia", "Sleep Apnea"]


def r(x, n=4):
    return None if x is None or (isinstance(x, float) and np.isnan(x)) else round(float(x), n)


# ============ 1. LOAD & CLEANING (sama dengan notebook) ============
raw = pd.read_csv(CSV)
prep = {
    "rows": int(raw.shape[0]), "cols": int(raw.shape[1]),
    "missingSleepDisorder": int(raw["Sleep Disorder"].isna().sum()),
    "duplicatesFull": int(raw.duplicated().sum()),
    "twinRowsNoId": int(raw.drop(columns="Person ID").duplicated().sum()),
}

df = raw.copy()
df["Sleep Disorder"] = df["Sleep Disorder"].fillna("None")
df = df.drop(columns="Person ID")

num_cols = ["Age", "Sleep Duration", "Quality of Sleep", "Physical Activity Level",
            "Stress Level", "Heart Rate", "Daily Steps"]
outlier = []
for c in num_cols:
    q1, q3 = df[c].quantile(0.25), df[c].quantile(0.75)
    lo, up = q1 - 1.5 * (q3 - q1), q3 + 1.5 * (q3 - q1)
    outlier.append({"fitur": c, "lower": r(lo, 1), "upper": r(up, 1),
                    "n": int(((df[c] < lo) | (df[c] > up)).sum())})
prep["outliers"] = outlier
HR_LO, HR_UP = 62.0, 78.0
prep["hrMaxBefore"] = int(df["Heart Rate"].max())
df["Heart Rate"] = df["Heart Rate"].clip(HR_LO, HR_UP)
prep["bmiNormalWeight"] = int((df["BMI Category"] == "Normal Weight").sum())
df["BMI Category"] = df["BMI Category"].replace("Normal Weight", "Normal")

df[["Systolic", "Diastolic"]] = df["Blood Pressure"].str.split("/", expand=True).astype(int)
df = df.drop(columns="Blood Pressure")


def kategori_bp(s, d):
    if s >= 140 or d >= 90:
        return 2
    if s >= 130 or d >= 80:
        return 1
    return 0


df["BP Category"] = [kategori_bp(s, d) for s, d in zip(df["Systolic"], df["Diastolic"])]
df["Pulse Pressure"] = df["Systolic"] - df["Diastolic"]
df["Sleep Efficiency"] = (df["Sleep Duration"] * df["Quality of Sleep"]).round(2)
df["Stress Sleep Ratio"] = (df["Stress Level"] / (df["Sleep Duration"] + 1)).round(3)
df["Activity Index"] = (df["Physical Activity Level"] / 90 * 50 + df["Daily Steps"] / 10000 * 50).round(2)

target = "Sleep Disorder"
X = df.drop(columns=target)
y = df[target]
cat_cols = ["Gender", "Occupation", "BMI Category"]
num_cols_m = [c for c in X.columns if c not in cat_cols]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
prep["train"], prep["test"] = int(len(X_train)), int(len(X_test))
prep["featuresModel"] = int(X.shape[1])

# ============ 2. MODEL ============
if os.path.exists(PKL):
    model = joblib.load(PKL)
    sumber_model = PKL
else:
    pre = ColumnTransformer([
        ("num", Pipeline([("imputer", SimpleImputer(strategy="median"))]), num_cols_m),
        ("cat", Pipeline([("imputer", SimpleImputer(strategy="most_frequent")),
                          ("onehot", OneHotEncoder(handle_unknown="ignore"))]), cat_cols)])
    model = Pipeline([("preprocessor", pre),
                      ("classifier", RandomForestClassifier(
                          n_estimators=100, max_depth=6, min_samples_split=2, min_samples_leaf=1,
                          class_weight="balanced", random_state=42, n_jobs=-1))])
    model.fit(X_train, y_train)
    sumber_model = "dilatih ulang (parameter terbaik GridSearchCV)"
print("Model:", sumber_model)

kelas = list(model.classes_)
y_pred = model.predict(X_test)
y_proba = model.predict_proba(X_test)

dummy = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
y_dummy = dummy.predict(X_test)

metrics = {
    "accuracy": r(accuracy_score(y_test, y_pred)),
    "precision": r(precision_score(y_test, y_pred, average="macro")),
    "recall": r(recall_score(y_test, y_pred, average="macro")),
    "f1": r(f1_score(y_test, y_pred, average="macro")),
    "rocAuc": r(roc_auc_score(y_test, y_proba, multi_class="ovr", average="macro")),
}
baseline = {
    "accuracy": r(accuracy_score(y_test, y_dummy)),
    "precision": r(precision_score(y_test, y_dummy, average="macro", zero_division=0)),
    "recall": r(recall_score(y_test, y_dummy, average="macro", zero_division=0)),
    "f1": r(f1_score(y_test, y_dummy, average="macro", zero_division=0)),
}
p, rc, f, s = precision_recall_fscore_support(y_test, y_pred, labels=KELAS)
per_class = [{"kelas": k, "precision": r(p[i]), "recall": r(rc[i]), "f1": r(f[i]), "support": int(s[i])}
             for i, k in enumerate(KELAS)]
cm = confusion_matrix(y_test, y_pred, labels=KELAS).tolist()

y_bin = label_binarize(y_test, classes=kelas)
roc = []
for i, k in enumerate(kelas):
    fpr, tpr, _ = roc_curve(y_bin[:, i], y_proba[:, i])
    roc.append({"kelas": k, "auc": r(auc(fpr, tpr)),
                "points": [{"fpr": r(a), "tpr": r(b)} for a, b in zip(fpr, tpr)]})

skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
cv = cross_validate(model, X, y, cv=skf, scoring=["accuracy", "f1_macro"], return_train_score=True)
cv_folds = [{"fold": i + 1, "trainAcc": r(cv["train_accuracy"][i]), "valAcc": r(cv["test_accuracy"][i]),
             "trainF1": r(cv["train_f1_macro"][i]), "valF1": r(cv["test_f1_macro"][i])} for i in range(5)]

rf = model.named_steps["classifier"]
pre = model.named_steps["preprocessor"]
feat_names = [n.replace("num__", "").replace("cat__", "") for n in pre.get_feature_names_out()]
mdi = sorted(zip(feat_names, rf.feature_importances_), key=lambda t: -t[1])[:15]
importance = [{"fitur": n, "nilai": r(v)} for n, v in mdi]

perm = permutation_importance(model, X_test, y_test, scoring="f1_macro", n_repeats=20,
                              random_state=42, n_jobs=-1)
perm_imp = sorted([{"fitur": c, "mean": r(m), "std": r(sd)}
                   for c, m, sd in zip(X_test.columns, perm.importances_mean, perm.importances_std)],
                  key=lambda d: -d["mean"])

salah = X_test.copy()
salah["Aktual"] = y_test.values
salah["Prediksi"] = y_pred
salah["Prob"] = y_proba.max(axis=1).round(3)
salah = salah[salah["Aktual"] != salah["Prediksi"]]
misclassified = salah[["Gender", "Age", "Occupation", "BMI Category", "Sleep Duration", "Stress Level",
                       "Systolic", "Diastolic", "Aktual", "Prediksi", "Prob"]].to_dict("records")

# Hasil dari notebook (algoritma ID3 & C4.5 buatan sendiri, tidak diekspor ulang)
comparison = [
    {"model": "Random Forest (Tuned)", "accuracy": 0.9733, "precision": 0.9569, "recall": 0.9569, "f1": 0.9569},
    {"model": "C4.5 (Gain Ratio)", "accuracy": 0.9467, "precision": 0.9438, "recall": 0.9153, "f1": 0.9259},
    {"model": "C4.5 (Tuned)", "accuracy": 0.9467, "precision": 0.9438, "recall": 0.9153, "f1": 0.9259},
    {"model": "ID3 (Information Gain)", "accuracy": 0.9467, "precision": 0.9333, "recall": 0.9258, "f1": 0.9221},
    {"model": "Random Forest", "accuracy": 0.9467, "precision": 0.9163, "recall": 0.9271, "f1": 0.9214},
    {"model": "ID3 (Tuned)", "accuracy": 0.9467, "precision": 0.9174, "recall": 0.9153, "f1": 0.9139},
]
classic = [
    {"model": "Random Forest", "accuracy": 0.9733, "f1": 0.9569, "cvF1": 0.8840},
    {"model": "Decision Tree", "accuracy": 0.9600, "f1": 0.9436, "cvF1": 0.8665},
    {"model": "K-Nearest Neighbors", "accuracy": 0.9600, "f1": 0.9355, "cvF1": 0.8642},
    {"model": "Logistic Regression", "accuracy": 0.9600, "f1": 0.9344, "cvF1": 0.8812},
]
unique_exp = {"rows": 132, "hasil": [
    {"model": "ID3 (Tuned)", "accuracy": 0.7407, "f1": 0.6981},
    {"model": "C4.5 (Tuned)", "accuracy": 0.7037, "f1": 0.6477},
    {"model": "Random Forest", "accuracy": 0.7037, "f1": 0.6632},
]}

# ============ 3. DATA UNTUK DASHBOARD ============
cols_out = {"Gender": "gender", "Age": "age", "Occupation": "occupation", "Sleep Duration": "sleepDuration",
            "Quality of Sleep": "quality", "Physical Activity Level": "activity", "Stress Level": "stress",
            "BMI Category": "bmi", "Heart Rate": "heartRate", "Daily Steps": "steps", "Systolic": "systolic",
            "Diastolic": "diastolic", "BP Category": "bpCategory", "Pulse Pressure": "pulsePressure",
            "Sleep Efficiency": "sleepEfficiency", "Stress Sleep Ratio": "stressSleepRatio",
            "Activity Index": "activityIndex", "Sleep Disorder": "disorder"}
rows = df[list(cols_out)].rename(columns=cols_out)
rows["split"] = np.where(rows.index.isin(X_test.index), "test", "train")
records = rows.to_dict("records")

raw_sample = raw.head(10).fillna("None").to_dict("records")

dashboard = {
    "model": {
        "nama": "Random Forest (Tuned)", "sumber": sumber_model,
        "params": {k: (v if isinstance(v, (int, float, str)) or v is None else str(v))
                   for k, v in rf.get_params().items()
                   if k in ("n_estimators", "max_depth", "min_samples_split", "min_samples_leaf",
                            "class_weight", "random_state")},
        "metrics": metrics, "baseline": baseline, "perClass": per_class, "confusion": cm,
        "labels": KELAS, "roc": roc, "cv": cv_folds, "importance": importance,
        "permutation": perm_imp, "misclassified": misclassified, "comparison": comparison,
        "classic": classic, "uniqueExperiment": unique_exp, "testSize": int(len(X_test)),
    },
    "prep": prep,
    "rawSample": raw_sample,
    "rows": records,
}
with open(os.path.join(OUT, "dashboard.json"), "w") as fp:
    json.dump(dashboard, fp, separators=(",", ":"), default=lambda o: o.item() if hasattr(o, "item") else str(o))

# ============ 4. EKSPOR RANDOM FOREST KE JSON ============
ohe = pre.named_transformers_["cat"].named_steps["onehot"]
num_imp = pre.named_transformers_["num"].named_steps["imputer"]
trees = []
for est in rf.estimators_:
    t = est.tree_
    leaf = t.children_left == -1
    val = t.value[:, 0, :]
    val = val / val.sum(axis=1, keepdims=True)
    trees.append({
        "f": t.feature.tolist(),
        "t": [float(x) for x in t.threshold],
        "l": t.children_left.tolist(),
        "r": t.children_right.tolist(),
        "v": [[round(float(x), 6) for x in val[i]] if leaf[i] else 0 for i in range(t.node_count)],
    })
model_json = {
    "classes": kelas,
    "numFeatures": num_cols_m,
    "numMedians": [float(x) for x in num_imp.statistics_],
    "catFeatures": cat_cols,
    "categories": [list(map(str, c)) for c in ohe.categories_],
    "trees": trees,
}
with open(os.path.join(OUT, "model.json"), "w") as fp:
    json.dump(model_json, fp, separators=(",", ":"))

# File uji: prediksi sklearn untuk seluruh data, dipakai untuk mengecek prediksi JS
check = {"inputs": X.head(400).to_dict("records"), "proba": model.predict_proba(X).round(6).tolist()}
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sklearn_check.json"), "w") as fp:
    json.dump(check, fp, default=lambda o: o.item() if hasattr(o, "item") else str(o))

print("Metrik:", metrics)
print("Selesai ->", os.path.abspath(OUT))
