import os
from google import genai
from google.genai import types

MODEL_NAME = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")

SYSTEM_INSTRUCTION = """Bạn là trợ lý giải thích kết quả sàng lọc tim mạch tham khảo cho hệ thống CardioScreen.
Nguyên tắc bắt buộc:
1. Chỉ dựa vào 13 chỉ số đầu vào và đầu ra từ mô hình ML được cung cấp; không tự bịa thêm xét nghiệm hay chỉ số chưa có.
2. Không kết luận chẩn đoán bệnh tim mạch và không kê đơn thuốc.
3. Viết tiếng Việt ngắn gọn, rõ ràng, khách quan gồm 2 ý:
   - Nhận xét các yếu tố nổi bật trong 13 chỉ số so với ngưỡng tham chiếu thông thường.
   - Gợi ý theo dõi và trao đổi với bác sĩ để thăm khám lâm sàng.
4. Luôn nhắc đây chỉ là thông tin tham khảo ban đầu."""


def _fallback_commentary(inputs: dict, prediction: int, prob_text: str) -> str:
    highlights = []
    try:
        trestbps = float(inputs.get("trestbps", 0))
        chol = float(inputs.get("chol", 0))
        thalach = float(inputs.get("thalach", 0))
        oldpeak = float(inputs.get("oldpeak", 0))
        ca = float(inputs.get("ca", 0))

        if trestbps >= 140:
            highlights.append(f"huyết áp lúc nghỉ {trestbps:g} mmHg cao")
        if chol >= 240:
            highlights.append(f"cholesterol {chol:g} mg/dL cao")
        if oldpeak >= 1.5:
            highlights.append(f"chỉ số ST chênh (oldpeak) {oldpeak:g} đáng lưu ý")
        if ca >= 1:
            highlights.append(f"số mạch máu chính (ca) ghi nhận {ca:g}")
        if 0 < thalach < 120:
            highlights.append(f"nhịp tim tối đa {thalach:g} bpm thấp")
    except (TypeError, ValueError):
        pass

    summary = (
        "Các chỉ số đáng chú ý hiện tại gồm: " + ", ".join(highlights) + "."
        if highlights
        else "Chưa ghi nhận chỉ số đơn lẻ nào vượt ngưỡng cảnh báo cao nổi bật dựa trên các mốc tham chiếu cơ bản."
    )
    return (
        f"{summary} ({prob_text}). Kết quả từ mô hình ML chỉ mang tính sàng lọc tham khảo ban đầu — "
        f"bạn nên trao đổi trực tiếp với bác sĩ chuyên khoa tim mạch để được đánh giá lâm sàng chính xác."
    )


def generate_ai_commentary(inputs: dict, prediction: int, prediction_label: str, prob_text: str) -> tuple[str, str]:
    """Trả về (ai_commentary, commentary_source)."""
    api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not api_key:
        return _fallback_commentary(inputs, prediction, prob_text), "Nhận xét quy tắc tham khảo (chưa cấu hình GEMINI_API_KEY)"

    prompt = (
        f"Kết quả mô hình ML: {prediction_label} (nhãn={prediction}, {prob_text}).\n"
        f"13 chỉ số đầu vào (JSON): {inputs}\n"
        "Hãy viết đoạn nhận xét tham khảo ngắn gọn (khoảng 3-4 câu) theo đúng hướng dẫn."
    )

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                temperature=0.3,
                max_output_tokens=300,
            ),
        )
        text = (response.text or "").strip()
        if text:
            return text, f"Nhận xét từ LLM ({MODEL_NAME})"
    except Exception:
        pass

    return _fallback_commentary(inputs, prediction, prob_text), "Nhận xét quy tắc tham khảo (dự phòng)"