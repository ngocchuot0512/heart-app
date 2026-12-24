// Trạng thái dùng chung của ứng dụng (không chứa dữ liệu giả).
export const state = {
  cfg: null,        // {configured, supabase_url, supabase_anon_key}
  schema: null,     // định nghĩa 13 đặc trưng từ /api/schema
  session: null,    // phiên Supabase
  profile: null,    // hàng profiles của người dùng hiện tại (hoặc null nếu chưa có)
  profileLoaded: false,
  history: null,    // mảng diagnosis_history (mới nhất trước), null = chưa tải
  result: null,     // kết quả sàng lọc vừa chạy (chưa chắc đã lưu)
};

export const user = () => state.session?.user || null;

export function displayName() {
  const u = user();
  return state.profile?.full_name || u?.user_metadata?.full_name || u?.email?.split("@")[0] || "bạn";
}

export function resetUserData() {
  state.profile = null; state.profileLoaded = false; state.history = null;
  clearResult();
}

const KEY = "cs_result";
export function setResult(r) {
  state.result = r;
  try { sessionStorage.setItem(KEY, JSON.stringify(r)); } catch { /* bỏ qua */ }
}
export function getResult() {
  if (state.result) return state.result;
  try { const s = sessionStorage.getItem(KEY); if (s) state.result = JSON.parse(s); } catch { /* bỏ qua */ }
  return state.result;
}
export function clearResult() {
  state.result = null;
  try { sessionStorage.removeItem(KEY); } catch { /* bỏ qua */ }
}

// Tùy chọn thông báo – lưu cục bộ trên thiết bị này
const PREF = "cs_prefs";
export function getPrefs() {
  const d = { remindProfile: true, remindRescreen: false, rescreenDays: 90 };
  try { return { ...d, ...JSON.parse(localStorage.getItem(PREF) || "{}") }; } catch { return d; }
}
export function setPrefs(p) { try { localStorage.setItem(PREF, JSON.stringify(p)); } catch { /* bỏ qua */ } }
