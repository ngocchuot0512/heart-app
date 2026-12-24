import pandas as pd

# 1. Đường dẫn file
uci_path = "data/processed.cleveland.data"
heart_path = "data/heart.csv"

# 2. Đọc file UCI (không có header, giá trị thiếu là '?')
uci_cols = [
    "age", "sex", "cp", "trestbps", "chol", "fbs", "restecg",
    "thalach", "exang", "oldpeak", "slope", "ca", "thal", "num"
]
uci = pd.read_csv(uci_path, header=None, names=uci_cols, na_values="?")
uci["uci_line"] = uci.index + 1  # số dòng thật trong file (tính từ 1)
uci = uci.rename(columns={"num": "num_uci"})

# 3. Đọc file heart.csv và chuẩn hóa tên cột
heart = pd.read_csv(heart_path)
heart.columns = [c.strip().lower() for c in heart.columns]
heart["heart_line"] = heart.index + 2  # +2 vì dòng 1 là tiêu đề cột

# Tự nhận diện tên cột nhãn trong heart.csv
target_candidates = ["target", "condition", "num", "heartdisease"]
heart_target_col = next((c for c in target_candidates if c in heart.columns), None)
if heart_target_col is None:
    raise ValueError(f"Không tìm thấy cột nhãn trong heart.csv: {list(heart.columns)}")
heart = heart.rename(columns={heart_target_col: "target_heart"})

print(f"UCI: {uci.shape} | heart.csv: {heart.shape}")
print(
    "Số dòng trùng hoàn toàn trong heart.csv:",
    heart.drop(columns=["heart_line"]).duplicated().sum(),
)

# 4. Tạo khóa nối chuẩn hóa từ 8 cột định lượng/nhị phân ít bị mã hóa lại
key_cols = ["age", "sex", "trestbps", "chol", "fbs", "thalach", "exang", "oldpeak"]
missing_keys = [c for c in key_cols if c not in heart.columns]
if missing_keys:
    raise ValueError(f"heart.csv thiếu hoặc đặt tên khác các cột khóa: {missing_keys}")

def normalize_keys(df, cols):
    out = df.copy()
    for c in cols:
        s = pd.to_numeric(out[c], errors="coerce")
        if c == "oldpeak":
            out[f"{c}_key"] = s.round(1)  # tránh sai số dấu phẩy động
        else:
            out[f"{c}_key"] = s.round(0).astype("Int64")
    return out

uci_n = normalize_keys(uci, key_cols)
heart_n = normalize_keys(heart, key_cols)
merge_keys = [f"{c}_key" for c in key_cols]

# Gom các dòng trùng hệt nhau trong heart.csv nhưng vẫn giữ danh sách số dòng gốc
heart_data_cols = [c for c in heart_n.columns if c != "heart_line"]
heart_unique = (
    heart_n.groupby(heart_data_cols, dropna=False, sort=False)["heart_line"]
    .apply(list)
    .reset_index()
    .rename(columns={"heart_line": "heart_lines"})
)

# Kiểm tra đụng độ khóa trước khi nối
print(
    "Trùng khóa 8 cột trong UCI:",
    uci_n.duplicated(subset=merge_keys, keep=False).sum(),
)
print(
    "Trùng khóa 8 cột trong heart_unique:",
    heart_unique.duplicated(subset=merge_keys, keep=False).sum(),
)

# 5. Ghép từng dòng bằng outer join để không bỏ sót dòng lệch
merged = pd.merge(
    uci_n,
    heart_unique,
    on=merge_keys,
    how="outer",
    suffixes=("_uci", "_heart"),
    indicator=True,
)

print("\n=== TỔNG HỢP GHÉP DÒNG ===")
print(merged["_merge"].value_counts())

# 6. Đối chiếu bảng ánh xạ các cột phân loại và nhãn trên các dòng khớp
matched = merged[merged["_merge"] == "both"]
check_pairs = [
    ("cp_uci", "cp_heart"),
    ("restecg_uci", "restecg_heart"),
    ("slope_uci", "slope_heart"),
    ("ca_uci", "ca_heart"),
    ("thal_uci", "thal_heart"),
    ("num_uci", "target_heart"),
]

for u_col, h_col in check_pairs:
    if u_col in matched.columns and h_col in matched.columns and not matched.empty:
        u_vals = matched[u_col].astype("object").fillna("NaN")
        h_vals = matched[h_col].astype("object").fillna("NaN")
        ct = pd.crosstab(u_vals, h_vals, dropna=False)
        consistent = (ct > 0).sum(axis=1).max() == 1
        print(f"\n--- {u_col} vs {h_col} (ánh xạ nhất quán? {consistent}) ---")
        print(ct)

# 7. Xuất toàn bộ bảng đối chiếu từng dòng ra CSV (giữ nguyên cả giá trị ở dòng right_only)
view_cols = (
    ["uci_line", "heart_lines", "_merge"]
    + merge_keys
    + [col for pair in check_pairs for col in pair if col in merged.columns]
)
out_df = (
    merged[view_cols]
    .sort_values(by="uci_line")
    .rename(columns={f"{c}_key": c for c in key_cols})
)
out_df.to_csv("doi_chieu_uci_heart.csv", index=False, encoding="utf-8-sig")
print("\nĐã lưu file: doi_chieu_uci_heart.csv")