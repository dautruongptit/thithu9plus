# Kế hoạch dữ liệu tuyển sinh toàn quốc

Lập ngày 27/12/2026.

## Yêu cầu

- Đủ các đại học, trường đại học, học viện trong cả nước, phân biệt rõ từng cơ sở.
- Điểm chuẩn đúng như trường đã công bố, các năm 2024, 2025, 2026. Lấy thêm 2023 khi cùng nguồn có sẵn.
- Trang tra cứu chỉ hiện 5 ngành cao nhất; "Xem tất cả ngành" mở trang chi tiết của trường.

## Quy mô

Đang có 6 trường, 329 ngành, 1.024 điểm. Báo chí dẫn thống kê của Bộ GD&ĐT: khoảng **226 cơ sở**
giáo dục đại học (chưa tính phân hiệu là mục riêng). Con số chính xác của ta là danh mục làm ở đợt 0.
Hệ thống đang được sắp xếp, sáp nhập; tên và mã ghi theo mùa tuyển sinh 2026.

## Nguồn và cách kiểm tra

Quy cách đầy đủ ở [du-lieu-tuyen-sinh/README.md](du-lieu-tuyen-sinh/README.md). Tóm tắt:

1. Số liệu chỉ lấy từ trường, đại học chủ quản, Bộ GD&ĐT hoặc bộ quản lý trường. Trang tổng hợp
   (tuyensinh247, hocmai, báo) chỉ để tìm đường dẫn.
2. Mỗi dòng điểm có đường dẫn nguồn. Không xác minh được thì để trống.
3. Kiểm tra hai lượt: người thu thập chạy `kiem_tra.py`; người duyệt tải lại nguồn và so **từng số**,
   trường nào lệch thì trả lại. Đạt cả hai mới được nạp.

## Phân biệt cơ sở

| Trường hợp | Cách lưu |
|---|---|
| Cơ sở có mã tuyển sinh riêng (ví dụ Ngoại thương phía Nam) | Một mục trường riêng, ghi mã trường gốc và tên cơ sở |
| Nhiều cơ sở dùng chung một mã | Một mục trường, mỗi ngành ghi tên cơ sở |

Trên web: nhãn cơ sở cạnh tên trường, lọc theo tỉnh của **cơ sở**, trang chi tiết có liên kết qua lại giữa
các cơ sở cùng trường.

## Việc phần mềm, phải xong trước khi nạp số lượng lớn

| # | Việc | Lý do |
|---|---|---|
| 1 | API tra cứu trả theo trang **trường** (số ngành, 5 ngành cao nhất, mức tăng giảm) và truy vấn trong DB | Trang hiện tải toàn bộ ngành, 50 dòng mỗi lượt gọi; 10.000 ngành là 200 lượt |
| 2 | Cột điểm thành `DECIMAL(6,2)` | Đánh giá năng lực ĐHQG TP.HCM thang 1200, cột hiện tại tối đa 999,99 |
| 3 | Thêm tên viết tắt, mã trường gốc, cơ sở (trường và ngành), đối tượng (nam/nữ, miền); khóa ngành gồm cả tổ hợp | Phân biệt cơ sở, điểm trường quân đội, công an, và trường công bố mỗi tổ hợp một mức điểm (ví dụ QHX) |
| 4 | Lưu đường dẫn nguồn, hiện ở trang chi tiết | Người học tự đối chiếu được |
| 5 | Logo và tên viết tắt lấy từ dữ liệu, bỏ danh sách viết cứng trong `brand.ts` | 200 trường không thể sửa code từng trường |
| 6 | Công cụ sinh migration từ CSV, kèm kiểm tra số dòng trong `MigrationTest` | Nạp từng đợt, có kiểm tra trên MySQL ở CI |
| 7 | Dòng có `doi_tuong` hiện kèm nhãn, không tính là điểm chung (trừ ngành chỉ có các dòng này, như trường quân đội); hiện ghi chú của trường; bỏ đuôi `-2024` ở mã ngành đã ngừng khi hiển thị | Giữ đúng ý nghĩa con số trường công bố |

## Phân công

| Ai | Việc | Được sửa |
|---|---|---|
| Phiên "Giao tiếp Thi thu 2027" | Danh mục trường; thu thập điểm, logo theo từng đợt; chạy `kiem_tra.py` | Chỉ `documentation/du-lieu-tuyen-sinh/`. Không sửa code, không commit, không đụng server |
| Phiên "Thi thu 2027" | Việc phần mềm 1–7; kiểm tra lượt hai; sinh migration; CI, deploy, kiểm tra trên web | Toàn bộ repo và server |
| Bạn | Duyệt từng đợt trước khi đưa lên server | |

## Các đợt

| Đợt | Nội dung |
|---|---|
| 0 | Danh mục toàn quốc: trường, mã, cơ sở, tỉnh, website |
| 1 | Chạy thử 11 trường Hà Nội (có trường hai cơ sở để thử cách lưu) |
| 2 | TP. Hồ Chí Minh |
| 3 | Hà Nội còn lại và miền Bắc |
| 4 | Miền Trung và Tây Nguyên |
| 5 | Miền Nam còn lại |
| 6 | Quân đội, công an, nghệ thuật, thể dục thể thao |

Đợt 1 gồm: ĐH Khoa học Tự nhiên và ĐH Khoa học Xã hội và Nhân văn (ĐHQGHN), ĐH Sư phạm Hà Nội,
ĐH Y Hà Nội, ĐH Công nghiệp Hà Nội, ĐH Xây dựng Hà Nội, ĐH Thương mại, Học viện Ngân hàng, Học viện
Tài chính, Học viện Công nghệ Bưu chính Viễn thông, ĐH Giao thông Vận tải.

## Mặc định đang dùng (đổi được)

- Làm trước điểm thi tốt nghiệp THPT. Phương thức khác nằm cùng thông báo thì ghi luôn; thông báo riêng
  (học bạ, đánh giá năng lực) làm sau.
- Không gồm cao đẳng.

## Rủi ro

- Nhiều trường công bố bằng ảnh hoặc PDF scan: phải đọc bằng mắt, chậm và dễ sai, nên lượt kiểm tra thứ
  hai không được bỏ.
- Thông báo năm cũ có thể đã bị gỡ: để trống, ghi lại.
- Khối lượng lớn, kéo dài nhiều phiên làm việc. Tốc độ thực tế báo sau đợt 1.
