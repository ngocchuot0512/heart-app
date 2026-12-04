"""Lớp truy cập Supabase (Auth + PostgreSQL). Không chứa khóa ghi cứng:
khóa lấy từ .streamlit/secrets.toml hoặc biến môi trường SUPABASE_URL / SUPABASE_KEY."""
import os
import streamlit as st
from supabase import create_client, Client

NOT_CONFIGURED = "Chưa cấu hình Supabase (thiếu SUPABASE_URL / SUPABASE_KEY trong secrets)."

# Chỉ giữ các cột có tồn tại trong bảng public.diagnosis_history trên Supabase
ALLOWED_HISTORY_COLUMNS = {
    "patient_name",
    "age",
    "sex",
    "trestbps",
    "chol",
    "thalach",
    "oldpeak",
    "prediction_result",
    "risk_probability",
    "risk_level",
    "height_cm",
    "weight_kg",
    "bmi",
    "systolic",
    "diastolic",
}


def _credentials():
    try:
        if "SUPABASE_URL" in st.secrets and "SUPABASE_KEY" in st.secrets:
            return st.secrets["SUPABASE_URL"], st.secrets["SUPABASE_KEY"]
    except Exception:
        pass
    return os.environ.get("SUPABASE_URL"), os.environ.get("SUPABASE_KEY")


def get_client() -> Client | None:
    """Tái sử dụng client trong phiên làm việc để tránh gọi lại set_session() qua mạng mỗi lần chuyển trang."""
    url, key = _credentials()
    if not url or not key:
        return None
    if "_sb_client" in st.session_state:
        return st.session_state["_sb_client"]

    client = create_client(url, key)
    if "access_token" in st.session_state and "refresh_token" in st.session_state:
        try:
            res = client.auth.set_session(
                st.session_state["access_token"],
                st.session_state["refresh_token"],
            )
            if res and res.session:
                st.session_state["access_token"] = res.session.access_token
                st.session_state["refresh_token"] = res.session.refresh_token
        except Exception:
            pass
    st.session_state["_sb_client"] = client
    return client


@st.cache_data(ttl=60, show_spinner=False)
def _cached_history(user_id: str, access_token: str):
    c = get_client()
    r = c.table("diagnosis_history").select("*").order("created_at", desc=False).execute()
    return r.data


def fetch_history():
    """RLS đảm bảo chỉ trả về bản ghi phù hợp với quyền truy cập hiện tại."""
    c = get_client()
    if c is None:
        return None, NOT_CONFIGURED
    try:
        user = st.session_state.get("user")
        if user is not None and getattr(user, "id", None):
            data = _cached_history(user.id, st.session_state.get("access_token", ""))
            return data, None
        r = c.table("diagnosis_history").select("*").order("created_at", desc=False).execute()
        return r.data or [], None
    except Exception as e:
        return None, f"Không thể đọc dữ liệu: {e}"


@st.cache_data(ttl=120, show_spinner=False)
def _cached_profile(user_id: str, access_token: str):
    c = get_client()
    r = c.table("profiles").select("*").eq("user_id", user_id).execute()
    return r.data[0] if r.data else {}


def get_profile():
    c = get_client()
    if c is None or "user" not in st.session_state:
        return None, "Vui lòng đăng nhập."
    try:
        data = _cached_profile(st.session_state["user"].id, st.session_state.get("access_token", ""))
        return data, None
    except Exception as e:
        return None, f"Không thể đọc hồ sơ: {e}"


# ---------------- Xác thực ----------------
def sign_up(email: str, password: str):
    c = get_client()
    if c is None:
        return False, NOT_CONFIGURED
    try:
        res = c.auth.sign_up({"email": email, "password": password})
        if res.user:
            return True, "Đăng ký thành công! Nếu dự án bật xác nhận email, hãy kiểm tra hộp thư rồi đăng nhập."
        return False, "Không thể tạo tài khoản."
    except Exception as e:
        return False, f"Lỗi đăng ký: {e}"


def sign_in(email: str, password: str):
    c = get_client()
    if c is None:
        return False, NOT_CONFIGURED
    try:
        res = c.auth.sign_in_with_password({"email": email, "password": password})
        if res.session and res.user:
            st.session_state["user"] = res.user
            st.session_state["access_token"] = res.session.access_token
            st.session_state["refresh_token"] = res.session.refresh_token
            _cached_history.clear()
            _cached_profile.clear()
            return True, "Đăng nhập thành công!"
        return False, "Sai email hoặc mật khẩu."
    except Exception as e:
        return False, f"Lỗi đăng nhập: {e}"


def sign_out():
    try:
        c = get_client()
        if c:
            c.auth.sign_out()
    except Exception:
        pass
    _cached_history.clear()
    _cached_profile.clear()
    for k in list(st.session_state.keys()):
        del st.session_state[k]


# ---------------- Lịch sử đánh giá ----------------
def _sanitize_history_payload(raw: dict) -> dict:
    return {
        k: v for k, v in (raw or {}).items()
        if k in ALLOWED_HISTORY_COLUMNS and v is not None
    }


def save_assessment(record: dict):
    """Lưu tự động bản ghi sàng lọc lên diagnosis_history cho mọi người dùng."""
    c = get_client()
    if c is None:
        return False, NOT_CONFIGURED
    try:
        row = _sanitize_history_payload(record)
        user = st.session_state.get("user")
        if user is not None and getattr(user, "id", None):
            row["user_id"] = user.id
        if not row.get("patient_name"):
            row["patient_name"] = "Người dùng sàng lọc"

        c.table("diagnosis_history").insert(row, returning="minimal").execute()
        _cached_history.clear()
        return True, "Đã lưu lần đánh giá vào lịch sử."
    except Exception as e:
        return False, f"Lỗi khi lưu dữ liệu: {e}"


def delete_all_history():
    c = get_client()
    if c is None or "user" not in st.session_state:
        return False, "Vui lòng đăng nhập."
    try:
        c.table("diagnosis_history").delete().eq("user_id", st.session_state["user"].id).execute()
        _cached_history.clear()
        return True, "Đã xóa toàn bộ lịch sử đánh giá của bạn."
    except Exception as e:
        return False, f"Không thể xóa: {e}"


# ---------------- Hồ sơ cá nhân ----------------
def upsert_profile(data: dict):
    c = get_client()
    if c is None or "user" not in st.session_state:
        return False, "Vui lòng đăng nhập."
    try:
        c.table("profiles").upsert({**data, "user_id": st.session_state["user"].id}).execute()
        _cached_profile.clear()
        return True, "Đã cập nhật hồ sơ."
    except Exception as e:
        return False, f"Không thể lưu hồ sơ: {e}"