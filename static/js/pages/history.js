// Lịch sử sàng lọc: bảng kết hợp timeline, tìm kiếm, lọc thời gian, phân trang, xóa có xác nhận.
import { $, $$, ic, icons, esc, fmtDate, fmtDateTime, recordCode, num, toast, confirmDialog } from "../ui.js";
import { loadHistory, deleteRecord } from "../data.js";
import { statusOf, badgeHTML } from "../result-meta.js";

const PAGE = 10;

export async function renderHistory({ view, alive }) {
  let all = await loadHistory(true);
  if (!alive()) return;
  const S = { q: "", range: "all", result: "all", page: 1 };

  if (!all.length) {
    view.innerHTML = `<div class="page-head"><div><h1>Lịch sử sàng lọc</h1><p>Các lần sàng lọc đã lưu trong tài khoản của bạn.</p></div></div>
    <div class="card"><div class="empty"><div class="tile-icon">${ic("history")}</div><h3>Chưa có lần sàng lọc nào được lưu</h3><p>Sau khi thực hiện sàng lọc và bấm “Lưu kết quả”, các bản ghi sẽ xuất hiện tại đây.</p><a class="btn btn-teal" href="#/screening">Thực hiện sàng lọc</a></div></div>`;
    return;
  }

  view.innerHTML = `<div class="page-head"><div><h1>Lịch sử sàng lọc</h1><p>Xem lại dữ liệu đã nhập và kết quả của từng lần sàng lọc.</p></div><a class="btn btn-teal" href="#/screening">${ic("plus", "ic-sm")} Sàng lọc mới</a></div>
  <div class="card">
    <div class="toolbar">
      <div class="search-box">${ic("search", "ic-sm")}<input class="input" id="hq" type="search" placeholder="Tìm theo mã, ngày (dd/mm/yyyy) hoặc kết quả…" aria-label="Tìm kiếm lịch sử"></div>
      <select class="select" id="hrange" aria-label="Lọc theo thời gian"><option value="all">Mọi thời gian</option><option value="30">30 ngày qua</option><option value="90">90 ngày qua</option><option value="365">12 tháng qua</option></select>
      <select class="select" id="hres" aria-label="Lọc theo kết quả"><option value="all">Mọi kết quả</option><option value="1">Cần chú ý</option><option value="0">Chưa ghi nhận dấu hiệu</option></select>
    </div>
    <div id="hlist"></div>
  </div>`;

  const filtered = () => {
    const q = S.q.trim().toLowerCase(), now = Date.now();
    return all.filter((r) => {
      if (S.range !== "all" && now - new Date(r.created_at) > +S.range * 864e5) return false;
      if (S.result !== "all" && String(r.prediction) !== S.result) return false;
      if (q) { const hay = [recordCode(r.id), fmtDate(r.created_at), statusOf(r.prediction).badge, statusOf(r.prediction).headline].join(" ").toLowerCase(); if (!hay.includes(q)) return false; }
      return true;
    });
  };

  function draw() {
    const rows = filtered(), pages = Math.max(1, Math.ceil(rows.length / PAGE));
    S.page = Math.min(S.page, pages);
    const slice = rows.slice((S.page - 1) * PAGE, S.page * PAGE);
    const box = $("#hlist", view);
    if (!rows.length) {
      box.innerHTML = `<div class="empty"><div class="tile-icon">${ic("search-x")}</div><h3>Không có bản ghi phù hợp</h3><p>Thử đổi từ khóa hoặc bộ lọc.</p></div>`;
      return icons();
    }
    box.innerHTML = `<div class="tbl-wrap"><table class="tl-table"><thead><tr><th class="tl-col"><span class="sr-only">Dòng thời gian</span></th><th>Mã lần sàng lọc</th><th>Ngày thực hiện</th><th>Kết quả dự đoán</th><th>Trạng thái</th><th class="right">Thao tác</th></tr></thead>
      <tbody>${slice.map((r) => { const s = statusOf(r.prediction); return `<tr>
        <td class="tl-col"><span class="tl-dot ${s.tone}"></span></td>
        <td data-label="Mã"><a href="#/history/${r.id}"><b>${recordCode(r.id)}</b></a></td>
        <td data-label="Ngày thực hiện">${fmtDateTime(r.created_at)}</td>
        <td data-label="Kết quả dự đoán">Nhãn ${r.prediction}${r.prediction_score != null ? ` <span class="muted">· điểm ${num(r.prediction_score, 3)}</span>` : ""}</td>
        <td data-label="Trạng thái">${badgeHTML(r.prediction)}</td>
        <td class="right actions"><a class="btn btn-outline btn-sm" href="#/history/${r.id}">Xem chi tiết</a><button class="icon-btn btn-icon-danger" data-del="${r.id}" aria-label="Xóa bản ghi ${recordCode(r.id)}">${ic("trash-2", "ic-sm")}</button></td></tr>`; }).join("")}</tbody></table></div>
      <div class="pager"><span class="muted">${rows.length} bản ghi · trang ${S.page}/${pages}</span><div>
        <button class="btn btn-outline btn-sm" id="pPrev" ${S.page <= 1 ? "disabled" : ""}>${ic("chevron-left", "ic-sm")} Trước</button>
        <button class="btn btn-outline btn-sm" id="pNext" ${S.page >= pages ? "disabled" : ""}>Sau ${ic("chevron-right", "ic-sm")}</button></div></div>`;
    icons();
    $("#pPrev", view).onclick = () => { S.page--; draw(); };
    $("#pNext", view).onclick = () => { S.page++; draw(); };
    $$("[data-del]", view).forEach((b) => b.onclick = async () => {
      const id = b.dataset.del;
      if (!await confirmDialog({ title: "Xóa bản ghi này?", message: `Bản ghi ${recordCode(id)} sẽ bị xóa vĩnh viễn khỏi lịch sử của bạn.`, confirmText: "Xóa bản ghi", danger: true })) return;
      try { await deleteRecord(id); all = await loadHistory(true); toast("Đã xóa bản ghi.", "success"); if (!box.isConnected) return; if (!all.length) return renderHistory({ view, alive }); draw(); }
      catch (err) { toast("Không xóa được: " + err.message, "error"); }
    });
  }

  $("#hq", view).oninput = (e) => { S.q = e.target.value; S.page = 1; draw(); };
  $("#hrange", view).onchange = (e) => { S.range = e.target.value; S.page = 1; draw(); };
  $("#hres", view).onchange = (e) => { S.result = e.target.value; S.page = 1; draw(); };
  draw();
}
