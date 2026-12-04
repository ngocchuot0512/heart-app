"""Điểm vào ứng dụng CardioScreen: hiển thị giao diện từ ui/landing.html và đồng bộ Supabase."""
from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components

from db import database
from ui.bridge import poll_bridge_event

st.set_page_config(
    page_title="CardioScreen – Sàng lọc nguy cơ tim mạch",
    page_icon="🫀",
    layout="wide",
    initial_sidebar_state="collapsed",
)

LANDING_PATH = Path(__file__).resolve().parent / "ui" / "landing.html"

st.markdown(
    """
    <style>
        .block-container {
            padding-top: 0.5rem;
            padding-bottom: 0.5rem;
            padding-left: 0.75rem;
            padding-right: 0.75rem;
            max-width: 100%;
        }
        header[data-testid="stHeader"] {
            display: none;
        }
        div[data-testid="stCustomComponentV1"] {
            height: 0px !important;
            min-height: 0px !important;
            overflow: hidden !important;
            margin: 0 !important;
            padding: 0 !important;
        }
    </style>
    """,
    unsafe_allow_html=True,
)

if not LANDING_PATH.exists():
    st.error(f"Không tìm thấy file giao diện: {LANDING_PATH}")
    st.stop()

# Thanh xác thực Supabase Auth để đồng bộ phiên lưu RLS lên bảng diagnosis_history
with st.expander(
    "🔐 Phiên Supabase Auth (bắt buộc để lưu dữ liệu lên bảng diagnosis_history)",
    expanded=not database.is_authenticated(),
):
    if database.is_authenticated():
        user_email = getattr(st.session_state.get("user"), "email", "") or "Tài khoản"
        c1, c2 = st.columns([4, 1])
        c1.success(f"Đã kết nối phiên Supabase Auth: **{user_email}**")
        if c2.button("Đăng xuất Supabase", use_container_width=True):
            database.sign_out()
            st.rerun()
    else:
        tab_login, tab_signup = st.tabs(["Đăng nhập", "Đăng ký"])
        with tab_login:
            with st.form("sb_login_form"):
                email_in = st.text_input("Email")
                pass_in = st.text_input("Mật khẩu", type="password")
                if st.form_submit_button("Đăng nhập Supabase"):
                    ok, msg = database.sign_in(email_in.strip(), pass_in)
                    if ok:
                        st.success(msg)
                        st.rerun()
                    else:
                        st.error(msg)
        with tab_signup:
            with st.form("sb_signup_form"):
                email_up = st.text_input("Email đăng ký")
                pass_up = st.text_input("Mật khẩu (tối thiểu 6 ký tự)", type="password")
                if st.form_submit_button("Tạo tài khoản Supabase"):
                    ok, msg = database.sign_up(email_up.strip(), pass_up)
                    if ok:
                        st.success(msg)
                        if database.is_authenticated():
                            st.rerun()
                    else:
                        st.error(msg)

html_content = LANDING_PATH.read_text(encoding="utf-8")
components.html(html_content, height=1100, scrolling=True)

bridge_evt = poll_bridge_event()
st.session_state.setdefault("last_saved_bridge_ts", None)

if isinstance(bridge_evt, dict) and bridge_evt.get("event") == "save_assessment":
    evt_ts = bridge_evt.get("ts")
    payload = bridge_evt.get("payload") or {}
    if evt_ts and evt_ts != st.session_state["last_saved_bridge_ts"]:
        st.session_state["last_saved_bridge_ts"] = evt_ts
        ok, msg = database.save_assessment(payload)
        if ok:
            st.toast("Đã đồng bộ lần đánh giá lên Supabase (diagnosis_history).", icon="✅")
        else:
            st.toast(f"Chưa lưu được lên Supabase: {msg}", icon="⚠️")