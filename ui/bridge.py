from pathlib import Path
import streamlit.components.v1 as components

_BRIDGE_DIR = Path(__file__).resolve().parent / "bridge"
_bridge_component = components.declare_component("cardioscreen_bridge", path=str(_BRIDGE_DIR))


def poll_bridge_event(key: str = "cardioscreen_bridge_evt"):
    """Nhận sự kiện gửi từ landing.html qua postMessage."""
    return _bridge_component(key=key, default=None)