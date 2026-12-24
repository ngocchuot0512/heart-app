// Khung ứng dụng (sidebar + header) cho trang cần đăng nhập, và khung công khai cho trang giới thiệu.
import { esc, ic, icons, $, $$, DISCLAIMER } from "./ui.js";
import { state, user, displayName, getPrefs } from "./state.js";
import { brandMark } from "./heart.js";
import { signOut } from "./auth.js";
import { navigate } from "./router.js";

export const NAV = [
  { path: "/dashboard", label: "Tổng quan", icon: "layout-dashboard" },
  { path: "/profile", label: "Hồ sơ sức khỏe", icon: "clipboard-list" },
  { path: "/history", label: "Lịch sử sàng lọc", icon: "history" },
  { path: "/stats", label: "Thống kê sức khỏe", icon: "chart-line" },
  { path: "/knowledge", label: "Kiến thức tim mạch", icon: "book-open" },
  { path: "/settings", label: "Cài đặt", icon: "settings" },
];

export const brandHTML = (href = "#/") => `<a class="brand" href="${href}" aria-label="CardioScreen – trang chủ"><span class="brand-mark">${brandMark}</span><span>Cardio<b>Screen</b></span></a>`;

/* ---------------- App shell ---------------- */
export function mountShell(app) {
  if ($(".shell", app)) return $("#view", app);
  app.innerHTML = `<div class="shell">
  <aside class="sidebar" id="sidebar" aria-label="Điều hướng chính">
    ${brandHTML("#/dashboard")}
    <nav class="nav-list">
      <a class="nav-item cta" href="#/screening" data-nav="/screening">${ic("heart-pulse")}<span>Sàng lọc tim mạch</span></a>
      <div class="nav-label">Menu</div>
      ${NAV.map((n) => `<a class="nav-item" href="#${n.path}" data-nav="${n.path}">${ic(n.icon)}<span>${n.label}</span></a>`).join("")}
    </nav>
    <div class="sidebar-foot">
      <button class="nav-item nav-btn" id="logoutBtn">${ic("log-out")}<span>Đăng xuất</span></button>
      <p class="sidebar-note">Công cụ hỗ trợ sàng lọc, không thay thế chẩn đoán của bác sĩ.</p>
    </div>
  </aside>
  <div class="scrim" id="scrim"></div>
  <div class="main">
    <header class="topbar">
      <button class="icon-btn menu-btn" id="menuBtn" aria-label="Mở menu">${ic("menu")}</button>
      <div class="top-greet"><small>Xin chào,</small><strong id="greetName"></strong></div>
      <form class="top-search" id="searchForm" role="search"><label class="sr-only" for="q">Tìm kiếm</label>${ic("search", "ic-sm")}<input class="input" id="q" type="search" placeholder="Tìm bài viết kiến thức…" autocomplete="off"></form>
      <div class="top-actions">
        <div class="menu-wrap"><button class="icon-btn" id="bellBtn" aria-label="Thông báo" aria-haspopup="true">${ic("bell")}<span class="dot" id="bellDot" hidden></span></button><div class="popover" id="bellPop"></div></div>
        <div class="menu-wrap"><button class="avatar" id="avatarBtn" aria-label="Menu tài khoản" aria-haspopup="true"></button><div class="popover" id="avatarPop"></div></div>
      </div>
    </header>
    <main class="view" id="view" tabindex="-1"></main>
    <footer class="foot-note">${esc(DISCLAIMER)}</footer>
  </div></div>`;
  bindShell(app);
  icons();
  refreshHeader();
  return $("#view", app);
}

function bindShell(app) {
  const closeDrawer = () => document.body.classList.remove("drawer-open");
  $("#menuBtn", app).onclick = () => document.body.classList.add("drawer-open");
  $("#scrim", app).onclick = closeDrawer;
  window.addEventListener("hashchange", closeDrawer);
  $("#logoutBtn", app).onclick = doLogout;
  $("#searchForm", app).onsubmit = (e) => { e.preventDefault(); const q = $("#q", app).value.trim(); navigate("/knowledge" + (q ? "?q=" + encodeURIComponent(q) : "")); };

  const pops = [["#bellBtn", "#bellPop"], ["#avatarBtn", "#avatarPop"]];
  pops.forEach(([b, p]) => {
    $(b, app).onclick = (e) => {
      e.stopPropagation();
      const open = !$(p, app).classList.contains("open");
      $$(".popover", app).forEach((x) => x.classList.remove("open"));
      if (open) { fillPopovers(); $(p, app).classList.add("open"); }
    };
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".menu-wrap")) $$(".popover").forEach((x) => x.classList.remove("open")); });
  window.addEventListener("hashchange", () => $$(".popover").forEach((x) => x.classList.remove("open")));
}

export async function doLogout() {
  await signOut();
  navigate("/");
}

