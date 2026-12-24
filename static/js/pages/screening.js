// Biểu mẫu sàng lọc nhiều bước – đúng 13 đặc trưng, đúng cách mã hóa do backend (feature_schema.py) định nghĩa.
import { $, $$, ic, icons, esc, setLoading, confirmDialog, toast, EMERGENCY_HTML, num } from "../ui.js";
import { state, setResult } from "../state.js";
import { loadProfile, insertRecord } from "../data.js";
import { predict, loadHealth, loadSchema } from "../api.js";
import { getSession } from "../auth.js";
import { navigate } from "../router.js";
import { setErr, clearErrs, focusFirstError } from "../forms.js";
import { fmtFeature } from "../result-meta.js";

const DRAFT = "cs_draft";
const MMOL = 38.67; // 1 mmol/L cholesterol ≈ 38,67 mg/dL

export async function renderScreening({ view, alive }) {
  if (!state.schema) { try { state.schema = await loadSchema(); } catch { /* xử lý bên dưới */ } }
  if (!state.schema) {
    view.innerHTML = `<div class="card"><div class="empty"><div class="tile-icon amber">${ic("server-off")}</div><h3>Không tải được định nghĩa 13 chỉ số</h3><p>Máy chủ chưa phản hồi. Hãy kiểm tra Flask đang chạy rồi thử lại.</p><button class="btn" onclick="location.reload()">Thử lại</button></div></div>`;
    return;
  }
  const [profile, health] = await Promise.all([loadProfile().catch(() => null), loadHealth().catch(() => null)]);
  if (!alive()) return;

  const schema = state.schema;
  const fields = Object.fromEntries((schema.fields || []).map((f) => [f.name, f]));
  const steps = schema.steps || [];
  const REVIEW = steps.length;
  const modelReady = health?.model?.ready ?? null;

  let draft = {};
  try { draft = JSON.parse(sessionStorage.getItem(DRAFT) || "{}"); } catch { /* bỏ qua */ }
  const S = { step: Math.min(draft.step || 0, REVIEW), raw: draft.raw || {}, cholUnit: draft.cholUnit || "mg" };
  const save = () => { try { sessionStorage.setItem(DRAFT, JSON.stringify(S)); } catch { /* bỏ qua */ } };

  /* ---- chuyển đổi giá trị ---- */
  const toNumber = (s) => { const t = String(s ?? "").trim().replace(",", "."); return t === "" || isNaN(Number(t)) ? NaN : Number(t); };
  function valueOf(name) {
    const f = fields[name], raw = S.raw[name];
    if (!f || raw === undefined || raw === "") return null;
    const n = toNumber(raw);
    if (Number.isNaN(n)) return NaN;
    if (name === "chol" && S.cholUnit === "mmol") return Math.round(n * MMOL);
    return n;
  }
  function fieldError(name) {
    const f = fields[name], v = valueOf(name);
    if (!f) return "";
    if (v === null) return "Vui lòng nhập giá trị.";
    if (Number.isNaN(v)) return "Giá trị phải là số.";
    if (f.type === "select") return f.options.some((o) => Number(o.value) === v) ? "" : "Lựa chọn không hợp lệ.";
    if (f.integer && !Number.isInteger(v)) return "Vui lòng nhập số nguyên.";
    if (v < f.min || v > f.max) return name === "chol" && S.cholUnit === "mmol"
      ? `Giá trị cần nằm trong khoảng ${num(f.min / MMOL, 1)}–${num(f.max / MMOL, 1)} mmol/L.`
      : `Giá trị cần nằm trong khoảng ${f.min}–${f.max} ${f.unit}.`;
    return "";
  }
  const stepErrors = (i) => steps[i].fields.map((n) => [n, fieldError(n)]).filter(([, e]) => e);

  /* ---- vẽ giao diện ---- */
  function fieldHTML(name) {
    const f = fields[name], raw = S.raw[name] ?? "";
    let control;
    if (f.type === "select") {
      control = `<select class="select" id="${name}" name="${name}"><option value="">Chọn…</option>${f.options.map((o) => `<option value="${o.value}" ${String(raw) === String(o.value) ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`;
    } else {
      const unit = name === "chol"
        ? `<select class="select unit-select" id="cholUnit" aria-label="Đơn vị cholesterol"><option value="mg" ${S.cholUnit === "mg" ? "selected" : ""}>mg/dL</option><option value="mmol" ${S.cholUnit === "mmol" ? "selected" : ""}>mmol/L</option></select>`
        : `<span class="unit">${esc(f.unit)}</span>`;
      control = `<div class="input-group"><input class="input" id="${name}" name="${name}" inputmode="decimal" autocomplete="off" placeholder="${esc(f.placeholder || "")}" value="${esc(raw)}">${unit}</div>`;
    }
    const range = f.type === "number" ? `<div class="hint">${name === "chol" && S.cholUnit === "mmol" ? `Khoảng hợp lệ: ${num(f.min / MMOL, 1)}–${num(f.max / MMOL, 1)} mmol/L` : `Khoảng hợp lệ: ${f.min}–${f.max} ${f.unit}`}</div>` : "";
    return `<div class="field" data-field="${name}"><div class="label-row"><label for="${name}">${esc(f.label)}<span class="req" aria-hidden="true">*</span></label>
      <button type="button" class="help-btn" aria-expanded="false" aria-controls="help-${name}" aria-label="Giải thích: ${esc(f.label)}">?</button></div>
      ${control}<div class="help-text" id="help-${name}">${esc(f.help)}</div>${range}<div class="field-error" role="alert"></div></div>`;
  }

  const stepper = () => `<div class="stepper" aria-label="Tiến trình">
    <div class="progress" role="progressbar" aria-valuemin="1" aria-valuemax="${REVIEW + 1}" aria-valuenow="${S.step + 1}"><span style="width:${((S.step + 1) / (REVIEW + 1)) * 100}%"></span></div>
    <ol>${[...steps.map((s) => s.title), "Xem lại & gửi"].map((t, i) => `<li class="${i < S.step ? "done" : i === S.step ? "current" : ""}"><span class="sn">${i < S.step ? ic("check", "ic-sm") : i + 1}</span><span class="st">${esc(t)}</span></li>`).join("")}</ol></div>`;

  function reviewHTML() {
    return steps.map((s, i) => `<div class="review-group"><div class="rg-head"><h3>${esc(s.title)}</h3><button type="button" class="btn btn-ghost btn-sm" data-edit="${i}">${ic("pencil", "ic-sm")} Sửa</button></div>
      <dl class="review-list">${s.fields.map((n) => `<div><dt>${esc(fields[n].label)}</dt><dd>${esc(fmtFeature(n, valueOf(n)))}</dd></div>`).join("")}</dl></div>`).join("");
  }

  function draw(focus = true) {
    const onReview = S.step === REVIEW;
    const hasHint = S.step === 0 && profile && (profile.birth_year || profile.sex === "nam" || profile.sex === "nu");
    view.innerHTML = `
    <div class="page-head"><div><h1>Sàng lọc tim mạch</h1><p>Nhập 13 chỉ số sức khỏe theo 3 bước, kiểm tra lại rồi gửi đến mô hình. Mỗi chỉ số có giải thích — bấm dấu <b>?</b> nếu chưa rõ.</p></div></div>
    ${EMERGENCY_HTML}
    ${modelReady === false ? `<div class="alert alert-warn" style="margin-top:14px">${ic("triangle-alert")}<div><b>Mô hình chưa sẵn sàng.</b> ${esc(health.model.error || "")} Bạn vẫn có thể nhập dữ liệu, nhưng chưa thể gửi sàng lọc.</div></div>` : ""}
    <section class="card form-card" aria-live="polite">
      ${stepper()}
      <h2 class="step-title">${onReview ? "Xem lại thông tin trước khi gửi" : `Bước ${S.step + 1}: ${esc(steps[S.step].title)}`}</h2>
      ${onReview ? `<p class="muted step-sub">Kiểm tra kỹ 13 chỉ số. Hệ thống sẽ gửi đúng các giá trị này đến mô hình, không tự thay đổi hay bổ sung thông tin nào khác.</p>${reviewHTML()}`
        : `${hasHint ? `<div class="alert alert-info" style="margin-bottom:18px">${ic("info")}<div style="flex:1">Bạn có thể lấy tuổi và giới tính từ hồ sơ sức khỏe (hãy kiểm tra lại cho đúng).</div><button type="button" class="btn btn-outline btn-sm" id="fillProfile">Lấy từ hồ sơ</button></div>` : ""}
        <form id="stepForm" novalidate><div class="form-grid">${steps[S.step].fields.map(fieldHTML).join("")}</div></form>`}
      <div id="formMsg"></div>
      <div class="step-actions">
        <button type="button" class="btn btn-outline" id="backBtn" ${S.step === 0 ? "disabled" : ""}>${ic("arrow-left", "ic-sm")} Quay lại</button>
        ${onReview ? `<button type="button" class="btn btn-teal" id="submitBtn" ${modelReady === false ? "disabled" : ""}>${ic("file-heart", "ic-sm")} Thực hiện sàng lọc</button>`
          : `<button type="button" class="btn" id="nextBtn">${S.step === REVIEW - 1 ? "Xem lại" : "Tiếp tục"} ${ic("arrow-right", "ic-sm")}</button>`}
      </div>
    </section>
    <p class="muted center-note">Kết quả chỉ mang tính chất tham khảo và hỗ trợ sàng lọc, không thay thế chẩn đoán hoặc tư vấn của bác sĩ.</p>`;
    icons();
    bind();
    if (focus) $("#stepForm input, #stepForm select", view)?.focus({ preventScroll: true });
  }

  function bind() {
    const form = $("#stepForm", view), msg = $("#formMsg", view);
    $$(".help-btn", view).forEach((b) => b.onclick = () => {
      const t = $("#" + b.getAttribute("aria-controls"), view), open = !t.classList.contains("open");
      t.classList.toggle("open", open); b.setAttribute("aria-expanded", open);
    });
    if (form) {
      form.addEventListener("input", (e) => {
        const n = e.target.name; if (!n) return;
        S.raw[n] = e.target.value; save();
        setErr(form, n, "");
      });
      $("#cholUnit", view)?.addEventListener("change", (e) => {
        const old = S.cholUnit, now = e.target.value, cur = toNumber(S.raw.chol);
        if (!Number.isNaN(cur) && old !== now) S.raw.chol = String(now === "mmol" ? +(cur / MMOL).toFixed(1) : Math.round(cur * MMOL));
        S.cholUnit = now; save(); draw(false); $("#chol", view).focus();
      });
      form.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("#nextBtn", view).click(); } });
    }
    $("#fillProfile", view)?.addEventListener("click", () => {
      if (profile.birth_year) {
        const age = new Date().getFullYear() - Number(profile.birth_year);
        if (age >= 0 && age <= 120) S.raw.age = String(age);
      }
      if (profile.sex === "nam") S.raw.sex = "1";
      else if (profile.sex === "nu") S.raw.sex = "0";
      save(); draw(false); toast("Đã điền từ hồ sơ. Hãy kiểm tra lại.", "success");
    });
    $("#backBtn", view).onclick = () => { S.step = Math.max(0, S.step - 1); save(); draw(); window.scrollTo({ top: 0, behavior: "smooth" }); };
    $("#nextBtn", view)?.addEventListener("click", () => {
      clearErrs(form);
      const errs = stepErrors(S.step);
      errs.forEach(([n, e]) => setErr(form, n, e));
      if (errs.length) return focusFirstError(form);
      S.step++; save(); draw(); window.scrollTo({ top: 0, behavior: "smooth" });
    });
    $$("[data-edit]", view).forEach((b) => b.onclick = () => { S.step = +b.dataset.edit; save(); draw(); });
    $("#submitBtn", view)?.addEventListener("click", submit);
  }

  async function submit(e) {
    const btn = e.currentTarget, msg = $("#formMsg", view);
    for (let i = 0; i < steps.length; i++) {
      if (stepErrors(i).length) {
        S.step = i; draw();
        const f = $("#stepForm", view);
        stepErrors(i).forEach(([n, er]) => setErr(f, n, er));
        return focusFirstError(f);
      }
    }
    const ok = await confirmDialog({
      title: "Thực hiện sàng lọc?",
      message: "Hệ thống sẽ gửi 13 chỉ số bạn đã nhập tới mô hình và lưu kết quả vào lịch sử. Kết quả chỉ mang tính tham khảo, không phải chẩn đoán.",
      confirmText: "Thực hiện sàng lọc",
      cancelText: "Kiểm tra lại",
    });
    if (!ok) return;

    const input = {};
    (schema.order || []).forEach((n) => { input[n] = valueOf(n); });
    setLoading(btn, true);
    msg.innerHTML = "";

    try {
      const session = await getSession();
      if (!session) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
      const res = await predict(input, session.access_token);

      const finalInput = (res && typeof res.input === "object" && res.input && Object.keys(res.input).length > 0)
        ? res.input
        : input;
      const predVal = res.prediction ?? (res.prediction_result === "1" ? 1 : res.prediction_result === "0" ? 0 : res.prediction_result);
      const scoreVal = res.score ?? res.decision_function ?? res.risk_probability ?? null;

      let saved = false;
      let savedId = null;
      let createdAt = new Date().toISOString();

      try {
        const row = await insertRecord({
          input_data: finalInput,
          prediction: predVal,
          prediction_score: scoreVal,
        });
        saved = true;
        savedId = row.id;
        createdAt = row.created_at || createdAt;
        toast("Đã thực hiện sàng lọc và lưu vào lịch sử.", "success");
      } catch (saveErr) {
        toast("Đã có kết quả nhưng chưa lưu được lịch sử: " + saveErr.message, "error");
      }

      setResult({
        input: finalInput,
        prediction: predVal,
        score: scoreVal,
        created_at: createdAt,
        saved,
        savedId,
      });
      try { sessionStorage.removeItem(DRAFT); } catch { /* bỏ qua */ }
      navigate("/result");
    } catch (err) {
      setLoading(btn, false);
      if (err.fields) {
        const bad = Object.keys(err.fields), i = steps.findIndex((s) => s.fields.some((n) => bad.includes(n)));
        if (i >= 0) {
          S.step = i; draw();
          const f = $("#stepForm", view);
          bad.forEach((n) => setErr(f, n, err.fields[n]));
          focusFirstError(f);
          return;
        }
      }
      $("#formMsg", view).innerHTML = `<div class="alert alert-danger" role="alert">${ic("circle-alert")}<div><b>Chưa thực hiện được sàng lọc.</b> ${esc(err.message)}<br><span class="muted-inv">Không có kết quả nào được tạo hoặc lưu vào lịch sử.</span></div></div>`;
      icons();
    }
  }

  draw(false);
}