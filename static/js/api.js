// Gọi API Flask. Không bao giờ trả kết quả giả khi lỗi.
async function json(res) {
  let body = null;
  try { body = await res.json(); } catch { /* không phải JSON */ }
  if (!res.ok) {
    const err = new Error(body?.error || `Máy chủ trả lỗi (${res.status}).`);
    err.status = res.status; err.fields = body?.fields || null;
    throw err;
  }
  return body;
}

export const loadConfig = () => fetch("/api/config").then(json);
export const loadSchema = () => fetch("/api/schema").then(json);
export const loadHealth = () => fetch("/api/health").then(json);

export async function predict(input, accessToken) {
  let res;
  try {
    res = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error("Không kết nối được máy chủ. Kiểm tra mạng và thử lại — kết quả chưa được tạo hoặc lưu.");
  }
  return json(res);
}
