// Thống kê sức khỏe: chỉ vẽ từ các bản ghi đã lưu; không có biểu đồ dự báo dài hạn.
import { $, ic, num } from "../ui.js";
import { loadHistory } from "../data.js";
import { lineChart, barChart, chartCard, rangeText, timeSeries, monthlyCounts } from "../charts.js";
import { statusOf } from "../result-meta.js";

export async function renderStats({ view, alive }) {
  const history = await loadHistory(true);
  if (!alive()) return;
  const head = `<div class="page-head"><div><h1>Thống kê sức khỏe</h1><p>Biểu đồ được tạo từ các lần sàng lọc bạn đã lưu. Hệ thống không tạo dữ liệu mẫu và không có biểu đồ dự báo 5 hay 10 năm.</p></div></div>`;

  if (!history.length) {
    view.innerHTML = head + `<div class="card"><div class="empty"><div class="tile-icon">${ic("chart-line")}</div><h3>Chưa đủ dữ liệu để thống kê</h3><p>Hãy thực hiện và lưu ít nhất một lần sàng lọc. Biểu đồ theo thời gian cần từ 2 lần trở lên.</p><a class="btn btn-teal" href="#/screening">Thực hiện sàng lọc</a></div></div>`;
    return;
  }

  const bp = timeSeries(history, (r) => r.input_data?.trestbps);
  const chol = timeSeries(history, (r) => r.input_data?.chol);
  const hr = timeSeries(history, (r) => r.input_data?.thalach);
  const res = timeSeries(history, (r) => r.prediction);
  const months = monthlyCounts(history, 12);
  const flagged = history.filter((r) => r.prediction === 1).length;
  const few = `<p class="muted">Chưa đủ dữ liệu: cần ít nhất 2 lần sàng lọc đã lưu.</p>`;
  const ok = (s) => s.rows.length >= 2;

  view.innerHTML = head + `
  <div class="stat-grid three">
    <div class="card stat-card"><span class="tile-icon">${ic("layers")}</span><div><span class="stat-label">Tổng số lần sàng lọc</span><strong class="stat-value">${history.length}</strong><span class="stat-desc">${rangeText(history)}</span></div></div>
    <div class="card stat-card"><span class="tile-icon amber">${ic("triangle-alert")}</span><div><span class="stat-label">Lần có nhãn “Cần chú ý”</span><strong class="stat-value">${flagged}</strong><span class="stat-desc">trên ${history.length} lần đã lưu</span></div></div>
    <div class="card stat-card"><span class="tile-icon green">${ic("circle-check")}</span><div><span class="stat-label">Lần “Chưa ghi nhận dấu hiệu”</span><strong class="stat-value">${history.length - flagged}</strong><span class="stat-desc">trên ${history.length} lần đã lưu</span></div></div>
  </div>
  <div class="charts-grid two">
    ${chartCard({ id: "sMonth", title: "Số lần sàng lọc theo tháng", sub: "Đơn vị: lần · 12 tháng gần nhất", icon: "chart-column", height: 260 })}
    ${chartCard({ id: "sRes", title: "Kết quả qua các lần sàng lọc", sub: ok(res) ? `Nhãn dự đoán · ${rangeText(res.rows)}` : "Nhãn dự đoán", icon: "file-heart", height: 260, body: ok(res) ? null : few })}
    ${chartCard({ id: "sBp", title: "Huyết áp tâm thu theo thời gian", sub: ok(bp) ? `Đơn vị: mmHg · ${rangeText(bp.rows)}` : "Đơn vị: mmHg", icon: "activity", height: 260, body: ok(bp) ? null : few })}
    ${chartCard({ id: "sChol", title: "Cholesterol toàn phần theo thời gian", sub: ok(chol) ? `Đơn vị: mg/dL · ${rangeText(chol.rows)}` : "Đơn vị: mg/dL", icon: "droplet", height: 260, body: ok(chol) ? null : few })}
    ${chartCard({ id: "sHr", title: "Nhịp tim tối đa theo thời gian", sub: ok(hr) ? `Đơn vị: lần/phút · ${rangeText(hr.rows)}` : "Đơn vị: lần/phút", icon: "heart-pulse", height: 260, body: ok(hr) ? null : few })}
  </div>
  <p class="muted center-note">Các giá trị lấy đúng từ dữ liệu đầu vào đã lưu của mỗi lần sàng lọc. Kết quả chỉ mang tính tham khảo.</p>`;

  barChart($("#sMonth", view), { labels: months.map((m) => m.label), stacked: true, xTitle: "Tháng", yTitle: "Số lần",
    series: [{ label: "Chưa ghi nhận dấu hiệu", data: months.map((m) => m.clear) }, { label: "Cần chú ý", data: months.map((m) => m.flagged) }] });
  if (ok(res)) lineChart($("#sRes", view), { labels: res.labels, titles: res.titles, stepped: true, yMin: -0.2, yMax: 1.2, xTitle: "Ngày sàng lọc", yTitle: "Nhãn mô hình",
    yTicks: (v) => (v === 1 ? "Cần chú ý" : v === 0 ? "Chưa ghi nhận" : ""), series: [{ label: "Nhãn dự đoán (0 = chưa ghi nhận, 1 = cần chú ý)", data: res.data }] });
  if (ok(bp)) lineChart($("#sBp", view), { labels: bp.labels, titles: bp.titles, xTitle: "Ngày sàng lọc", yTitle: "mmHg", series: [{ label: "Huyết áp tâm thu (mmHg)", data: bp.data }] });
  if (ok(chol)) lineChart($("#sChol", view), { labels: chol.labels, titles: chol.titles, xTitle: "Ngày sàng lọc", yTitle: "mg/dL", series: [{ label: "Cholesterol (mg/dL)", data: chol.data }] });
  if (ok(hr)) lineChart($("#sHr", view), { labels: hr.labels, titles: hr.titles, xTitle: "Ngày sàng lọc", yTitle: "lần/phút", series: [{ label: "Nhịp tim tối đa (lần/phút)", data: hr.data }] });
}
