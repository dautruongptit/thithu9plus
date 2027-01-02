# Nguồn điểm chuẩn (Tra cứu điểm chuẩn)

Dữ liệu nạp bằng migration `api/services/school-service/src/main/resources/db/migration/V6__real_benchmarks.sql`,
thay toàn bộ dữ liệu mẫu. Tra cứu tháng 12/2026, chỉ từ công bố của trường hoặc đơn vị trực thuộc trường.
Số nào không xác minh được thì để trống, không ước lượng.

## Tổng số

| Trường | Ngành | Dòng | Điểm 2024 | Điểm 2025 | Điểm 2026 | Chỉ tiêu 2026 | Điểm sàn 2025 | Tổ hợp |
|---|---|---|---|---|---|---|---|---|
| BKA – Bách khoa Hà Nội | 70 | 140 | 128 | 130 | 136 | 0 | 0 | 0 |
| QHI – ĐH Công nghệ, ĐHQGHN | 20 | 20 | 17 | 20 | 20 | 20 | 20 | 20 |
| QSB – Bách khoa TP.HCM | 73 | 73 | 43 | 63 | 73 | 61 | 0 | 0 |
| DDK – Bách khoa Đà Nẵng | 50 | 50 | 37 | 39 | 49 | 0 | 0 | 0 |
| KHA – Kinh tế Quốc dân (NEU) | 88 | 88 | 43 | 72 | 88 | 0 | 0 | 73 |
| NTH – Ngoại thương | 28 | 33 | 21 | 17 | 28 | 0 | 0 | 0 |
| **Cộng** | **329** | **404** | **289** | **341** | **394** | **81** | **20** | **93** |

Một "dòng" là một ngành xét theo một phương thức. Học phí, đánh giá, điểm sao và tỷ lệ việc làm: để trống
ở cả 6 trường vì chưa có nguồn.

## Phương thức và thang điểm

| Mã | Ý nghĩa | Thang |
|---|---|---|
| `THPT` | Điểm thi tốt nghiệp THPT | 30 |
| `THPT40` | Điểm thi THPT có môn nhân hệ số | 40 |
| `TSA` | Đánh giá tư duy | 100 |
| `TONGHOP` | Xét tuyển tổng hợp | 100 |

## Nguồn

**Bách khoa Hà Nội**
- 2026: https://smse.hust.edu.vn/vi/tuyen-sinh/tuyen-sinh-truong-vat-lieu/diem-chuan-dai-hoc-bach-khoa-ha-noi-nam-2026-17.html
- 2025: https://hust.edu.vn/vi/news/hoat-dong-chung/dai-hoc-bach-khoa-ha-noi-cong-bo-diem-chuan-xet-tuyen-dai-hoc-nam-2025-655575.html
- 2024: https://hust.edu.vn/vi/news/hoat-dong-chung/diem-chuan-dai-hoc-bach-khoa-ha-noi-cao-nhat-655180.html

**ĐH Công nghệ, ĐHQGHN**
- Điểm 2026: https://uet.vnu.edu.vn/truong-dai-hoc-cong-nghe-dhqghn-cong-bo-diem-chuan-dai-hoc-chinh-quy-nam-2026/
- Thông tin tuyển sinh 2026 (chỉ tiêu, tổ hợp, điểm sàn 2025, bảng điểm 2024–2025):
  https://tuyensinh.uet.vnu.edu.vn/wp-content/images/Thong-tin-tuyen-sinh-DHCQ-nam-2026-QHI.pdf
- Điểm 2025: https://uet.vnu.edu.vn/truong-dai-hoc-cong-nghe-cong-bo-diem-chuan-dai-hoc-chinh-quy-nam-2025/
- Điểm 2024: https://uet.vnu.edu.vn/diem-trung-tuyen-vao-truong-dh-cong-nghe-dhqghn-nam-2024-theo-phuong-thuc-thpt/

