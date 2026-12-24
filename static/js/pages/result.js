// Trang kết quả sàng lọc (kết quả mới chạy) và chi tiết một bản ghi lịch sử – dùng chung một bộ hiển thị.
import { $, ic, icons, esc, fmtDateTime, recordCode, num, toast, setLoading, confirmDialog, EMERGENCY_HTML, DISCLAIMER } from "../ui.js";
import { state, getResult, setResult, clearResult } from "../state.js";
import { insertRecord, getRecord, deleteRecord, getPreviousRecord } from "../data.js";
import { loadSchema } from "../api.js";
import { statusOf, fmtFeature } from "../result-meta.js";
import { navigate } from "../router.js";

const FLAGGED_RECO = [
  ["stethoscope", "Đặt lịch khám chuyên khoa tim mạch", "để được thăm khám, làm điện tâm đồ và các xét nghiệm cần thiết nhằm đánh giá đầy đủ."],
  ["file-text", "Mang theo kết quả này và các phiếu xét nghiệm", "khi gặp bác sĩ để trao đổi cụ thể về tình trạng của bạn."],
  ["activity", "Theo dõi huyết áp, cholesterol, đường huyết", "định kỳ và ghi lại để so sánh theo thời gian."],
  ["ban", "Không tự dùng thuốc hoặc tự điều trị", "dựa trên kết quả sàng lọc này."],
];
const CLEAR_RECO = [
  ["calendar-check", "Khám sức khỏe định kỳ", "theo hướng dẫn của bác sĩ. Kết quả này không loại trừ bệnh tim."],
  ["stethoscope", "Đi khám sớm nếu có triệu chứng", "như đau tức ngực, khó thở, hồi hộp, choáng váng — dù kết quả sàng lọc ra sao."],
  ["footprints", "Duy trì lối sống lành mạnh", "ăn uống cân đối, vận động đều đặn, không hút thuốc, hạn chế rượu bia, ngủ đủ giấc."],
];

async function ensureSchema() {
  if (state.schema?.fields && state.schema?.steps) return state.schema;
  try {
    state.schema = await loadSchema();
  } catch {
    /* giữ nguyên nếu lỗi mạng */
  }
  return state.schema;
}

function analyzeDetails(input) {
  const d = input && typeof input === "object" ? input : {};
  const notes = [];
  const questions = [];
  let severityCount = 0;

  const bp = Number(d.trestbps);
  if (!Number.isNaN(bp)) {
    if (bp >= 140) {
      severityCount += 2;
      notes.push(`Huyết áp nghỉ ${bp} mmHg cao hơn mốc tham chiếu thông thường (< 140 mmHg).`);
      questions.push("Huyết áp nghỉ hiện tại có cần theo dõi ABPM hoặc đánh giá điều trị hạ áp không?");
    } else if (bp >= 120) {
      severityCount += 1;
      notes.push(`Huyết áp nghỉ ${bp} mmHg ở mức tiền tăng huyết áp / cần theo dõi.`);
    }
  }

  const chol = Number(d.chol);
  if (!Number.isNaN(chol)) {
    if (chol >= 240) {
      severityCount += 2;
      notes.push(`Cholesterol huyết thanh ${chol} mg/dL ở ngưỡng cao (≥ 240 mg/dL).`);
      questions.push("Em/tôi có cần làm bộ mỡ máu đầy đủ (LDL, HDL, Triglyceride) và đánh giá nguy cơ mảng xơ vữa không?");
    } else if (chol >= 200) {
      severityCount += 1;
      notes.push(`Cholesterol huyết thanh ${chol} mg/dL ở ngưỡng ranh giới cao (200–239 mg/dL).`);
    }
  }

  if (Number(d.fbs) === 1) {
    severityCount += 1;
    notes.push("Đường huyết lúc đói > 120 mg/dL (fbs = 1).");
    questions.push("Cần kiểm tra HbA1c hoặc nghiệm pháp dung nạp đường huyết không?");
  }

  if (Number(d.exang) === 1) {
    severityCount += 2;
    notes.push("Có ghi nhận đau ngực khi gắng sức (exang = 1).");
    questions.push("Triệu chứng đau khi gắng sức có cần làm nghiệm pháp gắng sức hoặc siêu âm tim không?");
  }

  const oldpeak = Number(d.oldpeak);
  if (!Number.isNaN(oldpeak) && oldpeak >= 1.5) {
    severityCount += 2;
    notes.push(`Độ chênh xuống ST do gắng sức (oldpeak = ${oldpeak}) đáng chú ý.`);
  }

  const ca = Number(d.ca);
  if (!Number.isNaN(ca) && ca > 0) {
    severityCount += 2;
    notes.push(`Có ${ca} mạch vành chính ghi nhận trên chụp mạch huỳnh quang (ca > 0).`);
    questions.push(`Với ghi nhận ${ca} mạch vành chính (ca = ${ca}), phác đồ theo dõi/can thiệp phù hợp là gì?`);
  }

  const restecg = Number(d.restecg);
  if (!Number.isNaN(restecg) && restecg > 0) {
    severityCount += 1;
    notes.push(`Điện tâm đồ nghỉ có bất thường (restecg = ${restecg}).`);
  }

  if (!notes.length) {
    notes.push("Không có chỉ số đơn lẻ nào vượt ngưỡng cảnh báo thường gặp nổi bật; hãy kết hợp với triệu chứng thực tế và thăm khám trực tiếp.");
  }
  if (!questions.length) {
    questions.push("Với các chỉ số hiện tại và triệu chứng thực tế, lịch khám sức khỏe tim mạch định kỳ phù hợp là khi nào?");
  }

  return { notes, questions, severityCount };
}

