// Biểu đồ Chart.js tối giản, nhất quán. Chỉ vẽ từ dữ liệu thực đã lưu.
import { fmtDate, fmtDateTime, ic, esc } from "./ui.js";

let live = [];
export function destroyCharts() { live.forEach((c) => c.destroy()); live = []; }

const TEAL = "#159B91", NAVY = "#123B50", AMBER = "#d9902a", GRID = "#e8eef3", MUTED = "#64748B";

function baseOptions({ xTitle, yTitle, legend = true, yMin, yMax, yTicks, titles, integerY }) {
  return {
    responsive: true, maintainAspectRatio: false, animation: { duration: 700 },
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: legend, position: "bottom", labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, color: MUTED, font: { size: 12 }, padding: 14 } },
      tooltip: { backgroundColor: NAVY, padding: 10, cornerRadius: 8, callbacks: titles ? { title: (items) => titles[items[0].dataIndex] } : {} },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: MUTED, maxRotation: 0, autoSkip: true, maxTicksLimit: 7, font: { size: 11 } }, title: { display: !!xTitle, text: xTitle, color: MUTED, font: { size: 11 } } },
      y: { min: yMin, max: yMax, grid: { color: GRID }, border: { display: false },
        ticks: { color: MUTED, font: { size: 11 }, precision: 0, ...(yTicks ? { callback: yTicks, stepSize: 1 } : {}), ...(integerY ? { stepSize: 1 } : {}) },
        title: { display: !!yTitle, text: yTitle, color: MUTED, font: { size: 11 } } },
    },
  };
}

export function lineChart(canvas, { labels, titles, series, xTitle, yTitle, yMin, yMax, yTicks, stepped = false }) {
  const colors = [TEAL, NAVY];
  const c = new Chart(canvas, {
    type: "line",
    data: { labels, datasets: series.map((s, i) => ({ label: s.label, data: s.data, borderColor: colors[i], backgroundColor: colors[i], pointBackgroundColor: "#fff", pointBorderColor: colors[i], pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 6, tension: stepped ? 0 : .25, stepped, borderWidth: 2.5 })) },
    options: baseOptions({ xTitle, yTitle, yMin, yMax, yTicks, titles }),
  });
  live.push(c); return c;
}

export function barChart(canvas, { labels, series, xTitle, yTitle, stacked = false }) {
  const colors = [TEAL, AMBER];
  const opt = baseOptions({ xTitle, yTitle, integerY: true, yMin: 0 });
  if (stacked) { opt.scales.x.stacked = true; opt.scales.y.stacked = true; }
  const c = new Chart(canvas, {
    type: "bar",
    data: { labels, datasets: series.map((s, i) => ({ label: s.label, data: s.data, backgroundColor: colors[i], borderRadius: 6, maxBarThickness: 38 })) },
    options: opt,
  });
  live.push(c); return c;
}

export function setupChartDefaults() {
  if (window.Chart) { Chart.defaults.font.family = '"Inter",system-ui,sans-serif'; Chart.defaults.color = MUTED; }
}

/** Khoảng thời gian dữ liệu, ví dụ "12/09/2026 – 12/12/2026". */
export function rangeText(records) {
  if (!records.length) return "";
  const ds = records.map((r) => new Date(r.created_at)).sort((a, b) => a - b);
  const a = fmtDate(ds[0]), b = fmtDate(ds[ds.length - 1]);
  return a === b ? a : `${a} – ${b}`;
}

/** Chuẩn bị chuỗi thời gian (cũ → mới) từ lịch sử. */
export function timeSeries(history, pick) {
  const rows = [...history].sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).filter((r) => pick(r) != null);
  return { rows, labels: rows.map((r) => new Date(r.created_at).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" })), titles: rows.map((r) => fmtDateTime(r.created_at)), data: rows.map(pick) };
}

export function monthlyCounts(history, months = 6) {
  const now = new Date(), out = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ key: d.getFullYear() * 12 + d.getMonth(), label: `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`, flagged: 0, clear: 0 });
  }
  history.forEach((r) => {
    const d = new Date(r.created_at), k = d.getFullYear() * 12 + d.getMonth();
    const m = out.find((x) => x.key === k);
    if (m) (r.prediction === 1 ? m.flagged++ : m.clear++);
  });
  return out;
}

/** Thẻ biểu đồ: tiêu đề, đơn vị + khoảng thời gian, và khung canvas. `body` thay canvas khi chưa đủ dữ liệu. */
export function chartCard({ id, title, sub, icon = "activity", body = null, height = 230 }) {
  return `<article class="card chart-card"><div class="card-head"><div><h3>${esc(title)}</h3><p>${esc(sub)}</p></div><span class="tile-icon">${ic(icon)}</span></div>
  ${body ? `<div class="chart-empty">${body}</div>` : `<div class="chart-box" style="height:${height}px"><canvas id="${id}" role="img" aria-label="${esc(title)}"></canvas></div>`}</article>`;
}
