"""Huấn luyện mô hình SVM đánh giá nguy cơ tim mạch (đã đối chiếu UCI Cleveland).

Các điểm đã sửa so với bản trước:
  * Đảo đúng nhãn: y = 1 là CÓ bệnh (num_uci >= 1, tương ứng target gốc == 0 trong heart.csv),
    y = 0 là KHÔNG bệnh (num_uci == 0, tương ứng target gốc == 1).
  * Vẫn lọc dòng trùng lặp (1.025 -> 302 dòng) TRƯỚC khi chia train/test.
  * Xử lý giá trị thiếu giả trang: ca = 4 (4 dòng) -> median (0), thal = 0 (2 dòng) -> mode (2)
    bằng SimpleImputer tích hợp thẳng trong Pipeline (an toàn khi joblib.load ở app_flask.py).
  * Dùng ColumnTransformer + OneHotEncoder cho biến định danh (cp, restecg, slope, thal)
    thay vì đưa số nguyên đã bị đảo mã vào StandardScaler.
  * Dùng Nested Cross-Validation 5-fold cho SVM để tránh lạc quan ảo khi chọn tham số.

Chạy:  python ml/train.py   (từ thư mục gốc dự án)
"""
from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import (
    GridSearchCV,
    StratifiedKFold,
    cross_validate,
    train_test_split,
)
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.svm import SVC

ROOT = Path(__file__).resolve().parent.parent
SEED = 42

NUM_COLS = ["age", "trestbps", "chol", "thalach", "oldpeak"]
BIN_COLS = ["sex", "fbs", "exang"]
CAT_COLS = ["cp", "restecg", "slope"]
CA_COL = ["ca"]
THAL_COL = ["thal"]


def make_pipe(clf):
    preprocess = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), NUM_COLS),
            ("bin", "passthrough", BIN_COLS),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CAT_COLS),
            (
                "ca",
                Pipeline([
                    ("impute", SimpleImputer(missing_values=4, strategy="median")),
                    ("scale", StandardScaler()),
                ]),
                CA_COL,
            ),
            (
                "thal",
                Pipeline([
                    ("impute", SimpleImputer(missing_values=0, strategy="most_frequent")),
                    ("ohe", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
                ]),
                THAL_COL,
            ),
        ],
        remainder="drop",
    )
    return Pipeline([("prep", preprocess), ("clf", clf)])


def calc_metrics(y_true, y_pred, y_prob):
    return {
        "Accuracy (%)": round(accuracy_score(y_true, y_pred) * 100, 2),
        "Precision (%)": round(precision_score(y_true, y_pred) * 100, 2),
        "Recall (%)": round(recall_score(y_true, y_pred) * 100, 2),
        "F1-Score (%)": round(f1_score(y_true, y_pred) * 100, 2),
        "ROC-AUC": round(roc_auc_score(y_true, y_prob), 4),
    }


