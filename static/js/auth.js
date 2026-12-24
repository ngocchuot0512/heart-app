// Supabase Authentication (chỉ dùng anon key công khai; bảo mật dựa trên RLS).
import { state } from "./state.js";

let client = null;
const REMEMBER = "cs_remember";
export const getRemember = () => { try { return localStorage.getItem(REMEMBER) !== "0"; } catch { return true; } };
export const setRemember = (v) => { try { localStorage.setItem(REMEMBER, v ? "1" : "0"); } catch { /* bỏ qua */ } };

// "Ghi nhớ đăng nhập" → localStorage; không chọn → sessionStorage (mất khi đóng tab).
const storage = {
  getItem: (k) => { try { return localStorage.getItem(k) ?? sessionStorage.getItem(k); } catch { return null; } },
  setItem: (k, v) => { try { const [a, b] = getRemember() ? [localStorage, sessionStorage] : [sessionStorage, localStorage]; a.setItem(k, v); b.removeItem(k); } catch { /* bỏ qua */ } },
  removeItem: (k) => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch { /* bỏ qua */ } },
};

export const sb = () => client;

export function initAuth(cfg) {
  if (!cfg || !cfg.configured || !window.supabase) return null;
  client = window.supabase.createClient(cfg.supabase_url, cfg.supabase_anon_key, {
    // PKCE để link đặt lại mật khẩu không xung đột với router dùng #hash
    auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
  });
  return client;
}

const MESSAGES = [
  [/invalid login credentials/i, "Email hoặc mật khẩu không đúng."],
  [/email not confirmed/i, "Email chưa được xác nhận. Hãy mở thư xác nhận chúng tôi đã gửi."],
  [/already registered|already been registered/i, "Email này đã được đăng ký. Hãy đăng nhập hoặc đặt lại mật khẩu."],
  [/password should be at least/i, "Mật khẩu quá ngắn (tối thiểu 8 ký tự)."],
  [/same password|different from the old/i, "Mật khẩu mới phải khác mật khẩu hiện tại."],
  [/rate limit|too many/i, "Bạn thao tác quá nhanh. Vui lòng chờ ít phút rồi thử lại."],
  [/provider is not enabled|unsupported provider/i, "Đăng nhập Google chưa được bật trong cấu hình Supabase."],
  [/network|failed to fetch/i, "Không kết nối được máy chủ. Kiểm tra mạng và thử lại."],
  [/weak|pwned|easy to guess/i, "Mật khẩu quá yếu hoặc dễ đoán. Hãy chọn mật khẩu khác."],
];
export function viError(err) {
  const m = err?.message || String(err || "");
  for (const [re, vi] of MESSAGES) if (re.test(m)) return vi;
  return `Đã xảy ra lỗi: ${m || "không xác định"}`;
}

async function wrap(p) { const { data, error } = await p; if (error) throw new Error(viError(error)); return data; }

export async function signUp(email, password, fullName) {
  return wrap(client.auth.signUp({ email, password, options: { data: { full_name: fullName }, emailRedirectTo: location.origin + "/" } }));
}
export const signIn = (email, password) => wrap(client.auth.signInWithPassword({ email, password }));
export const signInGoogle = () => wrap(client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } }));
export const sendReset = (email) => wrap(client.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/?recovery=1" }));
export const updatePassword = (password) => wrap(client.auth.updateUser({ password }));
export async function signOut() { await client.auth.signOut(); state.session = null; }
export async function getSession() { const { data } = await client.auth.getSession(); return data.session; }
export const onAuthChange = (cb) => client.auth.onAuthStateChange(cb);
