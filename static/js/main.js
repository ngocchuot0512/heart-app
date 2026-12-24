// Điểm khởi động: nạp cấu hình, khởi tạo Supabase, đăng ký route và điều phối render.
import { state, resetUserData } from "./state.js";
import { loadConfig, loadSchema } from "./api.js";
import { initAuth, getSession, onAuthChange } from "./auth.js";
import { route, current, match, navigate } from "./router.js";
import { mountShell, setActiveNav, publicFrame, bindPublic, refreshHeader } from "./shell.js";
import { destroyCharts, setupChartDefaults } from "./charts.js";
import { $, icons, pageLoading, esc, ic, toast } from "./ui.js";

import { renderLanding } from "./pages/landing.js";
import { renderAuth } from "./pages/auth.js";
import { renderDashboard } from "./pages/dashboard.js";
import { renderScreening } from "./pages/screening.js";
import { renderResult, renderRecord } from "./pages/result.js";
import { renderHistory } from "./pages/history.js";
import { renderProfile } from "./pages/profile.js";
import { renderStats } from "./pages/stats.js";
import { renderKnowledge } from "./pages/knowledge.js";
import { renderSettings } from "./pages/settings.js";

const app = $("#app");

// mode: shell = cần đăng nhập · public = khung công khai · auth = trang đăng nhập (khách) · hybrid = tùy trạng thái
route("/", { mode: "public", landing: true, active: "home", render: renderLanding });
route("/login", { mode: "auth", guest: true, render: (c) => renderAuth(c, "login") });
route("/register", { mode: "auth", guest: true, render: (c) => renderAuth(c, "register") });
route("/forgot", { mode: "auth", guest: true, render: (c) => renderAuth(c, "forgot") });
route("/reset", { mode: "auth", render: (c) => renderAuth(c, "reset") });
route("/dashboard", { mode: "shell", render: renderDashboard });
route("/screening", { mode: "shell", render: renderScreening });
route("/result", { mode: "shell", render: renderResult });
route("/history", { mode: "shell", render: renderHistory });
route("/history/:id", { mode: "shell", render: renderRecord });
route("/profile", { mode: "shell", render: renderProfile });
route("/stats", { mode: "shell", render: renderStats });
route("/settings", { mode: "shell", render: renderSettings });
route("/knowledge", { mode: "hybrid", active: "knowledge", render: renderKnowledge });
route("/knowledge/:slug", { mode: "hybrid", active: "knowledge", render: renderKnowledge });

let renderId = 0;

async function render() {
  const id = ++renderId;
  destroyCharts();
  const { path, query } = current();
  const m = match(path);
  if (!m) { navigate("/"); return; }
  const authed = !!state.session;
  if (m.mode === "shell" && !authed) { navigate("/login?next=" + encodeURIComponent(path)); return; }
  if (m.guest && authed) { navigate(query.next ? decodeURIComponent(query.next) : "/dashboard"); return; }

  const mode = m.mode === "hybrid" ? (authed ? "shell" : "public") : m.mode;
  const ctx = { params: m.params, query, path, alive: () => id === renderId, framed: mode === "shell" };
  try {
    if (mode === "shell") {
      ctx.view = mountShell(app);
      setActiveNav(path);
      ctx.view.innerHTML = pageLoading();
    } else if (mode === "public") {
      app.innerHTML = publicFrame('<div id="pubView"></div>', { landing: !!m.landing, active: m.active });
      bindPublic(app);
      ctx.view = $("#pubView", app);
    } else {
      app.innerHTML = '<div id="authView"></div>';
      ctx.view = $("#authView", app);
    }
    await m.render(ctx);
    if (!ctx.alive()) return;
    ctx.view.classList.add("page-enter");
    icons();
    refreshHeader();
    const target = sessionStorage.getItem("cs_scroll");
    if (target) { sessionStorage.removeItem("cs_scroll"); document.getElementById(target)?.scrollIntoView(); }
    else if (!query.keep) window.scrollTo(0, 0);
  } catch (err) {
    console.error(err);
    if (!ctx.alive() || !ctx.view) return;
    ctx.view.innerHTML = `<div class="card"><div class="empty"><div class="tile-icon amber">${ic("triangle-alert")}</div><h3>Không tải được trang</h3><p>${esc(err.message || "Đã xảy ra lỗi không xác định.")}</p><button class="btn btn-outline" onclick="location.reload()">Tải lại</button></div></div>`;
    icons();
  }
}

function fatal(msg) {
  app.innerHTML = `<div class="page-loading"><h2>Không khởi động được CardioScreen</h2><p class="muted" style="max-width:460px;text-align:center">${esc(msg)}</p><button class="btn" onclick="location.reload()">Thử lại</button></div>`;
}

async function boot() {
  setupChartDefaults();
  try { state.cfg = await loadConfig(); } catch { return fatal("Không kết nối được máy chủ. Hãy chắc chắn Flask đang chạy (python app.py)."); }
  loadSchema().then((s) => { state.schema = s; }).catch(() => { state.schema = null; });

  if (initAuth(state.cfg)) {
    onAuthChange((event, session) => {
      state.session = session;
      if (event === "PASSWORD_RECOVERY") navigate("/reset");
      if (event === "SIGNED_OUT") { resetUserData(); if (current().path !== "/") navigate("/"); }
    });
    state.session = await getSession();
    if (location.search) { // dọn ?code=... sau khi Supabase đổi mã PKCE
      const recovery = new URLSearchParams(location.search).get("recovery");
      history.replaceState(null, "", location.pathname + location.hash);
      if (recovery && state.session) location.hash = "#/reset";
    }
  }
  if (!state.schema) { try { state.schema = await loadSchema(); } catch { /* trang sàng lọc sẽ báo lỗi */ } }
  window.addEventListener("hashchange", render);
  render();
}

window.addEventListener("unhandledrejection", (e) => { console.error(e.reason); });
boot();
