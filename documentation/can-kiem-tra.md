# Danh sách cần kiểm tra trước khi deploy

Cập nhật 25/12/2026. Các thay đổi dưới đây **mới commit trên máy, chưa push, chưa deploy**.
Khi duyệt xong: `git push origin main` là CI/CD chạy lại như cũ.

## A. Bạn duyệt (xem trên máy: `cd web && pnpm dev`)

Lưu ý: chạy trên máy không có backend nên phần thi cần dữ liệu thật chỉ xem đầy đủ sau khi deploy.

### Phòng thi
- [ ] Ba tab Phần I / II / III: chuyển qua lại không mất đáp án, mỗi phần một màu, đánh số câu riêng.
- [ ] Phiếu tô đáp án: chọn phần ngay trên phiếu, đáp án khớp với phần làm bài.
- [ ] Đang làm thì tải lại trang: vào lại đúng bài, đủ đáp án, đồng hồ chạy tiếp.
- [ ] Bấm X thoát ra: trang chọn môn hiện "Bài thi ... đang làm dở" và nút Làm tiếp.
- [ ] Điện thoại: bố cục theo ảnh `2b-M` (Nộp bài ở trên, Trước/Tiếp ở dưới).
- [ ] Kết quả: câu và điểm tách theo từng phần.

### Giới hạn đã biết
- Bài nháp lưu **trên trình duyệt đang dùng**. Đổi máy hoặc xoá dữ liệu trình duyệt thì mất nháp.
- Vắng mặt tới khi hết giờ (quá khoảng 30 đến 90 giây) thì bài không nộp được, hệ thống sẽ báo rõ.
- Phần II: tô 1 trong 4 ý đã tính là "đã làm" câu đó.

## B. Kiểm sau khi deploy
- [ ] Thi thật một đề trên bản deploy: tải lại giữa chừng, đổi phần, nộp bài.
- [ ] Thư mục tải lên ghi được: trước đây `document-service` và `support-service` **không ghi được file**
      (thư mục thuộc root) nên tải PDF và ảnh báo lỗi câu hỏi đều hỏng. Đã sửa trong `api/Dockerfile`.
      Lệnh kiểm: `docker exec thithu9plus-document sh -c 'test -w /app/documents && echo OK'`
      và tương tự với `thithu9plus-support`, `/app/uploads`.
- [ ] Tra cứu trường: lọc Khu vực ra đúng trường (trước đây chọn khu vực nào cũng ra 0).
- [ ] Ổ `/` trên server còn trên 8 GB (script deploy tự dừng nếu thiếu).

## C. Nội dung cần người rà
- [ ] Toàn bộ câu hỏi thi trong ngân hàng do AI soạn, chưa được giáo viên thẩm định.
- [ ] Điểm chuẩn 6 trường là số liệu mẫu, không phải số chính thức.
- [ ] Ngày thi 11/06/2027 là dự kiến theo QĐ 2308/QĐ-BGDĐT, chờ Bộ công bố lịch chính thức.

## D. Còn thiếu hoặc chưa có thật
- [ ] Ảnh nền Đăng nhập: đang cắt từ ảnh thiết kế nên mờ, cần file ảnh gốc.
- [ ] Hỏi đáp Q&A, Gói thành viên, Lịch học: vẫn là nội dung mẫu, chưa có backend.
- [ ] Đăng nhập Google/Facebook và Quên mật khẩu: nút chỉ báo "sắp có".
- [ ] Ô tìm kiếm trên thanh đầu trang và ô đăng ký email ở chân trang: chưa hoạt động.
- [ ] Chưa có cách tạo tài khoản quản trị để tải tài liệu, thêm trường.
- [ ] Tài khoản thử `qa_...@test.local` còn trên server, cần dọn.
