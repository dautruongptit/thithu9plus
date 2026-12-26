# Kế hoạch: 9 giao diện mới và API đi kèm (lập 26/12/2026)

Ảnh chuẩn nằm trong `design/` (các file cập nhật ngày 26/12). Chỉ làm phần **thân trang**, không đổi thanh menu trên.
Ký hiệu: `[ ]` chưa làm · `[~]` đang làm · `[x]` xong và đã kiểm tra · `[-]` không làm (có ghi lý do).

Phiên A = "Thi thu 2027" (thi, lịch sử, hồ sơ, file dùng chung, commit/push).
Phiên B = "Giao tiếp Thi thu 2027" (tài liệu, tra cứu trường).

## Quy tắc làm chung
1. Hai phiên dùng **chung một thư mục làm việc**. Web của người dùng đang chạy từ thư mục này (localhost:5173).
2. Phiên B **không chạy lệnh git thay đổi trạng thái** (checkout, commit, stash, reset, push). Phiên A commit và push.
3. Chỉ sửa file thuộc phần mình. File dùng chung do phiên A sửa, cần gì thì nhắn:
   `web/src/routes/*`, `web/src/lib/api.ts`, `web/src/lib/*`, `web/src/components/*`, `web/src/index.css`,
   `web/package.json`, `api/common`, `api/pom.xml`, `infrastructure/`.
   Phiên B viết hàm gọi API trong `features/<tên>/api.ts`, dùng `request` (đã export) từ `@/lib/api`.
4. Không đụng `web/vite.config.ts` (thay đổi của người dùng), `design/`, `test web/`, `web/src/features/auth`.
5. Không dừng tiến trình không phải do mình chạy (cổng 5173, 8700).
6. Số liệu chưa xác minh (điểm sàn, chỉ tiêu, lượt xem, đề mẫu) phải có dòng ghi rõ là dữ liệu demo/tham khảo.
   Không gán đề, tài liệu giả cho giáo viên, trường, Sở có thật.
7. Push lên `main` = tự deploy. Chỉ làm khi cả giao diện lẫn API của cả hai phiên đã xong và đã kiểm tra
   (người dùng cho phép ngày 26/12). Kiểm API bằng nhánh `feat/**` (CI có MySQL) trước.

## Phiên A
| TT | Ảnh | Giao diện | API / dữ liệu | Trạng thái |
|---|---|---|---|---|
| A1 | 7 | Modal xác nhận nộp bài: cảnh báo số câu chưa làm, 4 ô thống kê | không cần | [x] |
| A2 | 4 | Danh sách đề: thẻ không còn nhãn môn/năm, nút "Xem" + "Bắt đầu thi" | exam-service V5: bảng `exam_papers` (đề demo + câu hỏi), `GET /api/exams/papers` (lọc, sắp xếp, trang), `GET /papers/{id}`, `POST /papers/{id}/start` (lưu vào lịch sử như đề thường) | [x] |
| A3 | 1 | Chi tiết kết quả thi: 4 ô điểm, tab câu sai/tất cả, đáp án + lời giải, "Thi lại đề này" | kết quả trả thêm tên đề, môn, thời gian làm, chủ đề và mức độ từng câu | [x] tên đề/môn hiện sau khi deploy API |
| A4 | 6 | Bảng lịch sử thi: sắp xếp, xem, thi lại, phân trang | `GET /api/exams/sessions` trả tên đề, thời gian làm; trang + sắp xếp | [x] phân trang/sắp xếp làm ở web |
| A5 | 3 | Hồ sơ cá nhân: menu trái, ảnh đại diện, form thông tin | auth-service **V4**: bảng `user_profiles`; `GET/PUT /api/auth/profile` | [x] API riêng `/api/auth/profile` |

| A6 | (thêm) | Chuông thông báo + trang `/thong-bao` | auth-service V4: `GET /api/auth/notifications`, `POST /read`; báo đăng nhập từ thiết bị mới | [x] chưa có màn hình để admin đăng thông báo |

## Phiên B
| TT | Ảnh | Giao diện | API / dữ liệu | Trạng thái |
|---|---|---|---|---|
| B1 | 5 | Kho tài liệu: khung lọc phía trên (môn, khối lớp, loại), sắp xếp, lưới/danh sách, thẻ có ảnh xem trước + tim, phân trang (thay bố cục lọc bên phải hiện tại) | document-service V3: grade, type, views; lọc, sắp xếp, trang | [x] |
| B2 | 2 | Chi tiết tài liệu `/tai-lieu/<id>`: đầu trang, trình xem PDF (lật trang, thu phóng, toàn màn hình, in), tài liệu liên quan, từ khoá | page_count, tags; `GET /api/documents/{id}` đủ trường; tài liệu liên quan | [x] chưa có "Đăng bởi", "lượt yêu thích" |
| B3 | 9 | Tra cứu điểm chuẩn: ô tìm, bộ lọc, bảng theo ngành, so sánh, lưu, phân trang | school-service V4: điểm sàn, chỉ tiêu, điểm 2023, tỉnh, nhóm ngành; API tìm ngành có lọc + trang | [~] |
| B4 | 8 | So sánh trường `/tra-cuu/so-sanh`: 3 cột chọn trường, bảng tiêu chí, xu hướng 3 năm | mở rộng `GET /api/schools/compare` | [~] |

## Chưa làm, để sau (ngoài 9 ảnh)
- [ ] Đăng nhập Google: người dùng tự làm. Migration auth tiếp theo của phần đó phải là **V5**.
- [ ] Trang quản trị (nhập đề, tài liệu, điểm chuẩn thật).
- [ ] Thay dữ liệu demo bằng dữ liệu đã xác minh; giáo viên duyệt câu hỏi.
- [ ] Giới hạn dung lượng log trên server, cảnh báo lỗi qua Telegram (chờ người dùng đồng ý).
- [ ] Mã QR nhóm Zalo/Telegram, địa chỉ web công khai, ảnh nền đăng nhập (chờ người dùng).
- Menu hồ sơ ở ảnh 3 có "Bảo mật, Nguyện vọng đại học, Cài đặt thông báo": mục nào chưa có chức năng sẽ hiện "Sắp có".

## Việc làm tiếp theo
1. CI nhánh `feat/nine-screens` (test trên MySQL), sau đó đưa lên `main` và kiểm trên bản thật.
2. Màn hình đăng thông báo, nhập lớp/loại tài liệu và đề thi thật trong trang quản trị.

## Hạn chế đã biết sau đợt này
- Đề thi là dữ liệu demo (40 đề), câu hỏi chưa được giáo viên duyệt.
- Đổi ảnh đại diện, cài đặt thông báo, giao diện tiếng Anh: chưa có.
- Tài liệu do admin tải lên chưa có lớp/loại (form admin chưa có ô nhập).
