// Diễn giải kết quả mô hình. Chỉ có 2 nhãn của mô hình – KHÔNG tự tạo mức nguy cơ thấp/trung bình/cao.
import { state } from "./state.js";
import { num } from "./ui.js";

export const statusOf = (prediction) => prediction === 1
  ? { flagged: true, tone: "amber", icon: "triangle-alert", badge: "Cần chú ý", headline: "Mô hình ghi nhận dấu hiệu cần được đánh giá thêm" }
  : { flagged: false, tone: "green", icon: "circle-check", badge: "Chưa ghi nhận dấu hiệu", headline: "Mô hình chưa ghi nhận dấu hiệu đáng chú ý" };

export const badgeHTML = (prediction) => { const s = statusOf(prediction); return `<span class="badge ${s.tone}">${s.badge}</span>`; };

/** Hiển thị giá trị của một đặc trưng: nhãn tùy chọn cho trường phân loại, hoặc "giá trị + đơn vị". */
export function fmtFeature(name, value) {
  const f = state.schema?.fields.find((x) => x.name === name);
  if (!f || value == null) return value ?? "—";
  if (f.type === "select") return f.options.find((o) => Number(o.value) === Number(value))?.label ?? String(value);
  return `${num(value, 2)} ${f.unit || ""}`.trim();
}
