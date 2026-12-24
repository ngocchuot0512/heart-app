// Đăng nhập / đăng ký / quên mật khẩu / đặt lại mật khẩu (Supabase Authentication).
import { $, ic, icons, esc, setLoading, showError } from "../ui.js";
import { state } from "../state.js";
import { brandHTML } from "../shell.js";
import { heartSVG } from "../heart.js";
import { fld, pwField, bindPw, setErr, clearErrs, val, EMAIL_RE, focusFirstError } from "../forms.js";
import * as auth from "../auth.js";
import { navigate, current } from "../router.js";

const COPY = {
  login: { title: "Chào mừng trở lại", sub: "Đăng nhập để xem hồ sơ và lịch sử sàng lọc của bạn.", submit: "Đăng nhập" },
  register: { title: "Tạo tài khoản CardioScreen", sub: "Lưu hồ sơ sức khỏe và lịch sử sàng lọc của riêng bạn.", submit: "Tạo tài khoản" },
  forgot: { title: "Quên mật khẩu?", sub: "Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết đặt lại mật khẩu.", submit: "Gửi liên kết đặt lại" },
  reset: { title: "Đặt lại mật khẩu", sub: "Nhập mật khẩu mới cho tài khoản của bạn.", submit: "Cập nhật mật khẩu" },
};

const GOOGLE = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="stroke:none"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.100A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.300 14.300a7.200 7.200 0 0 1 0-4.600V6.600H1.300a12 12 0 0 0 0 10.800l4-3.100Z"/><path fill="#EA4335" d="M12 4.800c1.800 0 3.300.6 4.600 1.800l3.400-3.400A12 12 0 0 0 1.300 6.600l4 3.100c.9-2.800 3.600-4.900 6.700-4.900Z"/></svg>`;

