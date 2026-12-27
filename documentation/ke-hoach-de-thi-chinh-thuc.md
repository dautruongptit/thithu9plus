# Kế hoạch đề thi chính thức tốt nghiệp THPT 2024–2026

Lập ngày 27/12/2026.

## Yêu cầu

- Đề và đáp án chính thức của Bộ GD&ĐT, các năm 2026, 2025, 2024, phân biệt rõ từng mã đề.
- Sáu môn trắc nghiệm web đang có: Toán, Vật lí, Hóa học, Sinh học, Tiếng Anh, Lịch sử.
- Thi được online; xuất PDF đề và PDF đáp án, ghép với nhau bằng ID.
- Chân mỗi trang PDF: `Liên hệ: dautruong.dt@gmail.com`.

## Đã tìm được gì

| Thứ | Tình trạng |
|---|---|
| Đáp án 2026, 2025, 2024 | Có bản quét có dấu của Bộ, đủ mọi mã đề, cả 6 môn (2025 là chương trình 2018). Lấy qua báo và trang trường, lưu ở `de-thi-chinh-thuc/_nguon/<năm>/`, đường dẫn ghi trong `dap-an-bo-gddt.json` |
| Tệp đề thi | **Chưa thấy Bộ đăng.** Đề 2025, 2026 (và Toán 2024): bản gõ lại của trang học liệu (thuvienhoclieu.com). Vật lí, Tiếng Anh, Lịch sử, Hóa học, Sinh học 2024: chép tay từ ảnh chụp đề giấy đăng trên congluan.vn |
| Đáp án kèm trong tệp học liệu | Không tin được: tệp Sinh 0430 ghi sai 1 ý so với Bộ |
| `Đề thi/de-chinh-thuc-…-mon-toan.pdf` | Không phải đề: chữ trong tệp ghi là lời giải do AI Gemini Pro thực hiện. Không dùng làm nguồn |

## Nguyên tắc

1. Đáp án chỉ lấy từ bản công bố của Bộ.
2. Đề gõ lại có kèm đáp án chỉ được dùng khi **mọi câu** khớp đáp án Bộ của đúng mã đề đó. Đề chép từ ảnh không có đáp án để so: phải thấy rõ mã đề in trên giấy, rồi giải lại một số câu để đối chiếu với bảng của Bộ.
3. Mỗi mã đề là một đề riêng với thứ tự câu riêng. Có đáp án mà không có đề thì chỉ lưu đáp án, không tự dựng đề.
4. Công thức, số liệu được tính lại để soát khi có thể.

## Dựng một đề

Chạy trong `de-thi-chinh-thuc/`:

1. Nguồn đề:
   - tệp Word đặt ở `_nguon/de/`, hoặc
   - chép tay vào `chep-tay/<ID>.txt`, ảnh trang đề đặt ở `_nguon/anh-de/<thư mục>/`.
2. Khai báo đề trong `cong-cu/de_nguon.py`, đáp án trong `dap-an-bo-gddt.json`.
3. `python cong-cu/dung_de.py <số>` — ghi đề vào tệp dữ liệu của web và cắt hình vào `web/public/de-thi/`.
4. `node scripts/exam-pdf.mjs` (chạy trong `web/`) — xuất PDF.

Riêng sơ đồ phả hệ câu 39 đề Sinh 218 được vẽ lại (`python cong-cu/ve_pha_he.py`, chạy trước bước 3) vì ảnh chụp có chữ viết tay của thí sinh đè lên.

Thư mục `_nguon/` không đưa lên git.

## ID và tệp

`THPT-<năm>-<môn>-<mã đề>`, thêm `-L2` cho đợt thi thứ hai. Ví dụ `THPT-2026-TOAN-0101`:

- `de-thi-chinh-thuc/pdf/THPT-2026-TOAN-0101-de.pdf`
- `de-thi-chinh-thuc/pdf/THPT-2026-TOAN-0101-dap-an.pdf`
- đáp án của Bộ: `de-thi-chinh-thuc/dap-an-bo-gddt.json`
- đề thi online: `api/services/exam-service/src/main/resources/data/papers/`

Tạo PDF: `node scripts/exam-pdf.mjs` (chạy trong `web/`). Lệnh chỉ xuất đề đã khớp đáp án Bộ.

## Hiện trạng (27/12/2026)

| Môn | 2026 | 2025 | 2024 |
|---|---|---|---|
| Toán | 0101, 0103 | 0101 | 101 |
| Tiếng Anh | 1127, 1134 | 1104 | 401 |
| Vật lí | 0211 | 0203 | 201 |
| Sinh học | 0430 | 0429 | 218 |
| Lịch sử | 0809 | 0827 | 303 |
| Hóa học | 0344 | 0338 | 206 |

- Đủ 6 môn × 3 năm, mỗi ô ít nhất một mã đề: 20 đề, mỗi đề một cặp PDF trong `de-thi-chinh-thuc/pdf/`.
- **Đang chạy trên web:** Toán 0101, 0103; Tiếng Anh 1127, 1134 (đều năm 2026).
- **Mới ở máy, chưa deploy:** 16 đề còn lại (ID 1008–1023).
- Hai đề đợt 2 đang chạy (Tiếng Anh 1102, Lịch sử 0804) chưa có đáp án Bộ để đối chiếu nên chưa xuất PDF.

## Còn thiếu và việc tiếp theo

| # | Việc | Ghi chú |
|---|---|---|
| 1 | Người đọc soát 5 đề chép tay (Lí 201, Anh 401, Sử 303, Hóa 206, Sinh 218) | Đáp án là của Bộ, nhưng lỗi gõ trong câu hỏi thì chỉ đọc đối chiếu mới bắt được |
| 2 | Thử phòng thi với đề cấu trúc 2024 | Chỉ có trắc nghiệm nhiều phương án, 40 hoặc 50 câu |
| 3 | Các mã đề khác | Đã có đáp án Bộ, chưa có đề. Chỉ thêm khi có đúng đề của mã đó |
| 4 | Đáp án đợt 2 năm 2026 | Tìm bản công bố |
| 5 | Toán 2026 mã 103 (tệp bạn để sẵn) | Đối chiếu với đề 0103 đang chạy |
| 6 | Nút "Tải đề", "Tải đáp án" trên trang Thi thử, theo ID | Sửa web |

**Nếu bạn có ảnh chụp hoặc bản quét đề giấy**, đó là nguồn tốt nhất.
