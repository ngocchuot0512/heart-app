# Báo cáo đánh giá mô hình

**Dữ liệu:** 1025 dòng gốc, 302 dòng duy nhất sau khi bỏ trùng (723 dòng trùng bị loại).
**Nhãn mục tiêu (đã đối chiếu UCI Cleveland):** `1` = có bệnh (`num_uci >= 1`, 138 mẫu), `0` = không bệnh (`num_uci = 0`, 164 mẫu).
**Tiền xử lý trong Pipeline:** `StandardScaler` cho biến liên tục; `OneHotEncoder` cho `cp`, `restecg`, `slope`, `thal`; nội suy giá trị thiếu giả `ca = 4 -> median (0)` và `thal = 0 -> mode (2)`.
Chia train/test 80/20 (stratify, seed=42) *sau khi* bỏ trùng; test = 61 mẫu.

**Tham số SVM tối ưu (GridSearchCV trên train, 5-fold, scoring ROC-AUC):** `{'clf__C': 1, 'clf__gamma': 0.01, 'clf__kernel': 'rbf'}`

## Kết quả trên tập test
| Mô hình             |   Accuracy (%) |   Precision (%) |   Recall (%) |   F1-Score (%) |   ROC-AUC |
|:--------------------|---------------:|----------------:|-------------:|---------------:|----------:|
| SVM (tối ưu)        |          83.61 |           87.5  |        75    |          80.77 |    0.9058 |
| Logistic Regression |          81.97 |           84    |        75    |          79.25 |    0.9102 |
| Random Forest       |          80.33 |           78.57 |        78.57 |          78.57 |    0.8966 |
| KNN (k=5)           |          78.69 |           75.86 |        78.57 |          77.19 |    0.8874 |

## Cross-validation 5 lần trên toàn bộ dữ liệu duy nhất (Nested CV cho SVM)
| Mô hình             | CV Accuracy (%)   | CV Recall (%)   | CV ROC-AUC    |
|:--------------------|:------------------|:----------------|:--------------|
| SVM (tối ưu)        | 84.4 ± 2.3        | 77.5 ± 6.2      | 0.918 ± 0.019 |
| Logistic Regression | 84.8 ± 2.5        | 80.4 ± 6.8      | 0.917 ± 0.022 |
| Random Forest       | 82.5 ± 2.6        | 79.7 ± 6.9      | 0.909 ± 0.015 |
| KNN (k=5)           | 82.5 ± 4.7        | 80.5 ± 9.1      | 0.879 ± 0.032 |

## Ma trận nhầm lẫn SVM (hàng = thực tế, cột = dự đoán; 0 = không bệnh, 1 = có bệnh)
|  | Dự đoán 0 | Dự đoán 1 |
|---|---|---|
| Thực tế 0 | 30 | 3 |
| Thực tế 1 | 7 | 21 |

## Độ quan trọng đặc trưng (permutation, giảm ROC-AUC khi xáo trộn)
- ca: 0.0433
- thal: 0.0275
- cp: 0.0262
- thalach: 0.0183
- sex: 0.0140
- oldpeak: 0.0070
- restecg: 0.0047
- trestbps: 0.0024
- exang: 0.0013
- slope: 0.0011
- age: 0.0003
- chol: -0.0010
- fbs: -0.0014

## Giới hạn và lưu ý
- Tập test chỉ có 61 mẫu nên khoảng tin cậy rộng; nên ưu tiên số liệu cross-validation.
- Bộ `heart.csv` thiếu 1 dòng (`uci_line = 185`, `num_uci = 1`) so với `processed.cleveland.data` gốc (303 dòng).
- Đây là kết quả trên dữ liệu nghiên cứu (UCI Cleveland), **chưa** được kiểm chứng lâm sàng hay trên quần thể khác. Không dùng để chẩn đoán.