export function renderAuth({ view, alive }, mode) {
  const c = COPY[mode];
  const configured = state.cfg?.configured;
  const next = current().query.next;
  const qs = next ? "?next=" + encodeURIComponent(next) : "";

  if (mode === "reset" && !state.session) {
    view.innerHTML = shell(`<div class="empty"><div class="tile-icon amber">${ic("link-2-off")}</div><h3>Liên kết không còn hiệu lực</h3><p>Liên kết đặt lại mật khẩu đã hết hạn hoặc đã được dùng. Hãy yêu cầu liên kết mới.</p><a class="btn" href="#/forgot">Yêu cầu liên kết mới</a></div>`);
    return;
  }

  let fields = "";
  if (mode === "login") fields = fld({ name: "email", label: "Email", type: "email", placeholder: "ban@example.com", autocomplete: "email" }) + pwField({ name: "password", label: "Mật khẩu" }) +
    `<div class="auth-row"><label class="check"><input type="checkbox" id="remember" ${auth.getRemember() ? "checked" : ""}> Ghi nhớ đăng nhập</label><a href="#/forgot">Quên mật khẩu?</a></div>`;
  if (mode === "register") fields = fld({ name: "full_name", label: "Họ và tên", placeholder: "Nguyễn Văn A", autocomplete: "name" }) + fld({ name: "email", label: "Email", type: "email", placeholder: "ban@example.com", autocomplete: "email" }) +
    pwField({ name: "password", label: "Mật khẩu", autocomplete: "new-password", hint: "Tối thiểu 8 ký tự." }) + pwField({ name: "confirm", label: "Nhập lại mật khẩu", autocomplete: "new-password" }) +
    `<div class="field" data-field="agree"><label class="check"><input type="checkbox" name="agree"> <span>Tôi hiểu CardioScreen chỉ hỗ trợ sàng lọc và không thay thế chẩn đoán của bác sĩ.</span></label><div class="field-error" role="alert"></div></div>`;
  if (mode === "forgot") fields = fld({ name: "email", label: "Email", type: "email", placeholder: "ban@example.com", autocomplete: "email" });
  if (mode === "reset") fields = pwField({ name: "password", label: "Mật khẩu mới", autocomplete: "new-password", hint: "Tối thiểu 8 ký tự." }) + pwField({ name: "confirm", label: "Nhập lại mật khẩu mới", autocomplete: "new-password" });

  const google = (mode === "login" || mode === "register")
    ? `<div class="divider">hoặc</div><button type="button" class="btn btn-google btn-block" id="googleBtn">${GOOGLE} Tiếp tục với Google</button>` : "";
  const sw = mode === "login" ? `Chưa có tài khoản? <a href="#/register${qs}">Đăng ký</a>` : mode === "register" ? `Đã có tài khoản? <a href="#/login${qs}">Đăng nhập</a>` : mode === "forgot" ? `<a href="#/login">← Quay lại đăng nhập</a>` : "";

  view.innerHTML = shell(`
    <h1>${c.title}</h1><p class="muted">${c.sub}</p>
    ${configured ? "" : `<div class="alert alert-warn" style="margin-bottom:18px">${ic("triangle-alert")}<div><b>Supabase chưa được cấu hình.</b> Điền SUPABASE_URL và SUPABASE_ANON_KEY trong file .env rồi khởi động lại máy chủ để đăng nhập.</div></div>`}
    <form class="auth-form" id="authForm" novalidate>${fields}<div id="formMsg"></div>
      <button class="btn btn-teal btn-block" type="submit" ${configured ? "" : "disabled"}>${c.submit}</button></form>
    ${google}<p class="auth-switch">${sw}</p>`);
  bindPw(view);

  const form = $("#authForm", view), msg = $("#formMsg", view);
  $("#googleBtn", view)?.addEventListener("click", async (e) => {
    if (!configured) return showError(msg, "Supabase chưa được cấu hình.");
    setLoading(e.currentTarget, true);
    try { await auth.signInGoogle(); } catch (err) { showError(msg, err.message); setLoading(e.currentTarget, false); }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault(); clearErrs(form); msg.innerHTML = "";
    const btn = $("button[type=submit]", form);
    const email = val(form, "email"), pw = $("[name=password]", form)?.value || "", confirm = $("[name=confirm]", form)?.value || "";
    let ok = true; const bad = (n, m) => { setErr(form, n, m); ok = false; };
    if (mode !== "reset") { if (!email) bad("email", "Vui lòng nhập email."); else if (!EMAIL_RE.test(email)) bad("email", "Email chưa đúng định dạng."); }
    if (mode === "login" && !pw) bad("password", "Vui lòng nhập mật khẩu.");
    if (mode === "register") {
      if (val(form, "full_name").length < 2) bad("full_name", "Vui lòng nhập họ và tên.");
      if (!$("[name=agree]", form).checked) bad("agree", "Vui lòng xác nhận để tiếp tục.");
    }
    if (mode === "register" || mode === "reset") {
      if (pw.length < 8) bad("password", "Mật khẩu cần tối thiểu 8 ký tự.");
      if (confirm !== pw) bad("confirm", "Mật khẩu nhập lại chưa khớp.");
    }
    if (!ok) return focusFirstError(form);

    setLoading(btn, true);
    try {
      if (mode === "login") {
        auth.setRemember($("#remember", form).checked);
        await auth.signIn(email, pw);
        // onAuthStateChange cập nhật state.session; điều hướng sau khi đăng nhập thành công
        state.session = await auth.getSession();
        navigate(next ? decodeURIComponent(next) : "/dashboard");
      } else if (mode === "register") {
        const data = await auth.signUp(email, pw, val(form, "full_name"));
        if (data.user && data.user.identities && data.user.identities.length === 0) throw new Error("Email này đã được đăng ký. Hãy đăng nhập hoặc đặt lại mật khẩu.");
        if (data.session) { state.session = data.session; navigate("/dashboard"); }
        else view.innerHTML = shell(`<div class="empty"><div class="tile-icon green">${ic("mail-check")}</div><h3>Kiểm tra email của bạn</h3><p>Chúng tôi đã gửi liên kết xác nhận tới <b>${esc(email)}</b>. Hãy mở thư và xác nhận để hoàn tất đăng ký.</p><a class="btn btn-outline" href="#/login">Về trang đăng nhập</a></div>`);
      } else if (mode === "forgot") {
        await auth.sendReset(email);
        view.innerHTML = shell(`<div class="empty"><div class="tile-icon green">${ic("mail-check")}</div><h3>Đã gửi hướng dẫn</h3><p>Nếu <b>${esc(email)}</b> đã được đăng ký, bạn sẽ nhận được thư chứa liên kết đặt lại mật khẩu trong ít phút.</p><a class="btn btn-outline" href="#/login">Về trang đăng nhập</a></div>`);
      } else if (mode === "reset") {
        await auth.updatePassword(pw);
        navigate("/dashboard");
      }
    } catch (err) {
      if (alive()) { showError(msg, err.message); setLoading(btn, false); }
    }
    if (alive()) icons();
  });
}

function shell(inner) {
  return `<div class="auth">
    <section class="auth-form-side">
      <div class="auth-top">${brandHTML("#/")}<a class="btn btn-ghost btn-sm" href="#/">${ic("arrow-left", "ic-sm")} Trang chủ</a></div>
      <div class="auth-form-wrap">${inner}</div>
    </section>
    <aside class="auth-visual" aria-hidden="true">
      <div class="heart-wrap">${heartSVG()}</div>
      <h2>Empowering Better<br>Heart Health</h2>
      <p>Theo dõi hồ sơ, sàng lọc bằng học máy và xem lại lịch sử — tất cả trong một nơi, dành riêng cho bạn.</p>
      <div class="chips"><span class="chip">${ic("lock-keyhole", "ic-sm")} Dữ liệu riêng tư</span><span class="chip">${ic("heart-pulse", "ic-sm")} 13 chỉ số</span><span class="chip">${ic("history", "ic-sm")} Lịch sử cá nhân</span></div>
    </aside></div>`;
}