**Bách khoa TP.HCM**
- https://hcmut.edu.vn/tuyen-sinh/dai-hoc-chinh-quy/nganh-va-chi-tieu
  (dữ liệu: https://hcmut.edu.vn/home/tuyen-sinh/dai-hoc-chinh-quy/all)

**Bách khoa Đà Nẵng** (Ban Đào tạo, ĐH Đà Nẵng)
- 2026: https://ts.udn.vn/DHCD/Chinhquy/diemchuan/19567
- 2025: https://ts.udn.vn/DHCD/Chinhquy/diemchuan/15062
- 2024: https://ts.udn.vn/DHCD/Chinhquy/diemchuan/13365

**Kinh tế Quốc dân**
- 2026: https://fit.neu.edu.vn/post/diem-chuan-dai-hoc-chinh-quy-2026-toan-bo-nganh
  (đối chiếu: https://mfe.neu.edu.vn/t-b-diem-chuan-trung-tuyen-dh-ktqd-2026-9-8-2026/)
- 2024, 2025 và tổ hợp: https://phongquantrithietbi.neu.edu.vn/vi/tin-tuc-703/bien-dong-diem-chuan-dai-hoc-kinh-te-quoc-dan-ba-nam-gan-nhat

**Ngoại thương**
- 2026 (Thông báo 736/TB-ĐHNT ngày 09/08/2026): https://drive.google.com/file/d/120XeyBDATqTd-UHEyHh2cNudSt_OqgNK/view
- 2025: https://drive.google.com/file/d/1jMsr8uV6C241AA_XLwTmdIK0LFYlokcq/view
- 2024: https://drive.google.com/file/d/1bNk68fhAorfyQkvAywczjcEERJBEoREm/view

## Cách hiểu số liệu

- Tên ngành lấy theo công bố 2026.
- BKA: điểm THPT tính theo tổ hợp gốc A00, một số ngành D01. Ảnh công bố 2026 in "TEEP", "TEE2";
  đây là các chương trình TE-EP, TE-E2. Năm 2024, ET-E9 có ghi "(tăng cường tiếng Nhật)" và FL2 ghi
  "liên kết ĐH Plymouth Marjon".
- QHI: chỉ tiêu là số dự kiến 2026 cho mọi phương thức (cộng lại 4.080).
- QSB: chỉ tiêu 2026 cho mọi phương thức.
- DDK: mã 7480118VM và 7520215 để thành hai dòng vì trường đổi mã.
- Kinh tế Quốc dân dùng mã đăng ký xét tuyển chính thức `KHA` (từ V7); `NEU` là tên quen gọi, để trong tên trường.
- NTH: điểm theo tổ hợp gốc A00. Mã gộp chương trình tiêu chuẩn và chất lượng cao thì điểm 2025 là của
  chương trình tiêu chuẩn.

## Chỗ còn trống

- Tổ hợp môn: BKA, QSB, DDK, NTH.
- Chỉ tiêu: BKA, DDK, NEU, NTH; QSB các chương trình chuyển tiếp 306–345 (chung một chỉ tiêu 150).
- Điểm sàn: chỉ có QHI (2025).
- NEU 2024: các ngành tính thang 40 chưa đưa vào. Tổ hợp NEU là theo công bố đến năm 2025.
- NTH 2025: chương trình tiên tiến, chất lượng cao dùng phương thức kết hợp nên để trống.
- NTH 2024: để trống NTHKT03, KD08, TM11, QK12, NTSKT02, NTSMT04, NTSTC05 vì tên không khớp rõ ràng.
- QSB: chương trình chuyển tiếp không có điểm 2024.

## Đã đối chiếu thế nào

- QHI: điểm 2025 (20 mã) và 2024 (17 mã) trên trang công bố khớp bảng trong PDF thông tin tuyển sinh.
- BKA: đọc lại bằng mắt các ảnh công bố 2024, 2025, 2026.
- Test `MigrationTest` kiểm tra số dòng và một số điểm mẫu của từng trường.
- Soát lại lần hai (27/12/2026): tải lại nguồn và so từng điểm 2024–2026 của cả 6 trường với V6, không có số nào lệch.
  Chỉ tiêu, tổ hợp, điểm sàn của QHI, chỉ tiêu của QSB và tổ hợp của NEU cũng khớp. Hai thông báo 2024, 2025 của
  Ngoại thương khóa tải xuống và trang NEU cũ cần trình duyệt, nên phải mở xem trực tiếp.

## Kinh tế Quốc dân: chuyển sang tệp CSV (02/01/2027)

Số của KHA trên web nay lấy từ `du-lieu-tuyen-sinh/diem/KHA.csv`. Năm 2024 chép từ ảnh thông báo điểm chuẩn có dấu
của trường (Dân trí đăng) và đối chiếu với bảng ba năm của VietnamNet: 66 ngành, gồm 23 ngành thang 40.
Sửa một số sai của V6: Quản lý công (7340403) 2024 là 26,96, không phải 26,69 (trang nguồn cũ ghi đảo chữ số).
Luật (7380101) 2025 giữ 26,41; bảng VietnamNet ghi 25,96.

## Cập nhật sau này

Không sửa V6 sau khi đã chạy trên server. Thêm migration mới và bổ sung nguồn vào file này.