function comparisonHTML(currentInput, prevRec) {
  if (!prevRec?.input_data) return "";
  const prev = prevRec.input_data;
  const keys = [
    ["trestbps", "Huyết áp nghỉ", "mmHg"],
    ["chol", "Cholesterol", "mg/dL"],
    ["thalach", "Nhịp tim tối đa", "bpm"],
    ["oldpeak", "Chênh xuống ST", ""],
  ];
  const rows = keys
    .map(([k, label, unit]) => {
      const a = Number(currentInput?.[k]);
      const b = Number(prev?.[k]);
      if (Number.isNaN(a) || Number.isNaN(b)) return "";
      const diff = +(a - b).toFixed(2);
      const sign = diff > 0 ? `+${diff}` : `${diff}`;
      return `<li><b>${esc(label)}:</b> ${num(b)} → ${num(a)} ${esc(unit)} (${diff === 0 ? "không đổi" : sign})</li>`;
    })
    .filter(Boolean);
  if (!rows.length) return "";
  return `<div class="note" style="margin-top:12px">${ic("history", "ic-sm")}<div><b>So với lần trước (${esc(recordCode(prevRec.id))} · ${esc(fmtDateTime(prevRec.created_at))}):</b><ul class="bullets" style="margin-top:6px">${rows.join("")}</ul></div></div>`;
}

function groupedInputs(input) {
  const safeInput = input && typeof input === "object" ? input : {};
  const schema = state.schema;
  const hasSteps = Array.isArray(schema?.steps) && schema.steps.length > 0;
  const fieldList = Array.isArray(schema?.fields) ? schema.fields : [];

  const groups = hasSteps
    ? schema.steps.map((s) => ({
        title: s?.title || "Nhóm chỉ số",
        names: Array.isArray(s?.fields) ? s.fields : [],
      }))
    : [{ title: "Dữ liệu đã nhập", names: Object.keys(safeInput) }];

  return groups
    .map((g) => {
      const items = g.names
        .map((n) => {
          const label = fieldList.find((f) => f?.name === n)?.label || n;
          return `<div><dt>${esc(label)}</dt><dd>${esc(fmtFeature(n, safeInput[n]))}</dd></div>`;
        })
        .join("");
      return `<div class="sum-group"><h4>${esc(g.title)}</h4><dl>${items}</dl></div>`;
    })
    .join("");
}

