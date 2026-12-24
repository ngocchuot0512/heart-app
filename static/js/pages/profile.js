// Hồ sơ sức khỏe cơ bản → bảng profiles. Phân tích chính dựa trên 13 chỉ số ở bước sàng lọc.
import { $, ic, icons, esc, fmtDateTime, toast, setLoading } from "../ui.js";
import { user } from "../state.js";
import { loadProfile, saveProfile } from "../data.js";
import { fld, selectField, setErr, clearErrs, val, focusFirstError } from "../forms.js";
import { refreshHeader } from "../shell.js";

export async function renderProfile({ view, alive }) {
  const p = (await loadProfile(true)) || {};
  if (!alive()) return;
  const u = user();

  const currentYear = new Date().getFullYear();
  const initAge = p.age ?? (p.birth_year ? currentYear - Number(p.birth_year) : "");

  view.innerHTML = `
  <div class="page-head">
    <div>
      <h1>Hồ sơ sức khỏe</h1>
      <p>Thông tin định danh cơ bản của tài khoản. Việc sàng lọc và phân tích dự đoán dựa trên 13 chỉ số ở mục Sàng lọc tim mạch.</p>
    </div>
    <span class="muted updated">${p.updated_at ? `${ic("clock", "ic-sm")} Cập nhật: ${fmtDateTime(p.updated_at)}` : "Chưa lưu hồ sơ"}</span>
  </div>

  <form id="pform" novalidate>
    <section class="card">
      <div class="card-head">
        <div><h2>Thông tin cơ bản</h2></div>
        <span class="tile-icon">${ic("user-round")}</span>
      </div>
      <div class="form-grid">
        ${fld({ name: "full_name", label: "Họ và tên", value: p.full_name || u?.user_metadata?.full_name || "", autocomplete: "name" })}
        ${fld({ name: "age", label: "Tuổi", type: "number", value: initAge, placeholder: "Ví dụ: 21", attrs: 'min="1" max="120" step="1" inputmode="numeric"' })}
        ${selectField({ name: "sex", label: "Giới tính", required: true, value: p.sex || "", options: [["nam", "Nam"], ["nu", "Nữ"], ["khac", "Khác / không muốn nói"]] })}
        ${fld({ name: "email", label: "Email", type: "email", value: u?.email || "", required: false, attrs: "readonly", hint: "Email đăng nhập, thay đổi trong Cài đặt." })}
      </div>
    </section>

    <div class="savebar" id="savebar">
      <span id="dirtyMsg" class="muted">Chưa có thay đổi</span>
      <div>
        <button type="button" class="btn btn-outline" id="resetBtn" disabled>Hủy thay đổi</button>
        <button type="submit" class="btn btn-teal" id="saveBtn" disabled>${ic("save", "ic-sm")} Lưu hồ sơ</button>
      </div>
    </div>
  </form>`;
  icons();

  const form = $("#pform", view);
  const dirty = (on) => {
    $("#saveBtn", view).disabled = !on;
    $("#resetBtn", view).disabled = !on;
    $("#savebar", view).classList.toggle("show", on);
    $("#dirtyMsg", view).textContent = on ? "Bạn có thay đổi chưa lưu" : "Chưa có thay đổi";
  };

  form.addEventListener("input", (e) => {
    dirty(true);
    if (e.target.name) setErr(form, e.target.name, "");
  });
  form.addEventListener("change", () => dirty(true));
  $("#resetBtn", view).onclick = () => renderProfile({ view, alive });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrs(form);

    let ok = true;
    const bad = (n, m) => { setErr(form, n, m); ok = false; };

    const name = val(form, "full_name").trim();
    const ageRaw = val(form, "age");
    const ageNum = Number(ageRaw);
    const sexVal = val(form, "sex");

    if (name.length < 2) bad("full_name", "Vui lòng nhập họ và tên.");
    if (!ageRaw) bad("age", "Vui lòng nhập tuổi.");
    else if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) bad("age", "Tuổi cần là số nguyên từ 1 đến 120.");
    if (!sexVal) bad("sex", "Vui lòng chọn giới tính.");

    if (!ok) return focusFirstError(form);

    const btn = $("#saveBtn", view);
    setLoading(btn, true);
    try {
      await saveProfile({
        full_name: name,
        birth_year: currentYear - ageNum,
        sex: sexVal,
      });
      toast("Đã cập nhật hồ sơ.", "success");
      refreshHeader();
      if (form.isConnected) renderProfile({ view, alive });
    } catch (err) {
      setLoading(btn, false);
      toast("Không lưu được hồ sơ: " + err.message, "error");
    }
  });
}