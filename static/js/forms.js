// Thành phần biểu mẫu dùng chung (nhãn, lỗi, hiện/ẩn mật khẩu) để mọi form có cùng kích thước & căn chỉnh.
import { esc, ic, icons, $, $$ } from "./ui.js";

export const fld = ({ name, label, type = "text", value = "", placeholder = "", autocomplete = "", required = true, hint = "", attrs = "" }) =>
  `<div class="field" data-field="${name}"><label for="${name}">${esc(label)}${required ? '<span class="req" aria-hidden="true">*</span>' : ""}</label>
  <input class="input" id="${name}" name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="${autocomplete}" ${attrs}>
  ${hint ? `<div class="hint">${esc(hint)}</div>` : ""}<div class="field-error" role="alert"></div></div>`;

export const pwField = ({ name, label, autocomplete = "current-password", hint = "" }) =>
  `<div class="field" data-field="${name}"><label for="${name}">${esc(label)}<span class="req" aria-hidden="true">*</span></label>
  <div class="pw-wrap"><input class="input" id="${name}" name="${name}" type="password" autocomplete="${autocomplete}" placeholder="••••••••">
  <button type="button" class="pw-toggle" aria-label="Hiện mật khẩu">${ic("eye")}</button></div>
  ${hint ? `<div class="hint">${esc(hint)}</div>` : ""}<div class="field-error" role="alert"></div></div>`;

export const selectField = ({ name, label, options, value = "", required = false, placeholder = "Chọn…", hint = "" }) =>
  `<div class="field" data-field="${name}"><label for="${name}">${esc(label)}${required ? '<span class="req" aria-hidden="true">*</span>' : ""}</label>
  <select class="select" id="${name}" name="${name}"><option value="">${esc(placeholder)}</option>${options.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
  ${hint ? `<div class="hint">${esc(hint)}</div>` : ""}<div class="field-error" role="alert"></div></div>`;

export function bindPw(root) {
  $$(".pw-toggle", root).forEach((b) => {
    b.onclick = () => {
      const i = b.previousElementSibling, show = i.type === "password";
      i.type = show ? "text" : "password";
      b.innerHTML = ic(show ? "eye-off" : "eye");
      b.setAttribute("aria-label", show ? "Ẩn mật khẩu" : "Hiện mật khẩu");
      icons();
    };
  });
}

export function setErr(root, name, msg) {
  const f = $(`[data-field="${name}"]`, root); if (!f) return;
  f.classList.toggle("invalid", !!msg);
  const e = $(".field-error", f); if (e) e.textContent = msg || "";
  const i = $("input,select", f); if (i) i.setAttribute("aria-invalid", String(!!msg));
}
export const clearErrs = (root) => $$("[data-field]", root).forEach((f) => setErr(root, f.dataset.field, ""));
export const val = (root, name) => ($(`[name="${name}"]`, root)?.value ?? "").trim();
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Focus vào ô lỗi đầu tiên. */
export function focusFirstError(root) { $(".field.invalid input, .field.invalid select", root)?.focus(); }