function scoreAxis(score) {
  const R = Math.max(2, Math.ceil(Math.abs(score)) + 1);
  const pos = Math.min(97, Math.max(3, 50 + (score / R) * 50));
  const from = Math.min(50, pos), width = Math.abs(pos - 50);
  return `<div class="score-axis" role="img" aria-label="Điểm đầu ra SVM ${num(score, 3)} trên trục từ ${-R} đến ${R}">
    <div class="axis-track"><span class="axis-fill ${score > 0 ? "pos" : "neg"}" style="left:${from}%;width:${width}%"></span><span class="axis-zero"></span><span class="axis-marker" style="left:${pos}%"></span></div>
    <div class="axis-labels"><span>−${R}</span><span>0 · ranh giới quyết định</span><span>+${R}</span></div>
    <div class="axis-sides"><span>◀ phía nhãn 0 (chưa ghi nhận)</span><span>phía nhãn 1 (cần chú ý) ▶</span></div></div>`;
}

function buildSummaryText(rec, st, details) {
  const lines = [
    `CardioScreen - Kết quả sàng lọc (${rec.id ? recordCode(rec.id) : "mới"})`,
    `Thời gian: ${fmtDateTime(rec.created_at)}`,
    `Nhãn mô hình: ${st.badge}`,
    `Điểm đầu ra: ${rec.score != null ? num(rec.score, 3) : "Không có"}`,
    "Điểm đáng chú ý:",
    ...details.notes.map((n) => `- ${n}`),
    "Lưu ý: Chỉ mang tính tham khảo, không thay thế chẩn đoán của bác sĩ.",
  ];
  return lines.join("\n");
}

