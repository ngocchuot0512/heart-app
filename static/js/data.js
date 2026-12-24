// Truy cập dữ liệu Supabase. Mọi truy vấn lọc theo user hiện tại; RLS là lớp bảo vệ chính.
import { sb } from "./auth.js";
import { state, user } from "./state.js";

const FEATURE_COLS = [
  "age", "sex", "cp", "trestbps", "chol", "fbs",
  "restecg", "thalach", "exang", "oldpeak", "slope", "ca", "thal",
];

const must = ({ data, error }) => {
  if (error) throw new Error(error.message || "Lỗi truy vấn dữ liệu.");
  return data;
};

function toSexText(v) {
  if (v === 1 || v === "1" || String(v).toLowerCase() === "nam" || String(v).toLowerCase() === "male") return "Nam";
  if (v === 0 || v === "0" || String(v).toLowerCase() === "nu" || String(v).toLowerCase() === "nữ" || String(v).toLowerCase() === "female") return "Nữ";
  return v ?? null;
}

function buildRowFromInput(input_data, prediction, prediction_score) {
  const src = input_data && typeof input_data === "object" ? input_data : {};
  const cleanInputs = {};
  for (const k of FEATURE_COLS) {
    if (src[k] !== undefined) cleanInputs[k] = src[k];
  }

  const row = {
    user_id: user().id,
    inputs: cleanInputs,
    prediction_result: String(prediction ?? ""),
    risk_probability: prediction_score ?? null,
  };

  if (src.age !== undefined) row.age = Number(src.age);
  if (src.sex !== undefined) row.sex = toSexText(src.sex);
  if (src.trestbps !== undefined) row.trestbps = Number(src.trestbps);
  if (src.chol !== undefined) row.chol = Number(src.chol);
  if (src.thalach !== undefined) row.thalach = Number(src.thalach);
  if (src.oldpeak !== undefined) row.oldpeak = Number(src.oldpeak);

  return row;
}

function hydrateRecord(rec) {
  if (!rec || typeof rec !== "object") return rec;
  const input_data =
    rec.input_data && typeof rec.input_data === "object"
      ? { ...rec.input_data }
      : rec.inputs && typeof rec.inputs === "object"
        ? { ...rec.inputs }
        : {};

  for (const k of ["age", "trestbps", "chol", "thalach", "oldpeak"]) {
    if (input_data[k] === undefined && rec[k] !== undefined && rec[k] !== null) {
      input_data[k] = rec[k];
    }
  }
  if (input_data.sex === undefined && rec.sex != null) {
    const s = String(rec.sex).toLowerCase();
    input_data.sex = s === "nam" || s === "male" ? 1 : s === "nữ" || s === "nu" || s === "female" ? 0 : rec.sex;
  }

  const predRaw = rec.prediction ?? rec.prediction_result;
  const prediction =
    predRaw === 1 || predRaw === "1" || String(predRaw).toLowerCase() === "true"
      ? 1
      : predRaw === 0 || predRaw === "0" || String(predRaw).toLowerCase() === "false"
        ? 0
        : predRaw;

  const prediction_score = rec.prediction_score ?? rec.risk_probability ?? null;

  return { ...rec, input_data, prediction, prediction_score };
}

export async function loadProfile(force = false) {
  if (state.profileLoaded && !force) return state.profile;
  state.profile = must(
    await sb()
      .from("profiles")
      .select("*")
      .eq("user_id", user().id)
      .maybeSingle()
  );
  state.profileLoaded = true;
  return state.profile;
}

export async function saveProfile(values) {
  const row = {
    user_id: user().id,
    ...values,
    updated_at: new Date().toISOString(),
  };
  state.profile = must(
    await sb()
      .from("profiles")
      .upsert(row, { onConflict: "user_id" })
      .select()
      .single()
  );
  state.profileLoaded = true;
  return state.profile;
}

export async function loadHistory(force = false) {
  if (state.history && !force) return state.history;
  const rows =
    must(
      await sb()
        .from("diagnosis_history")
        .select("*")
        .eq("user_id", user().id)
        .order("created_at", { ascending: false })
    ) || [];
  state.history = rows.map(hydrateRecord);
  return state.history;
}

export async function getRecord(id) {
  const row = must(
    await sb()
      .from("diagnosis_history")
      .select("*")
      .eq("id", id)
      .eq("user_id", user().id)
      .maybeSingle()
  );
  return hydrateRecord(row);
}

export async function insertRecord({ input_data, prediction, prediction_score }) {
  const row = must(
    await sb()
      .from("diagnosis_history")
      .insert(buildRowFromInput(input_data, prediction, prediction_score))
      .select()
      .single()
  );
  state.history = null; // buộc tải lại lần sau
  return hydrateRecord(row);
}

export async function deleteRecord(id) {
  must(
    await sb()
      .from("diagnosis_history")
      .delete()
      .eq("id", id)
      .eq("user_id", user().id)
  );
  state.history = null;
}

export async function getPreviousRecord(beforeIso, excludeId = null) {
  const rows = await loadHistory(false);
  const targetTime = beforeIso ? new Date(beforeIso).getTime() : Date.now();
  const candidates = (rows || [])
    .filter((r) => {
      if (excludeId != null && String(r.id) === String(excludeId)) return false;
      const t = r.created_at ? new Date(r.created_at).getTime() : 0;
      return t <= targetTime;
    })
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  return candidates[0] || null;
}

export async function deleteAllHistory() {
  must(await sb().from("diagnosis_history").delete().eq("user_id", user().id));
  state.history = null;
}