# Danh sách cần kiểm tra

Cập nhật 25/12/2026. Bản `26084ac` đã được duyệt và **đang chạy trên server**.
Mục có dấu [x] là đã kiểm trên bản thật.

## A. Tính năng mới

### Phòng thi
- [x] Chuyển giữa Phần I / II / III bằng khung Phiếu trả lời: không mất đáp án, mỗi phần đánh số câu riêng.
- [x] Khung Phiếu trả lời giữ như cũ: hiện cả ba phần cùng lúc, có thanh tiến độ.
- [ ] Phiếu tô đáp án: chọn phần ngay trên phiếu, đáp án khớp với phần làm bài.
- [x] Đang làm thì tải lại trang: vào lại đúng bài, đủ đáp án, đồng hồ chạy tiếp.
- [ ] Bấm X thoát ra: trang chọn môn hiện "Bài thi ... đang làm dở" và nút Làm tiếp.
- [ ] Điện thoại: bố cục theo ảnh `2b-M` (Nộp bài ở trên, Trước/Tiếp ở dưới).
- [ ] Kết quả: câu và điểm tách theo từng phần.

### Kho tài liệu
- [ ] Đọc 10 file PDF (5 môn, mỗi môn 1 tổng hợp kiến thức và 1 bài tập có đáp án). Mở trực tiếp tại
      `api/services/document-service/src/main/resources/data/documents/`.
- [ ] Trang Tài liệu: lọc theo môn, "Xem trước" mở ngay trên trình duyệt, "Tải PDF" tải về.

### Giới hạn đã biết
- Bài nháp lưu **trên trình duyệt đang dùng**. Đổi máy hoặc xoá dữ liệu trình duyệt thì mất nháp.
- Vắng mặt tới khi hết giờ (quá khoảng 30 đến 90 giây) thì bài không nộp được, hệ thống sẽ báo rõ.
- Phần II: tô 1 trong 4 ý đã tính là "đã làm" câu đó.

### Tài khoản và tìm kiếm
- [x] Ô tìm kiếm trên thanh đầu trang: ra môn thi, tài liệu, trường; gõ không dấu vẫn tìm được.
- [x] Đang đăng nhập quá 15 phút rồi tải lại trang: vẫn còn đăng nhập (trước đây bị coi là đã đăng xuất, kể cả khi đang thi).
- [ ] Đăng ký xong là đăng nhập luôn (trước đây phải đăng nhập lại mới thi được).

### Menu tài khoản
- [x] Thanh đầu trang chỉ hiện avatar và tên cuối; bấm vào sổ ra Thông tin của tôi, Cài đặt chung, Ngôn ngữ, Trợ giúp, Đăng xuất.
- [x] Đổi tên trong Cài đặt chung: tên trên thanh đầu trang đổi theo ngay.
- [x] Đổi mật khẩu trong Cài đặt chung: đăng nhập lại được bằng mật khẩu mới, thiết bị khác bị đăng xuất.
- [x] Lịch sử thi trong Thông tin của tôi: đủ môn, điểm; "Xem lại" mở đúng bài.
- [ ] Đọc lại nội dung trang Trợ giúp. Kênh hỗ trợ: chờ mã QR nhóm Zalo hoặc Telegram.
- [ ] Ngôn ngữ: mới chỉ có Tiếng Việt, English ghi "Chưa có".

### Ôn câu sai, tiến độ, mục đã lưu
- [x] Trang Thi thử → Ôn lại câu sai (`#/on-cau-sai`): đủ câu sai và bỏ trống của các bài đã nộp, làm từng câu, xem lời giải ngay.
- [x] Trả lời đúng thì câu ra khỏi danh sách. (Thi lại mà sai thì quay lại: mới kiểm bằng test tự động.)
- [x] Thông tin của tôi → Tiến độ học tập: điểm 10 bài gần nhất, chuyên đề yếu nhất xếp trước. Không tính bài nộp trắng.
- [x] Tài liệu đã lưu và trường yêu thích: tải lại trang vẫn còn.

### Trang Quản trị (`#/quan-tri`, chỉ tài khoản quản trị thấy)
- [ ] Tài liệu: tải PDF lên (tối đa 25 MB), xoá. Tài liệu có sẵn đã xoá thì không tự quay lại.
- [ ] Trường: thêm, sửa, xoá, kèm bảng ngành và điểm chuẩn. Trường có sẵn đã xoá thì không tự quay lại.
- [ ] Tài khoản: tạo liên kết đặt lại mật khẩu cho học sinh, dùng được cả khi chưa bật email.

## B. Hạ tầng và lỗi đã sửa
- [x] Thi thật một đề trên bản deploy: tải lại giữa chừng, đổi phần, nộp bài.
- [x] Thư mục tải lên ghi được: trước đây `document-service` và `support-service` **không ghi được file**
      (thư mục thuộc root) nên tải PDF và ảnh báo lỗi câu hỏi đều hỏng. Đã sửa trong `api/Dockerfile`.
      Lệnh kiểm: `docker exec thithu9plus-document sh -c 'test -w /app/documents && echo OK'`
      và tương tự với `thithu9plus-support`, `/app/uploads`.
- [x] Kho tài liệu hiện đủ 10 file. Nếu trống, xem log `document-service` dòng "Document seeding done":
      "10 failed" nghĩa là thư mục vẫn chưa ghi được.
- [ ] "Xem trước" trên điện thoại thật: vài trình duyệt Android không xem được PDF nên sẽ tải file về.
- [x] Thanh đầu trang trên điện thoại chỉ còn một nút tài khoản (trước đây bị lặp nút).
- [x] Tra cứu trường: lọc Khu vực ra đúng trường (trước đây chọn khu vực nào cũng ra 0).
- [x] Ổ `/` trên server còn trên 8 GB (script deploy tự dừng nếu thiếu).

## C. Nội dung cần người rà
- [ ] Toàn bộ câu hỏi thi trong ngân hàng do AI soạn, chưa được giáo viên thẩm định.
- [ ] 10 file PDF do AI soạn: đáp án số đã được tính lại bằng máy, nhưng chưa giáo viên nào đọc.
- [ ] Điểm chuẩn 6 trường là số liệu mẫu, không phải số chính thức.
- [ ] Ngày thi 11/06/2027 là dự kiến theo QĐ 2308/QĐ-BGDĐT, chờ Bộ công bố lịch chính thức.

## D. Còn thiếu hoặc chưa có thật
- [ ] Ảnh nền Đăng nhập: đang cắt từ ảnh thiết kế nên mờ, cần file ảnh gốc.
- [ ] Hỏi đáp Q&A, Gói thành viên, Lịch học: vẫn là nội dung mẫu, chưa có backend.
- [ ] Đăng nhập Google/Facebook: nút chỉ báo "sắp có".
- [ ] Quên mật khẩu: chức năng đã có nhưng **chưa gửi được email** cho tới khi điền `MAIL_HOST`, `MAIL_USERNAME`,
      `MAIL_PASSWORD`, `MAIL_FROM`, `APP_PUBLIC_URL` vào `.env` trên server (mẫu trong `.env.example`).
      Khi chưa điền, trang báo học sinh liên hệ quản trị viên.
- [ ] Ô đăng ký email ở chân trang: chưa hoạt động.
- [x] Tạo tài khoản quản trị (đã tạo 25/12/2026). Muốn đổi mật khẩu khi quên: chạy lại `bash infrastructure/scripts/create-admin.sh` trên server (lệnh hỏi email và mật khẩu).
- [ ] Tài khoản thử `qa_...@test.local` còn trên server, cần dọn.
