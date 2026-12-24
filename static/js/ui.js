// Tiện ích giao diện dùng chung: escape, icon, toast, modal, định dạng.
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Icon Lucide: trả về thẻ <i>, sau đó gọi icons() để thay bằng SVG. */
export const ic = (name, cls = "") => `<i data-lucide="${name}" class="ic ${cls}"></i>`;
export function icons() { window.lucide?.createIcons(); }

export function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}
export function fmtDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) + " · " +
    d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}
export const recordCode = (id) => "CS-" + String(id).replace(/-/g, "").slice(0, 8).toUpperCase();

export function toast(message, type = "info") {
  const root = $("#toasts");
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.setAttribute("role", type === "error" ? "alert" : "status");
  el.innerHTML = `${ic(type === "success" ? "circle-check" : type === "error" ? "circle-alert" : "info")}<span>${esc(message)}</span>`;
  root.appendChild(el);
  icons();
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 260); }, type === "error" ? 6000 : 3800);
}

/** Hộp thoại xác nhận → Promise<boolean>. */
export function confirmDialog({ title, message, confirmText = "Xác nhận", cancelText = "Hủy", danger = false }) {
  return new Promise((resolve) => {
    const back = document.createElement("div");
    back.className = "modal-back";
    back.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><h3 id="mt">${esc(title)}</h3><p>${esc(message)}</p>
      <div class="actions"><button class="btn btn-outline" data-r="0">${esc(cancelText)}</button><button class="btn ${danger ? "btn-danger-solid" : ""}" data-r="1">${esc(confirmText)}</button></div></div>`;
    const done = (v) => { document.removeEventListener("keydown", onKey); back.remove(); resolve(v); };
    const onKey = (e) => { if (e.key === "Escape") done(false); };
    back.addEventListener("click", (e) => { if (e.target === back) done(false); const b = e.target.closest("[data-r]"); if (b) done(b.dataset.r === "1"); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(back);
    back.querySelector("[data-r='1']").focus();
  });
}

export const setLoading = (btn, on) => { btn.classList.toggle("loading", on); btn.disabled = on; };

export function showError(el, msg) {
  el.innerHTML = msg ? `<div class="alert alert-danger" role="alert">${ic("circle-alert")}<div>${esc(msg)}</div></div>` : "";
  icons();
}

export function pageLoading(text = "Đang tải dữ liệu…") {
  return `<div class="page-loading"><div class="spinner"></div><span>${esc(text)}</span></div>`;
}

/** Số thập phân kiểu Việt Nam: "1,5". */
export const num = (v, d = 2) => (v == null ? "—" : Number(v).toLocaleString("vi-VN", { maximumFractionDigits: d }));

export const EMERGENCY_HTML = `<div class="alert alert-danger" role="note">${ic("siren")}<div><b>Khi có dấu hiệu cấp cứu, hãy gọi 115 ngay.</b> Đau ngực dữ dội hoặc kéo dài, khó thở, ngất xỉu, vã mồ hôi lạnh, đau lan ra tay/hàm/lưng — đừng chờ kết quả sàng lọc, hãy tìm trợ giúp y tế khẩn cấp.</div></div>`;
export const DISCLAIMER = "Kết quả chỉ mang tính chất tham khảo và hỗ trợ sàng lọc, không thay thế chẩn đoán hoặc tư vấn của bác sĩ.";
