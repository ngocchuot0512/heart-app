// Trang giới thiệu: không hiển thị số liệu thống kê hay tỷ lệ chính xác khi chưa có dữ liệu thực.
import { ic, DISCLAIMER, esc } from "../ui.js";
import { state } from "../state.js";
import { heartSVG } from "../heart.js";
import { ARTICLES } from "../data/articles.js";

const GROUPS = [
  { title: "Thông tin cơ bản", icon: "user-round", items: ["Tuổi", "Giới tính"] },
  { title: "Chỉ số sức khỏe", icon: "activity", items: ["Huyết áp tâm thu khi nghỉ", "Cholesterol toàn phần", "Đường huyết lúc đói", "Nhịp tim tối đa"] },
  { title: "Thông tin chuyên môn", icon: "stethoscope", items: ["Loại đau ngực", "Điện tâm đồ khi nghỉ", "Đau thắt ngực khi vận động", "Chênh xuống đoạn ST (oldpeak)", "Độ dốc đoạn ST (slope)", "Số mạch máu chính (ca)", "Xạ hình thallium (thal)"] },
];

export function renderLanding({ view }) {
  const cta = state.session ? "#/screening" : "#/register";
  const feat = [
    ["layout-dashboard", "Tổng quan trực quan", "Dashboard gom lời chào, lối tắt sàng lọc, tóm tắt gần đây. Biểu đồ chỉ xuất hiện khi bạn đã có dữ liệu thật."],
    ["list-checks", "Biểu mẫu 13 chỉ số", "Nhập từng bước, có đơn vị, giải thích thuật ngữ, kiểm tra dữ liệu và màn hình xem lại trước khi gửi."],
    ["file-heart", "Kết quả dễ hiểu", "Hiển thị nhãn dự đoán của mô hình, dữ liệu đã nhập, giới hạn của mô hình và hướng dẫn theo dõi."],
    ["lock-keyhole", "Hồ sơ riêng tư", "Thông tin cá nhân và lịch sử chỉ thuộc tài khoản của bạn, được bảo vệ bằng xác thực và phân quyền theo hàng dữ liệu."],
    ["history", "Lịch sử & thống kê", "Xem lại từng lần sàng lọc, theo dõi huyết áp, cholesterol và kết quả theo thời gian."],
    ["book-open", "Kiến thức đáng tin cậy", "Bài viết có nguồn tham khảo từ các tổ chức y tế uy tín, viết dễ hiểu cho người không chuyên."],
  ];
  const steps = [
    ["Tạo tài khoản", "Đăng ký và đăng nhập để dữ liệu được lưu theo tài khoản cá nhân."],
    ["Cập nhật hồ sơ", "Điền thông tin cá nhân, chiều cao, cân nặng, tiền sử và thói quen."],
    ["Thực hiện sàng lọc", "Nhập 13 chỉ số theo đúng yêu cầu của mô hình, xem lại rồi xác nhận."],
    ["Xem và lưu kết quả", "Đọc phần giải thích, lưu kết quả và xem lại trong lịch sử."],
  ];
  view.innerHTML = `
  <section class="hero">
    <div class="hero-copy">
      <span class="eyebrow"><span class="pulse"></span> Sàng lọc sức khỏe tim mạch</span>
      <h1>Chủ động theo dõi,<br><em>bảo vệ sức khỏe</em><br>tim mạch.</h1>
      <p class="lead">CardioScreen hỗ trợ bạn ghi nhận thông tin sức khỏe, sàng lọc nguy cơ tim mạch bằng mô hình học máy (SVM) và theo dõi kết quả qua từng lần thực hiện.</p>
      <div class="hero-actions"><a class="btn btn-teal" href="${cta}">Bắt đầu sàng lọc ${ic("arrow-up-right", "ic-sm")}</a><a class="btn btn-outline" href="#/" data-scroll="about">${ic("play", "ic-sm")} Tìm hiểu thêm</a></div>
      <p class="trust">${ic("shield-check", "ic-sm")} Thông tin rõ ràng · Dễ sử dụng · Hỗ trợ theo dõi cá nhân</p>
    </div>
    <div class="hero-visual">
      <div class="hero-heart">${heartSVG()}</div>
      <div class="float-card fc-1"><span class="tile-icon">${ic("activity")}</span><span><b>Theo dõi sức khỏe</b><small>Hồ sơ và lịch sử cá nhân</small></span></div>
      <div class="float-card fc-2"><span class="tile-icon navy">${ic("heart-pulse")}</span><span><b>Hỗ trợ sàng lọc</b><small>13 chỉ số, giải thích rõ ràng</small></span></div>
    </div>
  </section>

  <div class="strip">${ic("info")}<p>CardioScreen là công cụ <b>hỗ trợ sàng lọc</b>, không phải hệ thống chẩn đoán bệnh. ${esc(DISCLAIMER)}</p></div>

  <section class="section" id="about">
    <div class="section-head"><span class="eyebrow">Về CardioScreen</span><h2>Hiểu dữ liệu sức khỏe.<br><em>Chủ động hơn mỗi ngày.</em></h2><p>Một không gian tập trung để bạn quản lý thông tin sức khỏe tim mạch và xem lại kết quả sàng lọc của mình.</p></div>
    <div class="grid-3">
      ${[["cpu", "Sàng lọc có hỗ trợ AI", "Tiếp nhận các chỉ số đầu vào và gửi đến mô hình học máy để tạo kết quả dự đoán mang tính tham khảo."],
         ["clipboard-list", "Hồ sơ sức khỏe cá nhân", "Lưu thông tin cơ bản, chỉ số cơ thể và tiền sử sức khỏe để thuận tiện cập nhật những lần sau."],
         ["history", "Lịch sử sàng lọc", "Xem lại các lần thực hiện, dữ liệu đã nhập và kết quả tương ứng trong tài khoản của bạn."]]
        .map(([i, t, d], k) => `<article class="card about-card ${k === 0 ? "dark" : ""}"><span class="tile-icon">${ic(i)}</span><h3>${t}</h3><p>${d}</p><span class="num">0${k + 1}</span></article>`).join("")}
    </div>
  </section>

  <section class="section tinted" id="features">
    <div class="section-head"><span class="eyebrow">Không gian sức khỏe của bạn</span><h2>Mọi thông tin cần thiết,<br><em>trong một trải nghiệm thống nhất.</em></h2><p>Thiết kế ưu tiên khả năng đọc, thao tác rõ ràng và nhất quán trên mọi thiết bị.</p></div>
    <div class="grid-3">${feat.map(([i, t, d]) => `<article class="card feat-card"><span class="tile-icon">${ic(i)}</span><h3>${t}</h3><p>${d}</p></article>`).join("")}</div>

    <div class="indicator-band">
      <div><span class="eyebrow">Đầu vào của mô hình</span><h3>13 chỉ số được sử dụng để sàng lọc</h3><p>Các chỉ số này được nhập theo đúng thứ tự và cách mã hóa của mô hình hiện có. Nhiều chỉ số chuyên môn có thể lấy từ phiếu kết quả khám của bạn.</p></div>
      <div class="ind-groups">${GROUPS.map((g) => `<div class="ind-group"><h4>${ic(g.icon, "ic-sm")} ${g.title}</h4><ul>${g.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div>
    </div>
  </section>

  <section class="section" id="process">
    <div class="section-head"><span class="eyebrow">Quy trình sử dụng</span><h2>Bắt đầu đơn giản,<br><em>theo dõi có hệ thống.</em></h2></div>
    <ol class="steps">${steps.map(([t, d], i) => `<li class="step"><span class="step-n">0${i + 1}</span><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol>
  </section>

  <section class="section tinted" id="knowledge">
    <div class="section-head"><span class="eyebrow">Góc kiến thức</span><h2>Kiến thức đúng giúp<br><em>chăm sóc tim mạch tốt hơn.</em></h2><p>Tìm hiểu yếu tố nguy cơ, dấu hiệu cảnh báo, dinh dưỡng và vận động qua các bài viết có nguồn tham khảo.</p></div>
    <div class="grid-3">${ARTICLES.filter((a) => ["cac-yeu-to-nguy-co", "dau-hieu-canh-bao", "che-do-an-tot-cho-tim"].includes(a.slug)).map((a) => `<a class="card feat-card link-card" href="#/knowledge/${a.slug}"><span class="tile-icon ${a.tone}">${ic(a.icon)}</span><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p><span class="more">Đọc bài viết ${ic("arrow-right", "ic-sm")}</span></a>`).join("")}</div>
  </section>

  <section class="section"><div class="cta-box">
    <div><span class="eyebrow light">CardioScreen</span><h2>Bắt đầu quan tâm đến<br>sức khỏe tim mạch của bạn.</h2><p>Tạo tài khoản miễn phí để lưu hồ sơ và lịch sử sàng lọc của riêng bạn.</p></div>
    <a class="btn btn-white" href="${cta}">${state.session ? "Thực hiện sàng lọc" : "Tạo tài khoản"} ${ic("arrow-up-right", "ic-sm")}</a>
  </div></section>`;
}