/** Thông báo suy ra từ dữ liệu thật + tùy chọn của người dùng. */
export function notices() {
  const out = [], prefs = getPrefs(), p = state.profile;
  if (state.profileLoaded && prefs.remindProfile) {
    const missing = !p || ["full_name", "date_of_birth", "gender", "height", "weight"].some((k) => !p[k]);
    if (missing) out.push({ icon: "clipboard-list", text: "Hồ sơ sức khỏe của bạn chưa đầy đủ.", href: "#/profile", cta: "Hoàn thiện hồ sơ" });
  }
  if (state.history) {
    if (!state.history.length) out.push({ icon: "heart-pulse", text: "Bạn chưa thực hiện lần sàng lọc nào.", href: "#/screening", cta: "Bắt đầu sàng lọc" });
    else if (prefs.remindRescreen) {
      const days = (Date.now() - new Date(state.history[0].created_at)) / 864e5;
      if (days >= prefs.rescreenDays) out.push({ icon: "calendar-clock", text: `Đã hơn ${prefs.rescreenDays} ngày kể từ lần sàng lọc gần nhất.`, href: "#/screening", cta: "Sàng lọc lại" });
    }
  }
  return out;
}

function fillPopovers() {
  const u = user();
  const ns = notices();
  $("#bellPop").innerHTML = `<div class="pop-title">Thông báo</div>` + (ns.length
    ? ns.map((n) => `<div class="pop-notice">${ic(n.icon, "ic-sm")}<div>${esc(n.text)}<br><a href="${n.href}">${esc(n.cta)} →</a></div></div>`).join("")
    : `<div class="pop-notice muted">Không có thông báo mới.</div>`);
  $("#avatarPop").innerHTML = `<div class="pop-user"><b>${esc(displayName())}</b><span>${esc(u?.email || "")}</span></div>
    <a class="pop-item" href="#/profile">${ic("user-round", "ic-sm")} Hồ sơ sức khỏe</a>
    <a class="pop-item" href="#/settings">${ic("settings", "ic-sm")} Cài đặt tài khoản</a>
    <button class="pop-item" id="popLogout">${ic("log-out", "ic-sm")} Đăng xuất</button>`;
  $("#popLogout").onclick = doLogout;
  icons();
}

export function refreshHeader() {
  const g = $("#greetName"); if (!g) return;
  g.textContent = displayName();
  $("#avatarBtn").textContent = displayName().trim().charAt(0).toUpperCase() || "C";
  $("#bellDot").hidden = notices().length === 0;
}

export function setActiveNav(path) {
  $$(".nav-item[data-nav]").forEach((a) => {
    const p = a.dataset.nav;
    const on = path === p || path.startsWith(p + "/") || (p === "/screening" && path === "/result");
    a.classList.toggle("active", on && !a.classList.contains("cta"));
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
}

/* ---------------- Khung công khai ---------------- */
export function publicFrame(content, { landing = false, active = "" } = {}) {
  const inApp = !!state.session;
  const link = (href, label, key, scroll) => `<a href="${href}" ${scroll ? `data-scroll="${scroll}"` : ""} class="${active === key ? "active" : ""}">${label}</a>`;
  return `<header class="pub-header" id="pubHeader">
    ${brandHTML("#/")}
    <button class="icon-btn pub-toggle" id="pubToggle" aria-label="Mở menu" aria-expanded="false">${ic("menu")}</button>
    <nav class="pub-nav" aria-label="Điều hướng">
      ${link("#/", "Trang chủ", "home")}
      ${landing ? link("#/", "Giới thiệu", "", "about") + link("#/", "Tính năng", "", "features") + link("#/", "Cách sử dụng", "", "process") : ""}
      ${link("#/knowledge", "Kiến thức", "knowledge")}
    </nav>
    <div class="pub-actions">
      ${inApp
        ? `<a class="btn btn-sm" href="#/dashboard">Vào ứng dụng ${ic("arrow-right", "ic-sm")}</a>`
        : `<a class="btn btn-ghost btn-sm" href="#/login">Đăng nhập</a><a class="btn btn-sm" href="#/register">Bắt đầu ${ic("arrow-right", "ic-sm")}</a>`}
    </div>
  </header>
  <main id="pubMain">${content}</main>
  <footer class="pub-footer">
    <div class="cols"><div>${brandHTML("#/")}<p>Hỗ trợ sàng lọc nguy cơ tim mạch bằng học máy và quản lý thông tin sức khỏe cá nhân.</p></div>
      <div class="links"><a href="#/" data-scroll="about">Giới thiệu</a><a href="#/" data-scroll="features">Tính năng</a><a href="#/knowledge">Kiến thức</a><a href="#/login">Đăng nhập</a></div></div>
    <div class="legal"><span>© ${new Date().getFullYear()} CardioScreen</span><span>${esc(DISCLAIMER)}</span></div>
  </footer>`;
}

export function bindPublic(root) {
  const header = $("#pubHeader", root);
  $("#pubToggle", root)?.addEventListener("click", () => {
    const open = header.classList.toggle("open");
    $("#pubToggle", root).setAttribute("aria-expanded", open);
  });
  $$("[data-scroll]", root).forEach((a) => a.addEventListener("click", (e) => {
    const id = a.dataset.scroll;
    const go = () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    header?.classList.remove("open");
    if ((location.hash || "#/") === "#/" || location.hash === "") { e.preventDefault(); go(); }
    else { sessionStorage.setItem("cs_scroll", id); }
  }));
}
