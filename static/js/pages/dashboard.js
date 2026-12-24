// Dashboard: nhiều khu vực, chỉ hiển thị dữ liệu thật của tài khoản đang đăng nhập.
import { $, ic, esc, fmtDate, fmtDateTime, recordCode, num } from "../ui.js";
import { state, displayName } from "../state.js";
import { loadProfile, loadHistory } from "../data.js";
import { heartSVG } from "../heart.js";
import { statusOf, badgeHTML } from "../result-meta.js";
import { lineChart, barChart, chartCard, rangeText, timeSeries, monthlyCounts } from "../charts.js";
import { ARTICLES, catLabel } from "../data/articles.js";

const EDU = ["cac-yeu-to-nguy-co", "dau-hieu-canh-bao", "van-dong-an-toan"];

export async function renderDashboard({ view, alive }) {
  const [profile, history] = await Promise.all([loadProfile(), loadHistory()]);
  if (!alive()) return;
  const last = history[0];
  const st = last ? statusOf(last.prediction) : null;

  const stat = (icon, tone, label, value, desc, href) => `<${href ? `a href="${href}"` : "div"} class="card stat-card ${href ? "link-card" : ""}">
    <span class="tile-icon ${tone}">${ic(icon)}</span><div><span class="stat-label">${label}</span><strong class="stat-value">${value}</strong><span class="stat-desc">${desc}</span></div></${href ? "a" : "div"}>`;

  const bp = timeSeries(history, (r) => r.input_data?.trestbps);
  const chol = timeSeries(history, (r) => r.input_data?.chol);
  const months = monthlyCounts(history);
  const few = (n) => `<p class="muted">Cần ít nhất 2 lần sàng lọc đã lưu để vẽ biểu đồ này.${n ? ` Hiện có ${n}.` : ""}</p>`;

  view.innerHTML = `
  <section class="welcome card">
    <div class="welcome-copy">
      <span class="eyebrow">Tổng quan sức khỏe</span>
      <h1>Xin chào, ${esc(displayName())}</h1>
      <p>${history.length ? "Theo dõi các lần sàng lọc và cập nhật hồ sơ để có cái nhìn đầy đủ về sức khỏe tim mạch của bạn." : "Hãy bắt đầu bằng lần sàng lọc đầu tiên. Bạn sẽ cần 13 chỉ số sức khỏe; nhiều chỉ số có trong phiếu kết quả khám gần nhất."}</p>
      <div class="hero-actions"><a class="btn btn-teal" href="#/screening">${ic("heart-pulse", "ic-sm")} Thực hiện sàng lọc mới</a>${profile ? "" : `<a class="btn btn-white-outline" href="#/profile">Hoàn thiện hồ sơ</a>`}</div>
    </div>
    <div class="welcome-heart">${heartSVG()}</div>
  </section>

  <section aria-label="Tổng quan" class="stat-grid">
    ${stat("calendar-check", "blue", "Lần sàng lọc gần nhất", last ? fmtDate(last.created_at) : "Chưa có", last ? fmtDateTime(last.created_at).split(" · ")[1] + " · " + recordCode(last.id) : "Bạn chưa thực hiện lần nào", last ? "#/history/" + last.id : "#/screening")}
    ${stat(st ? st.icon : "file-heart", st ? st.tone : "navy", "Kết quả gần nhất", st ? st.badge : "—", st ? "Nhãn dự đoán của mô hình" : "Chưa có kết quả", last ? "#/history/" + last.id : null)}
    ${stat("layers", "", "Tổng số lần sàng lọc", String(history.length), history.length ? "Đã lưu trong tài khoản" : "Chưa có bản ghi nào", "#/history")}
    ${stat("user-round-check", "navy", "Cập nhật hồ sơ", profile ? fmtDate(profile.updated_at) : "Chưa cập nhật", profile ? "Lần chỉnh sửa gần nhất" : "Hồ sơ sức khỏe còn trống", "#/profile")}
  </section>

  ${history.length ? `
  <section aria-label="Thống kê" class="section-block">
    <div class="block-head"><h2>Thống kê sức khỏe</h2><a href="#/stats" class="more">Xem chi tiết ${ic("arrow-right", "ic-sm")}</a></div>
    <div class="charts-grid">
      ${chartCard({ id: "cMonth", title: "Lịch sử sàng lọc", sub: `Số lần mỗi tháng · 6 tháng gần nhất`, icon: "chart-column" })}
      ${chartCard({ id: "cBp", title: "Huyết áp tâm thu", sub: bp.rows.length >= 2 ? `Đơn vị: mmHg · ${rangeText(bp.rows)}` : "Đơn vị: mmHg", icon: "activity", body: bp.rows.length >= 2 ? null : few(bp.rows.length) })}
      ${chartCard({ id: "cChol", title: "Cholesterol toàn phần", sub: chol.rows.length >= 2 ? `Đơn vị: mg/dL · ${rangeText(chol.rows)}` : "Đơn vị: mg/dL", icon: "droplet", body: chol.rows.length >= 2 ? null : few(chol.rows.length) })}
    </div>
  </section>

  <section aria-label="Sàng lọc gần đây" class="section-block">
    <div class="card">
      <div class="card-head"><div><h2>Sàng lọc gần đây</h2><p>${Math.min(5, history.length)} trong ${history.length} lần gần nhất</p></div><a class="btn btn-outline btn-sm" href="#/history">Xem tất cả</a></div>
      <ul class="recent-list">${history.slice(0, 5).map((r) => `<li><span class="tile-icon ${statusOf(r.prediction).tone}">${ic(statusOf(r.prediction).icon)}</span>
        <div class="r-main"><b>${recordCode(r.id)}</b><span class="muted">${fmtDateTime(r.created_at)}</span></div>${badgeHTML(r.prediction)}
        <a class="btn btn-ghost btn-sm" href="#/history/${r.id}">Xem chi tiết ${ic("chevron-right", "ic-sm")}</a></li>`).join("")}</ul>
    </div>
  </section>` : `
  <section class="section-block"><div class="card"><div class="empty">
    <div class="tile-icon">${ic("heart-pulse")}</div><h3>Chưa có dữ liệu sàng lọc</h3>
    <p>Khi bạn thực hiện và lưu kết quả đầu tiên, biểu đồ và danh sách lịch sử sẽ xuất hiện ở đây. Chúng tôi không hiển thị dữ liệu mẫu.</p>
    <a class="btn btn-teal" href="#/screening">Thực hiện lần sàng lọc đầu tiên</a></div></div></section>`}

  <section aria-label="Kiến thức" class="section-block">
    <div class="block-head"><h2>Kiến thức sức khỏe</h2><a href="#/knowledge" class="more">Xem tất cả ${ic("arrow-right", "ic-sm")}</a></div>
    <div class="edu-grid">${EDU.map((s) => ARTICLES.find((a) => a.slug === s)).map((a) => `<a class="card edu-card link-card" href="#/knowledge/${a.slug}"><span class="edu-cover ${a.tone}">${ic(a.icon, "ic-lg")}</span><span class="badge teal">${catLabel(a.category)}</span><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p></a>`).join("")}</div>
  </section>`;

  if (!history.length) return;
  barChart($("#cMonth", view), {
    labels: months.map((m) => m.label), stacked: true, yTitle: "Số lần sàng lọc", xTitle: "Tháng",
    series: [{ label: "Chưa ghi nhận dấu hiệu", data: months.map((m) => m.clear) }, { label: "Cần chú ý", data: months.map((m) => m.flagged) }],
  });
  if (bp.rows.length >= 2) lineChart($("#cBp", view), { labels: bp.labels, titles: bp.titles, series: [{ label: "Huyết áp tâm thu (mmHg)", data: bp.data }], yTitle: "mmHg", xTitle: "Ngày sàng lọc" });
  if (chol.rows.length >= 2) lineChart($("#cChol", view), { labels: chol.labels, titles: chol.titles, series: [{ label: "Cholesterol (mg/dL)", data: chol.data }], yTitle: "mg/dL", xTitle: "Ngày sàng lọc" });
}
