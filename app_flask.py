import os
from pathlib import Path
import joblib
import pandas as pd
from flask import Flask, send_from_directory, jsonify, request
from services.llm_commentary import generate_ai_commentary

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
PIPELINE_PATH = BASE_DIR / "ml" / "pipeline.pkl"

env_path = BASE_DIR / ".env"
if env_path.exists():
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value

app = Flask(
    __name__,
    static_folder=str(STATIC_DIR),
    static_url_path="/static",
)

FEATURE_ORDER = [
    "age", "sex", "cp", "trestbps", "chol", "fbs",
    "restecg", "thalach", "exang", "oldpeak", "slope", "ca", "thal",
]

_model_bundle = None


def get_model_bundle():
    global _model_bundle
    if _model_bundle is None and PIPELINE_PATH.exists():
        _model_bundle = joblib.load(PIPELINE_PATH)
    return _model_bundle


@app.route("/")
def index():
    index_file = STATIC_DIR / "index.html"
    if not index_file.exists():
        return jsonify({"error": f"Không tìm thấy {index_file}"}), 404
    return send_from_directory(str(STATIC_DIR), "index.html")


@app.route("/health")
def health():
    return jsonify({
        "status": "ok",
        "service": "CardioScreen Flask",
        "pipeline_found": PIPELINE_PATH.exists(),
        "static_index_found": (STATIC_DIR / "index.html").exists(),
    })
@app.route("/api/config")
def api_config():
    supabase_url = os.environ.get("SUPABASE_URL", "").strip()
    supabase_anon_key = os.environ.get("SUPABASE_ANON_KEY", "").strip()
    return jsonify({
        "configured": bool(supabase_url and supabase_anon_key),
        "supabase_url": supabase_url,
        "supabase_anon_key": supabase_anon_key,
    })


@app.route("/api/schema")
def api_schema():
    bundle = get_model_bundle()
    cols = (
        bundle.get("columns", FEATURE_ORDER)
        if isinstance(bundle, dict)
        else FEATURE_ORDER
    )

    catalog = {
        "age": {"label": "Tuổi", "type": "number", "unit": "năm", "min": 1, "max": 120, "integer": True, "placeholder": "50", "help": "Tuổi của người được sàng lọc."},
        "sex": {"label": "Giới tính", "type": "select", "options": [{"value": 1, "label": "Nam"}, {"value": 0, "label": "Nữ"}], "help": "Mã hóa theo dữ liệu huấn luyện (1 = Nam, 0 = Nữ)."},
        "cp": {
            "label": "Loại đau ngực (cp)",
            "type": "select",
            "options": [
                {"value": 0, "label": "0 - Không có triệu chứng"},
                {"value": 1, "label": "1 - Đau thắt ngực không điển hình"},
                {"value": 2, "label": "2 - Đau không do đau thắt ngực"},
                {"value": 3, "label": "3 - Đau thắt ngực điển hình"},
            ],
            "help": "Phân loại kiểu đau ngực (khớp mã hóa heart.csv sau khi đối chiếu UCI).",
        },
        "trestbps": {"label": "Huyết áp nghỉ (trestbps)", "type": "number", "unit": "mmHg", "min": 50, "max": 260, "integer": False, "placeholder": "120", "help": "Huyết áp tâm thu lúc nghỉ khi nhập viện."},
        "chol": {"label": "Cholesterol huyết thanh (chol)", "type": "number", "unit": "mg/dL", "min": 80, "max": 700, "integer": False, "placeholder": "200", "help": "Nồng độ cholesterol toàn phần (có thể chọn mg/dL hoặc mmol/L)."},
        "fbs": {"label": "Đường huyết lúc đói > 120 mg/dL (fbs)", "type": "select", "options": [{"value": 1, "label": "1 - Có (> 120 mg/dL)"}, {"value": 0, "label": "0 - Không (<= 120 mg/dL)"}], "help": "Đường huyết lúc đói có vượt 120 mg/dL hay không."},
        "restecg": {
            "label": "Điện tâm đồ nghỉ (restecg)",
            "type": "select",
            "options": [
                {"value": 0, "label": "0 - Phì đại thất trái"},
                {"value": 1, "label": "1 - Bình thường"},
                {"value": 2, "label": "2 - Bất thường sóng ST-T"},
            ],
            "help": "Kết quả điện tâm đồ khi nghỉ (khớp mã hóa heart.csv sau khi đối chiếu UCI).",
        },
        "thalach": {"label": "Nhịp tim tối đa đạt được (thalach)", "type": "number", "unit": "bpm", "min": 40, "max": 250, "integer": False, "placeholder": "150", "help": "Nhịp tim tối đa ghi nhận được."},
        "exang": {"label": "Đau ngực khi gắng sức (exang)", "type": "select", "options": [{"value": 1, "label": "1 - Có"}, {"value": 0, "label": "0 - Không"}], "help": "Có đau thắt ngực do gắng sức hay không."},
        "oldpeak": {"label": "Chênh xuống ST do gắng sức (oldpeak)", "type": "number", "unit": "mm", "min": 0, "max": 10, "integer": False, "placeholder": "1.0", "help": "Mức chênh xuống của đoạn ST khi gắng sức so với lúc nghỉ."},
        "slope": {"label": "Độ dốc đoạn ST đỉnh gắng sức (slope)", "type": "select", "options": [{"value": 0, "label": "0 - Dốc lên"}, {"value": 1, "label": "1 - Phẳng / ngang"}, {"value": 2, "label": "2 - Dốc xuống"}], "help": "Độ dốc của đoạn ST ở đỉnh gắng sức."},"slope": {
            "label": "Độ dốc đoạn ST đỉnh gắng sức (slope)",
            "type": "select",
            "options": [
                {"value": 0, "label": "0 - Dốc xuống"},
                {"value": 1, "label": "1 - Phẳng / ngang"},
                {"value": 2, "label": "2 - Dốc lên"},
            ],
            "help": "Độ dốc của đoạn ST ở đỉnh gắng sức (khớp mã hóa heart.csv sau khi đối chiếu UCI).",
        },
        "ca": {"label": "Số mạch vành chính bị hẹp (ca)", "type": "select", "options": [{"value": 0, "label": "0"}, {"value": 1, "label": "1"}, {"value": 2, "label": "2"}, {"value": 3, "label": "3"}], "help": "Số lượng mạch máu lớn (0–3) nhìn thấy qua chụp mạch huỳnh quang."},
        "thal": {
            "label": "Thalassemia (thal)",
            "type": "select",
            "options": [
                {"value": 0, "label": "0 - Không xác định (tự nội suy)"},
                {"value": 1, "label": "1 - Khiếm khuyết cố định"},
                {"value": 2, "label": "2 - Bình thường"},
                {"value": 3, "label": "3 - Khiếm khuyết có thể đảo ngược"},
            ],
            "help": "Tình trạng thalassemia theo chuẩn heart.csv; mã 0 được tự động nội suy về nhóm phổ biến nhất.",
        },
    }

    fields = []
    for col in cols:
        meta = catalog.get(col, {"label": col, "type": "number", "unit": "", "min": -1e9, "max": 1e9, "integer": False, "placeholder": "", "help": ""})
        fields.append({"name": col, **meta})

    steps = [
        {"title": "Thông tin cơ bản & triệu chứng", "fields": [c for c in ["age", "sex", "cp", "exang"] if c in cols]},
        {"title": "Huyết áp, đường huyết & chuyển hóa", "fields": [c for c in ["trestbps", "chol", "fbs"] if c in cols]},
        {"title": "Điện tâm đồ, nhịp tim & chẩn đoán chuyên sâu", "fields": [c for c in ["restecg", "thalach", "oldpeak", "slope", "ca", "thal"] if c in cols]},
    ]
    steps = [s for s in steps if s["fields"]]

    return jsonify({
        "order": list(cols),
        "fields": fields,
        "steps": steps,
        "features": list(cols),
        "count": len(cols),
    })