function paint(view, rec, mode, prevRec = null) {
  const st = statusOf(rec.prediction);
  const saved = mode === "record" || rec.saved;
  const code = rec.id ? recordCode(rec.id) : null;
  const details = analyzeDetails(rec.input);
  const mismatch = !st.flagged && details.severityCount >= 3;
  const text = st.flagged
    ? "Dựa trên 13 chỉ số bạn đã nhập, mô hình học máy phân loại hồ sơ này vào nhóm có dấu hiệu cần được đánh giá thêm. Đây không phải là chẩn đoán bệnh."
    : "Dựa trên 13 chỉ số bạn đã nhập, mô hình chưa phân loại hồ sơ này vào nhóm có dấu hiệu đáng chú ý. Điều này không đồng nghĩa với việc bạn không mắc bệnh tim.";
  const reco = st.flagged ? FLAGGED_RECO : CLEAR_RECO;

  view.innerHTML = `
  <div class="page-head"><div>
    <div class="crumbs">${mode === "record" ? `<a href="#/history">Lịch sử sàng lọc</a> / ${code}` : `<a href="#/screening">Sàng lọc tim mạch</a> / Kết quả`}</div>
    <h1>Kết quả sàng lọc</h1>
    <p class="meta-line">${ic("calendar-clock", "ic-sm")} ${fmtDateTime(rec.created_at)} ${code ? ` · ${ic("hash", "ic-sm")} ${code}` : ""} · <span class="badge ${saved ? "teal" : ""}">${saved ? "Đã lưu vào lịch sử" : "Chưa lưu"}</span></p>
  </div></div>

  ${mismatch ? `<div class="alert alert-warn" style="margin-bottom:16px">${ic("triangle-alert")}<div><b>Lưu ý đối chiếu lâm sàng:</b> Mô hình trả nhãn 0 nhưng hồ sơ có nhiều thông số ngoài ngưỡng tham chiếu. Nên ưu tiên thăm khám trực tiếp và không chủ quan.</div></div>` : ""}

  <div class="result-grid">
    <section class="card result-hero ${st.tone}" aria-labelledby="rh">
      <div class="rh-icon">${ic(st.icon, "ic-lg")}</div>
      <span class="eyebrow">Kết quả dự đoán của mô hình</span>
      <h2 id="rh">${st.headline}</h2>
      <p>${text}</p>
      <span class="badge ${st.tone}">${st.badge}</span>
    </section>

    <section class="card" aria-labelledby="viz">
      <div class="card-head"><div><h2 id="viz">Trực quan hóa kết quả</h2><p>Mô hình SVM phân loại hồ sơ vào một trong hai nhóm.</p></div><span class="tile-icon">${ic("chart-bar")}</span></div>
      <div class="class-track" role="img" aria-label="Nhãn dự đoán: ${st.badge}">
        <div class="seg ${!st.flagged ? "on green" : ""}"><b>Nhãn 0</b><span>Chưa ghi nhận dấu hiệu</span></div>
        <div class="seg ${st.flagged ? "on amber" : ""}"><b>Nhãn 1</b><span>Cần chú ý</span></div>
      </div>
      ${rec.score != null ? `<h3 class="sub-h">Điểm đầu ra của mô hình <span class="num-pill">${num(rec.score, 3)}</span></h3>${scoreAxis(rec.score)}
        <p class="note">${ic("info", "ic-sm")}<span>Đây là khoảng cách tới ranh giới quyết định của SVM (decision function), <b>chưa được hiệu chỉnh</b>. Nó <b>không phải xác suất mắc bệnh</b> và không dùng để chia mức nguy cơ thấp/trung bình/cao.</span></p>`
        : `<p class="note">${ic("info", "ic-sm")}<span>Mô hình này không cung cấp điểm đầu ra; chỉ hiển thị nhãn dự đoán.</span></p>`}
    </section>
  </div>

  <section class="card section-block" aria-labelledby="ana">
    <div class="card-head"><div><h2 id="ana">Điểm chỉ số đáng chú ý</h2><p>Đối chiếu nhanh các thông số nổi bật từ 13 đặc trưng bạn đã nhập (chỉ mang tính tham khảo).</p></div><span class="tile-icon amber">${ic("activity")}</span></div>
    <ul class="bullets">${details.notes.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    ${comparisonHTML(rec.input, prevRec)}
  </section>

  <section class="card section-block" aria-labelledby="inp">
    <div class="card-head"><div><h2 id="inp">Dữ liệu đầu vào</h2><p>13 chỉ số đã được gửi tới mô hình, đúng thứ tự và cách mã hóa.</p></div><span class="tile-icon navy">${ic("clipboard-list")}</span></div>
    <div class="sum-grid">${groupedInputs(rec.input)}</div>
  </section>

  <div class="two-col section-block">
    <section class="card" aria-labelledby="exp">
      <div class="card-head"><div><h2 id="exp">Giải thích kết quả</h2></div><span class="tile-icon blue">${ic("lightbulb")}</span></div>
      <ul class="bullets">
        <li><b>Mô hình làm gì?</b> So sánh 13 chỉ số của bạn với các mẫu mà mô hình đã học từ một bộ dữ liệu nghiên cứu, rồi đưa ra một trong hai nhãn.</li>
        <li><b>Giới hạn:</b> Mô hình chỉ dựa trên 13 chỉ số, không biết toàn bộ bệnh sử, triệu chứng hiện tại hay kết quả thăm khám. Nó có thể dự đoán sai theo cả hai hướng.</li>
        <li><b>Dự đoán ≠ chẩn đoán:</b> Chỉ bác sĩ mới có thể kết luận một người có mắc bệnh tim hay không sau khi thăm khám và làm xét nghiệm.</li>
      </ul>
    </section>
    <section class="card" aria-labelledby="rec">
      <div class="card-head"><div><h2 id="rec">Khuyến nghị & câu hỏi cho bác sĩ</h2></div><span class="tile-icon green">${ic("clipboard-check")}</span></div>
      <ul class="reco-list">${reco.map(([i, b, t]) => `<li>${ic(i, "ic-sm")}<span><b>${b}</b> ${t}</span></li>`).join("")}</ul>
      <div class="note" style="margin-top:10px">${ic("help-circle", "ic-sm")}<div><b>Gợi ý trao đổi khi đi khám:</b><ul class="bullets" style="margin-top:6px">${details.questions.map((q) => `<li>"${esc(q)}"</li>`).join("")}</ul></div></div>
      <a class="more" href="#/knowledge">Đọc thêm về chăm sóc tim mạch ${ic("arrow-right", "ic-sm")}</a>
    </section>
  </div>

  <div class="section-block">${EMERGENCY_HTML}</div>
  <p class="disclaimer-line">${ic("shield-alert", "ic-sm")} ${esc(DISCLAIMER)}</p>

  <div class="result-actions no-print">
    ${mode === "new" && !saved ? `<button class="btn btn-teal" id="saveBtn">${ic("save", "ic-sm")} Lưu kết quả</button>` : ""}
    ${mode === "new" && saved ? `<a class="btn btn-teal" href="#/history/${rec.id}">${ic("badge-check", "ic-sm")} Xem bản ghi đã lưu</a>` : ""}
    <button class="btn btn-outline" type="button" id="copyBtn">${ic("copy", "ic-sm")} Sao chép tóm tắt</button>
    <button class="btn btn-outline" type="button" id="printBtn">${ic("printer", "ic-sm")} In / Lưu PDF</button>
    <a class="btn btn-outline" href="#/history">${ic("history", "ic-sm")} Xem lịch sử</a>
    <a class="btn btn-outline" href="#/screening" id="newBtn">${ic("heart-pulse", "ic-sm")} Thực hiện sàng lọc mới</a>
    <a class="btn btn-ghost" href="#/dashboard">${ic("layout-dashboard", "ic-sm")} Về Dashboard</a>
    ${mode === "record" ? `<button class="btn btn-danger" id="delBtn" style="margin-left:auto">${ic("trash-2", "ic-sm")} Xóa bản ghi</button>` : ""}
  </div>`;
  icons();

  $("#copyBtn", view)?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText(rec, st, details));
      toast("Đã sao chép tóm tắt kết quả.", "success");
    } catch {
      toast("Không thể truy cập clipboard trên trình duyệt này.", "error");
    }
  });
  $("#printBtn", view)?.addEventListener("click", () => window.print());
  $("#newBtn", view)?.addEventListener("click", () => { if (mode === "new") clearResult(); });
  $("#saveBtn", view)?.addEventListener("click", async (e) => {
    const btn = e.currentTarget; setLoading(btn, true);
    try {
      const row = await insertRecord({ input_data: rec.input, prediction: rec.prediction, prediction_score: rec.score });
      const next = { ...rec, saved: true, id: row.id, savedId: row.id, created_at: row.created_at };
      setResult(next);
      toast("Đã lưu kết quả vào lịch sử.", "success");
      const prevRec = await getPreviousRecord(next.created_at, next.id).catch(() => null);
      if (btn.isConnected) paint(view, next, "new", prevRec);
    } catch (err) { if (btn.isConnected) setLoading(btn, false); toast("Không lưu được kết quả: " + err.message, "error"); }
  });
  $("#delBtn", view)?.addEventListener("click", async () => {
    if (!await confirmDialog({ title: "Xóa bản ghi này?", message: `Bản ghi ${code} sẽ bị xóa vĩnh viễn khỏi lịch sử của bạn.`, confirmText: "Xóa bản ghi", danger: true })) return;
    try { await deleteRecord(rec.id); toast("Đã xóa bản ghi.", "success"); navigate("/history"); }
    catch (err) { toast("Không xóa được: " + err.message, "error"); }
  });
}

