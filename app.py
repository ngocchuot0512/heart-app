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