@app.route("/api/health")
def api_health():
    return jsonify({
        "status": "ok",
        "service": "CardioScreen Flask",
        "pipeline_found": PIPELINE_PATH.exists(),
        "static_index_found": (STATIC_DIR / "index.html").exists(),
    })

@app.route("/<path:filename>")
def static_fallback(filename):
    target = STATIC_DIR / filename
    if target.exists() and target.is_file():
        return send_from_directory(str(STATIC_DIR), filename)
    return send_from_directory(str(STATIC_DIR), "index.html")

@app.route("/api/predict", methods=["POST"])
def predict():
    data = request.get_json(silent=True) or {}
    missing = [k for k in FEATURE_ORDER if k not in data or data[k] in ("", None)]
    if missing:
        return jsonify({"error": f"Thiếu hoặc rỗng đặc trưng: {', '.join(missing)}"}), 400

    bundle = get_model_bundle()
    if bundle is None:
        return jsonify({"error": f"Không tìm thấy mô hình tại {PIPELINE_PATH}."}), 503

    try:
        cols = bundle.get("columns", FEATURE_ORDER) if isinstance(bundle, dict) else FEATURE_ORDER
        row_dict = {c: float(data[c]) for c in cols}
        x_df = pd.DataFrame([row_dict])[cols]
        if x_df.isna().any().any():
            return jsonify({"error": "Có giá trị đầu vào không hợp lệ (NaN)."}), 400

        if isinstance(bundle, dict):
            pipe = (
                bundle.get("pipeline")
                or bundle.get("model")
                or bundle.get("estimator")
                or bundle.get("clf")
            )
        else:
            pipe = bundle

        if pipe is None or not hasattr(pipe, "predict"):
            return jsonify({"error": "Không tìm thấy pipeline/model hợp lệ trong ml/pipeline.pkl."}), 500

        pred_val = int(pipe.predict(x_df)[0])
        prob_text = "Chỉ hiển thị kết quả phân loại từ mô hình (tham khảo)."
        if hasattr(pipe, "predict_proba") and hasattr(pipe, "classes_"):
            classes = list(pipe.classes_)
            if 1 in classes:
                p1 = float(pipe.predict_proba(x_df)[0][classes.index(1)])
                prob_text = f"Xác suất nhóm nguy cơ (tham khảo mô hình): {p1 * 100:.1f}%"

        label = (
            "Có dấu hiệu nguy cơ bệnh tim mạch (tham khảo)"
            if pred_val == 1
            else "Ít dấu hiệu nguy cơ bệnh tim mạch (tham khảo)"
        )
        ai_commentary, commentary_source = generate_ai_commentary(
            row_dict, pred_val, label, prob_text
        )
        return jsonify({
            "prediction": pred_val,
            "prediction_label": label,
            "status_label": "Kết quả từ ml/pipeline.pkl",
            "calibrated_probability_text": prob_text,
            "ai_commentary": ai_commentary,
            "commentary_source": commentary_source,
        })
    except Exception as exc:
        return jsonify({"error": f"Lỗi khi dự đoán: {exc}"}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)