def main():
    raw = pd.read_csv(ROOT / "data" / "heart.csv")
    df = raw.drop_duplicates().reset_index(drop=True)
    print(f"Dữ liệu gốc: {len(raw)} dòng -> sau bỏ trùng: {len(df)} dòng")

    # ĐẢO ĐÚNG NHÃN THEO ĐỐI CHIẾU UCI:
    # target gốc = 0 -> num_uci thuộc {1,2,3,4} (CÓ bệnh) -> y = 1
    # target gốc = 1 -> num_uci == 0 (KHÔNG bệnh) -> y = 0
    X = df.drop(columns="target").copy()
    y = (df["target"] == 0).astype(int)
    cols = list(X.columns)

    print(
        f"Phân bố nhãn sau khi đảo chuẩn UCI: y=1 (có bệnh) = {int(y.sum())} | "
        f"y=0 (không bệnh) = {int((y == 0).sum())}"
    )

    X_tr, X_te, y_tr, y_te = train_test_split(
        X, y, test_size=0.2, random_state=SEED, stratify=y
    )

    # --- Tối ưu SVM trên tập train (tiền xử lý nằm TRONG CV) ---
    param_grid = {
        "clf__C": [0.1, 1, 10],
        "clf__gamma": ["scale", 0.1, 0.01],
        "clf__kernel": ["rbf", "linear"],
    }
    grid = GridSearchCV(
        make_pipe(SVC(probability=True, random_state=SEED)),
        param_grid,
        cv=StratifiedKFold(5, shuffle=True, random_state=SEED),
        scoring="roc_auc",
        n_jobs=-1,
    )
    grid.fit(X_tr, y_tr)
    svm = grid.best_estimator_
    print("Tham số SVM tối ưu:", grid.best_params_)

    # Nested CV riêng cho SVM để tránh lạc quan ảo do chọn siêu tham số trên toàn bộ X
    nested_svm = GridSearchCV(
        make_pipe(SVC(probability=True, random_state=SEED)),
        param_grid,
        cv=StratifiedKFold(5, shuffle=True, random_state=SEED + 1),
        scoring="roc_auc",
        n_jobs=-1,
    )

    models = {
        "SVM (tối ưu)": svm,
        "Logistic Regression": make_pipe(LogisticRegression(max_iter=1000, random_state=SEED)),
        "Random Forest": make_pipe(RandomForestClassifier(n_estimators=200, random_state=SEED)),
        "KNN (k=5)": make_pipe(KNeighborsClassifier(n_neighbors=5)),
    }

    rows, cv_rows = [], []
    outer_cv = StratifiedKFold(5, shuffle=True, random_state=SEED)
    for name, m in models.items():
        if name != "SVM (tối ưu)":
            m.fit(X_tr, y_tr)
        y_pred = m.predict(X_te)
        y_prob = m.predict_proba(X_te)[:, 1]
        rows.append({"Mô hình": name, **calc_metrics(y_te, y_pred, y_prob)})

        cv_est = nested_svm if name == "SVM (tối ưu)" else m
        cv = cross_validate(
            cv_est, X, y, cv=outer_cv, scoring=["accuracy", "recall", "roc_auc"]
        )
        cv_rows.append({
            "Mô hình": name,
            "CV Accuracy (%)": f"{cv['test_accuracy'].mean()*100:.1f} ± {cv['test_accuracy'].std()*100:.1f}",
            "CV Recall (%)": f"{cv['test_recall'].mean()*100:.1f} ± {cv['test_recall'].std()*100:.1f}",
            "CV ROC-AUC": f"{cv['test_roc_auc'].mean():.3f} ± {cv['test_roc_auc'].std():.3f}",
        })

    res, cvres = pd.DataFrame(rows), pd.DataFrame(cv_rows)
    cm = confusion_matrix(y_te, svm.predict(X_te))

    # --- Độ quan trọng toàn cục (permutation importance trên tập test) ---
    pi = permutation_importance(
        svm, X_te, y_te, n_repeats=30, random_state=SEED, scoring="roc_auc"
    )
    importance = dict(
        sorted(zip(cols, pi.importances_mean.round(4).tolist()), key=lambda kv: -kv[1])
    )

    # --- Giá trị tham chiếu cho giải thích cục bộ (bỏ mã thiếu giả trước khi tính trung vị) ---
    X_ref = X_tr.copy()
    X_ref["ca"] = X_ref["ca"].replace(4, np.nan)
    X_ref["thal"] = X_ref["thal"].replace(0, np.nan)
    reference = {c: float(X_ref[c].median()) for c in cols}

    bundle = {
        "pipeline": svm,
        "columns": cols,
        "reference": reference,
        "importance": importance,
        "test_metrics": res.set_index("Mô hình").loc["SVM (tối ưu)"].to_dict(),
        "n_samples": int(len(df)),
        "n_test": int(len(X_te)),
        "sklearn_version": sklearn.__version__,
        "target_meaning": {
            "0": "Ít nguy cơ / không bệnh (num_uci = 0)",
            "1": "Có nguy cơ / có bệnh (num_uci >= 1)",
        },
    }
    joblib.dump(bundle, ROOT / "ml" / "pipeline.pkl")

    report = f"""# Báo cáo đánh giá mô hình

**Dữ liệu:** {len(raw)} dòng gốc, {len(df)} dòng duy nhất sau khi bỏ trùng ({len(raw)-len(df)} dòng trùng bị loại).
**Nhãn mục tiêu (đã đối chiếu UCI Cleveland):** `1` = có bệnh (`num_uci >= 1`, {int(y.sum())} mẫu), `0` = không bệnh (`num_uci = 0`, {int((y == 0).sum())} mẫu).
**Tiền xử lý trong Pipeline:** `StandardScaler` cho biến liên tục; `OneHotEncoder` cho `cp`, `restecg`, `slope`, `thal`; nội suy giá trị thiếu giả `ca = 4 -> median (0)` và `thal = 0 -> mode (2)`.
Chia train/test 80/20 (stratify, seed={SEED}) *sau khi* bỏ trùng; test = {len(X_te)} mẫu.

**Tham số SVM tối ưu (GridSearchCV trên train, 5-fold, scoring ROC-AUC):** `{grid.best_params_}`

## Kết quả trên tập test
{res.to_markdown(index=False)}

## Cross-validation 5 lần trên toàn bộ dữ liệu duy nhất (Nested CV cho SVM)
{cvres.to_markdown(index=False)}

## Ma trận nhầm lẫn SVM (hàng = thực tế, cột = dự đoán; 0 = không bệnh, 1 = có bệnh)
|  | Dự đoán 0 | Dự đoán 1 |
|---|---|---|
| Thực tế 0 | {cm[0,0]} | {cm[0,1]} |
| Thực tế 1 | {cm[1,0]} | {cm[1,1]} |

## Độ quan trọng đặc trưng (permutation, giảm ROC-AUC khi xáo trộn)
{chr(10).join(f"- {k}: {v:.4f}" for k, v in importance.items())}

## Giới hạn và lưu ý
- Tập test chỉ có {len(X_te)} mẫu nên khoảng tin cậy rộng; nên ưu tiên số liệu cross-validation.
- Bộ `heart.csv` thiếu 1 dòng (`uci_line = 185`, `num_uci = 1`) so với `processed.cleveland.data` gốc (303 dòng).
- Đây là kết quả trên dữ liệu nghiên cứu (UCI Cleveland), **chưa** được kiểm chứng lâm sàng hay trên quần thể khác. Không dùng để chẩn đoán.
"""
    (ROOT / "ml" / "evaluation_report.md").write_text(report, encoding="utf-8")
    (ROOT / "ml" / "metrics.json").write_text(
        json.dumps({"test": res.to_dict("records"), "cv": cv_rows}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(res.to_string(index=False))
    print(cvres.to_string(index=False))
    print("Đã lưu ml/pipeline.pkl, ml/metrics.json và ml/evaluation_report.md")


if __name__ == "__main__":
    main()