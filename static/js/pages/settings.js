// Cài đặt: tài khoản, mật khẩu, thông báo, quyền riêng tư, chính sách dữ liệu, đăng xuất.
import { $, ic, icons, esc, fmtDateTime, toast, setLoading, confirmDialog, showError } from "../ui.js";
import { state, user, getPrefs, setPrefs } from "../state.js";
import { loadProfile, loadHistory, deleteAllHistory } from "../data.js";
import { pwField, bindPw, setErr, clearErrs, focusFirstError } from "../forms.js";
import { updatePassword } from "../auth.js";
import { doLogout, refreshHeader } from "../shell.js";

export async function renderSettings({ view, alive }) {
  const u = user(), prefs = getPrefs();
  const provider = u?.app_metadata?.provider || "email";
  const usesPassword = provider === "email";

  view.innerHTML = `
  <div class="page-head"><div><h1>Cài đặt</h1><p>Quản lý tài khoản, thông báo và quyền riêng tư của bạn.</p></div></div>
  <div class="settings-grid">
    <section class="card"><div class="card-head"><div><h2>Thông tin tài khoản</h2></div><span class="tile-icon">${ic("user-round")}</span></div>
      <dl class="kv"><div><dt>Email</dt><dd>${esc(u?.email || "—")}</dd></div><div><dt>Phương thức đăng nhập</dt><dd>${provider === "email" ? "Email và mật khẩu" : esc(provider)}</dd></div>
      <div><dt>Ngày tạo tài khoản</dt><dd>${fmtDateTime(u?.created_at)}</dd></div><div><dt>Đăng nhập gần nhất</dt><dd>${fmtDateTime(u?.last_sign_in_at)}</dd></div></dl>
      <a class="btn btn-outline btn-sm" href="#/profile">Chỉnh sửa hồ sơ sức khỏe</a></section>

    <section class="card"><div class="card-head"><div><h2>Thay đổi mật khẩu</h2></div><span class="tile-icon navy">${ic("key-round")}</span></div>
      ${usesPassword ? `<form id="pwForm" class="stack" novalidate>${pwField({ name: "password", label: "Mật khẩu mới", autocomplete: "new-password", hint: "Tối thiểu 8 ký tự." })}${pwField({ name: "confirm", label: "Nhập lại mật khẩu mới", autocomplete: "new-password" })}<div id="pwMsg"></div><button class="btn" type="submit">Cập nhật mật khẩu</button></form>`
        : `<p class="muted">Tài khoản của bạn đăng nhập bằng ${esc(provider)} nên không có mật khẩu riêng trên CardioScreen.</p>`}</section>

    <section class="card"><div class="card-head"><div><h2>Quản lý thông báo</h2><p>Hiển thị trong biểu tượng chuông. Lưu trên thiết bị này.</p></div><span class="tile-icon amber">${ic("bell")}</span></div>
      <div class="stack">
        <label class="switch-row"><span><b>Nhắc hoàn thiện hồ sơ</b><small>Khi hồ sơ sức khỏe còn thiếu thông tin</small></span><input type="checkbox" class="switch" id="nProfile" ${prefs.remindProfile ? "checked" : ""}></label>
        <label class="switch-row"><span><b>Nhắc sàng lọc lại</b><small>Khi đã lâu kể từ lần sàng lọc gần nhất</small></span><input type="checkbox" class="switch" id="nRescreen" ${prefs.remindRescreen ? "checked" : ""}></label>
        <div class="field"><label for="nDays">Nhắc sau</label><select class="select" id="nDays" ${prefs.remindRescreen ? "" : "disabled"}>${[30, 90, 180].map((d) => `<option value="${d}" ${prefs.rescreenDays === d ? "selected" : ""}>${d} ngày</option>`).join("")}</select></div>
        <p class="hint">Hệ thống hiện chưa gửi thông báo qua email hoặc tin nhắn.</p></div></section>

    <section class="card"><div class="card-head"><div><h2>Quyền riêng tư & dữ liệu</h2></div><span class="tile-icon green">${ic("lock-keyhole")}</span></div>
      <ul class="bullets small"><li>Hồ sơ và lịch sử sàng lọc chỉ được truy cập bởi tài khoản của bạn nhờ phân quyền theo hàng dữ liệu (Row Level Security) trên Supabase.</li>
      <li>Khi sàng lọc, 13 chỉ số được gửi tới máy chủ CardioScreen để chạy mô hình. Kết quả chỉ được lưu khi bạn bấm “Lưu kết quả”.</li>
      <li>Dữ liệu chỉ dùng để cung cấp chức năng của ứng dụng, không dùng để chẩn đoán thay bác sĩ.</li></ul>
      <div class="btn-row"><button class="btn btn-outline btn-sm" id="exportBtn">${ic("download", "ic-sm")} Tải dữ liệu của tôi (JSON)</button><button class="btn btn-danger btn-sm" id="wipeBtn">${ic("trash-2", "ic-sm")} Xóa toàn bộ lịch sử</button></div></section>

    <section class="card span-2"><div class="card-head"><div><h2>Chính sách dữ liệu & giới hạn sử dụng</h2></div><span class="tile-icon blue">${ic("scroll-text")}</span></div>
      <div class="policy"><p><b>Mục đích:</b> CardioScreen là công cụ hỗ trợ sàng lọc, không phải hệ thống chẩn đoán. Kết quả chỉ mang tính chất tham khảo và không thay thế chẩn đoán hoặc tư vấn của bác sĩ.</p>
      <p><b>Dữ liệu lưu trữ:</b> thông tin hồ sơ bạn nhập, và các lần sàng lọc bạn chủ động lưu (13 chỉ số đầu vào, nhãn dự đoán, điểm đầu ra của mô hình, thời gian).</p>
      <p><b>Quyền của bạn:</b> bạn có thể sửa hồ sơ, xóa từng bản ghi hoặc toàn bộ lịch sử, và tải dữ liệu của mình bất cứ lúc nào. Để xóa hẳn tài khoản, hãy liên hệ quản trị viên hệ thống.</p>
      <p><b>Khẩn cấp:</b> nếu có đau ngực dữ dội, khó thở hoặc ngất xỉu, hãy gọi 115 ngay lập tức.</p></div></section>

    <section class="card span-2 logout-card"><div><h2>Đăng xuất</h2><p class="muted">Kết thúc phiên làm việc trên thiết bị này.</p></div><button class="btn btn-outline" id="logoutBtn2">${ic("log-out", "ic-sm")} Đăng xuất</button></section>
  </div>`;
  icons(); bindPw(view);

  const save = () => { setPrefs({ remindProfile: $("#nProfile", view).checked, remindRescreen: $("#nRescreen", view).checked, rescreenDays: +$("#nDays", view).value }); $("#nDays", view).disabled = !$("#nRescreen", view).checked; refreshHeader(); toast("Đã lưu tùy chọn thông báo.", "success"); };
  ["#nProfile", "#nRescreen", "#nDays"].forEach((s) => $(s, view).addEventListener("change", save));

  $("#pwForm", view)?.addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.currentTarget; clearErrs(f);
    const pw = $("[name=password]", f).value, cf = $("[name=confirm]", f).value; let ok = true;
    if (pw.length < 8) { setErr(f, "password", "Mật khẩu cần tối thiểu 8 ký tự."); ok = false; }
    if (cf !== pw) { setErr(f, "confirm", "Mật khẩu nhập lại chưa khớp."); ok = false; }
    if (!ok) return focusFirstError(f);
    const btn = $("button[type=submit]", f); setLoading(btn, true);
    try { await updatePassword(pw); toast("Đã đổi mật khẩu.", "success"); f.reset(); showError($("#pwMsg", f), ""); }
    catch (err) { showError($("#pwMsg", f), err.message); }
    setLoading(btn, false);
  });

  $("#exportBtn", view).onclick = async () => {
    try {
      const [profile, history] = await Promise.all([loadProfile(true), loadHistory(true)]);
      const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), email: u?.email, profile, screenings: history }, null, 2)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "cardioscreen-du-lieu-cua-toi.json"; a.click(); URL.revokeObjectURL(a.href);
    } catch (err) { toast("Không tải được dữ liệu: " + err.message, "error"); }
  };
  $("#wipeBtn", view).onclick = async () => {
    if (!await confirmDialog({ title: "Xóa toàn bộ lịch sử?", message: "Tất cả các lần sàng lọc đã lưu sẽ bị xóa vĩnh viễn và không thể khôi phục. Hồ sơ sức khỏe được giữ nguyên.", confirmText: "Xóa toàn bộ", danger: true })) return;
    try { await deleteAllHistory(); toast("Đã xóa toàn bộ lịch sử sàng lọc.", "success"); refreshHeader(); } catch (err) { toast("Không xóa được: " + err.message, "error"); }
  };
  $("#logoutBtn2", view).onclick = doLogout;
}
