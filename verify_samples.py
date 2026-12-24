import joblib
import pandas as pd

bundle = joblib.load("ml/pipeline.pkl")
pipe = bundle["pipeline"]
cols = bundle["columns"]
idx_1 = list(pipe.classes_).index(1)

samples = pd.read_csv("data/sample_patients.csv")
X_s = samples[cols]
samples["pred_y"] = pipe.predict(X_s)
samples["prob_benh_%"] = (pipe.predict_proba(X_s)[:, idx_1] * 100).round(1)

print("target_meaning:", bundle.get("target_meaning"))
print(samples[["name", "ca", "thal", "oldpeak", "pred_y", "prob_benh_%"]].to_string(index=False))

edge = X_s.iloc[[0]].copy()
edge["ca"] = 4
edge["thal"] = 0
print(
    "\nTest ca bien (ca=4, thal=0) -> pred:",
    int(pipe.predict(edge)[0]),
    "| prob_benh_%:",
    round(float(pipe.predict_proba(edge)[0][idx_1]) * 100, 1),
)