export async function renderResult({ view, alive }) {
  await ensureSchema();
  if (alive && !alive()) return;
  const r = getResult();
  if (!r) {
    view.innerHTML = `<div class="card"><div class="empty"><div class="tile-icon">${ic("file-heart")}</div><h3>Chưa có kết quả để hiển thị</h3><p>Hãy thực hiện sàng lọc để xem kết quả. Chúng tôi không hiển thị kết quả mẫu.</p><a class="btn btn-teal" href="#/screening">Thực hiện sàng lọc</a></div></div>`;
    return;
  }
  const prevRec = await getPreviousRecord(r.created_at, r.savedId).catch(() => null);
  if (alive && !alive()) return;
  paint(view, { ...r, id: r.savedId }, "new", prevRec);
}

export async function renderRecord({ view, params, alive }) {
  const [row] = await Promise.all([getRecord(params[0]), ensureSchema()]);
  if (!alive()) return;
  if (!row) {
    view.innerHTML = `<div class="card"><div class="empty"><div class="tile-icon amber">${ic("file-question")}</div><h3>Không tìm thấy bản ghi</h3><p>Bản ghi không tồn tại hoặc không thuộc tài khoản của bạn.</p><a class="btn btn-outline" href="#/history">Về lịch sử sàng lọc</a></div></div>`;
    return;
  }
  const prevRec = await getPreviousRecord(row.created_at, row.id).catch(() => null);
  if (!alive()) return;
  paint(view, { id: row.id, input: row.input_data, prediction: row.prediction, score: row.prediction_score, created_at: row.created_at }, "record", prevRec);
}