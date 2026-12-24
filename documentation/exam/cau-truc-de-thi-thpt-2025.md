# Cấu trúc đề thi tốt nghiệp THPT từ năm 2025

> Nguồn gốc: **Quyết định 764/QĐ-BGDĐT** của Bộ GD&ĐT về cấu trúc định dạng đề thi
> Kỳ thi tốt nghiệp THPT từ năm 2025. Tài liệu này tổng hợp để cấu hình phần
> **Thi thử Online**. Số liệu mang tính tham khảo — khi áp dụng cho một năm cụ thể
> phải đối chiếu văn bản chính thức của Bộ cho năm đó.
>
> Tra cứu & xác nhận: cuối 2026. Cần kiểm tra lại nếu có quy định mới cho 2026+.

## 1. Thời gian làm bài theo môn

| Môn | Thời gian |
|---|---:|
| Ngữ văn (tự luận — **không nằm trong hệ thi thử trắc nghiệm**) | 120 phút |
| Toán | **90 phút** |
| Tất cả các môn trắc nghiệm còn lại | **50 phút** |

Hệ thống Thi thử Online là thi thử THPT Quốc gia, nên **thời gian cố định theo Bộ**,
người thi **không được chọn** thời gian.

## 2. Cấu trúc 3 phần của đề trắc nghiệm (từ 2025)

- **Phần I — Trắc nghiệm nhiều lựa chọn:** mỗi câu 4 phương án A/B/C/D, chọn 1 đáp án đúng.
- **Phần II — Đúng/Sai:** mỗi câu gồm 4 ý; mỗi ý chọn Đúng hoặc Sai.
- **Phần III — Trả lời ngắn:** thí sinh tự điền đáp án (số hoặc chuỗi), có chuẩn hóa khi chấm.

## 3. Số câu theo môn (Phần I / II / III)

| STT | Môn | Thời gian | Phần I | Phần II | Phần III | Tổng câu |
|---|---|---:|---:|---:|---:|---:|
| 1 | Toán | 90 | 12 | 4 | 6 | 22 |
| 2 | Vật lí | 50 | 18 | 4 | 6 | 28 |
| 3 | Hóa học | 50 | 18 | 4 | 6 | 28 |
| 4 | Sinh học | 50 | 18 | 4 | 6 | 28 |
| 5 | Địa lí | 50 | 18 | 4 | 6 | 28 |
| 6 | Lịch sử | 50 | 24 | 4 | 0 | 28 |
| 7 | Giáo dục kinh tế & pháp luật | 50 | 24 | 4 | 0 | 28 |
| 8 | Tin học | 50 | 24 | 6 | 0 | 30 |
| 9.1 | Công nghệ công nghiệp | 50 | 24 | 4 | 0 | 28 |
| 9.2 | Công nghệ nông nghiệp | 50 | 24 | 4 | 0 | 28 |
| 10 | Ngoại ngữ (Anh/Pháp/Trung/Nhật/Hàn/Nga/Đức) | 50 | 40 | 0 | 0 | 40 |

## 4. Thang điểm (tổng 10 điểm)

- **Phần I:** mỗi câu đúng **0,25 điểm**.
- **Phần II (Đúng/Sai):** điểm tăng theo số ý đúng trong câu (ví dụ phổ biến: đúng 1 ý 0,1 – 2 ý 0,25 – 3 ý 0,5 – 4 ý 1,0 điểm/câu). Đối chiếu văn bản để lấy biểu điểm chính xác.
- **Phần III (Trả lời ngắn):** **Toán 0,5 điểm/câu**; các môn khác **0,25 điểm/câu**.

## 5. Áp dụng trong hệ thống hiện tại

- **Thi thử Online** mở 5 môn trắc nghiệm theo yêu cầu: **Toán, Vật lý, Sinh học, Hóa học, Ngoại ngữ**.
- Người thi **chỉ chọn môn**; **không chọn chủ đề**, **không chọn thời gian** (thời gian theo bảng trên).
- Đề được **bốc ngẫu nhiên từ toàn bộ ngân hàng câu hỏi của môn** (không theo chủ đề).
- **Đã hỗ trợ ĐỦ 3 dạng câu hỏi:** Phần I (Nhiều lựa chọn), Phần II (Đúng/Sai — mỗi câu 4 ý, chấm theo
  biểu điểm Bộ: 1 ý 0,1 – 2 ý 0,25 – 3 ý 0,5 – 4 ý 1,0), Phần III (Trả lời ngắn — chuẩn hóa đáp án khi chấm).
  Phòng thi render riêng từng dạng; kết quả hiện đúng/sai từng ý (Đúng/Sai) và đáp án đúng (Trả lời ngắn).
- **Cách tính điểm:** theo biểu điểm từng phần — Phần I 0,25 điểm/câu; Phần II tối đa 1,0 điểm/câu;
  Phần III Toán 0,5, môn khác 0,25 điểm/câu. Một đề đủ cấu trúc đúng bằng 10 điểm (làm tròn 2 chữ số).
- Server tự quyết định thời gian, số câu từng phần và điểm (`ExamBlueprint` trong exam-service); người thi chỉ chọn môn.
- **Ngân hàng câu hỏi:** đủ 5 môn (Toán, Vật lí, Hóa học, Sinh học, Tiếng Anh). Đây là **câu hỏi mẫu do AI soạn,
  chưa được giáo viên thẩm định**, số lượng mới vừa đủ một đề nên các lần thi sẽ lặp câu nhiều.

## 6. Việc cần làm tiếp

1. Giáo viên rà soát câu hỏi mẫu; bổ sung ngân hàng để đề đa dạng hơn.
2. Ngoại ngữ khác ngoài Tiếng Anh.
3. Cấu hình cấu trúc đề theo năm thi (hiện cố định theo 2025).

## Nguồn tham khảo

- Thư viện Pháp luật — Cấu trúc đề thi tốt nghiệp THPT năm 2025 và cách tính điểm: https://thuvienphapluat.vn/chinh-sach-phap-luat-moi/vn/ho-tro-phap-luat/chinh-sach-moi/85588/cau-truc-de-thi-tot-nghiep-thpt-nam-2025
- Tiền Phong — Bộ GD&ĐT công bố cấu trúc định dạng đề thi từ năm 2025: https://tienphong.vn/bo-gddt-cong-bo-cau-truc-dinh-dang-de-thi-ky-thi-tot-nghiep-thpt-tu-nam-2025-post1618608.tpo
- Báo Đà Nẵng — Cấu trúc và biểu điểm đề thi Tốt nghiệp THPT từ 2025: https://baodanang.vn/bo-gd-dt-cong-bo-cau-truc-va-bieu-diem-de-thi-tot-nghiep-thpt-tu-2025-3159652.html
- USTH — Ban hành cấu trúc định dạng đề thi tốt nghiệp THPT từ năm 2025 (QĐ 764/QĐ-BGDĐT): https://tuyensinh.usth.edu.vn/ban-hanh-cau-truc-dinh-dang-de-thi-tot-nghiep-thpt-tu-nam-2025-2739/

*Lưu ý: các đường dẫn trên là bài tổng hợp/đưa tin, không phải bản PDF gốc của văn bản. Khi cần trích dẫn chính thức, tải Quyết định 764/QĐ-BGDĐT trực tiếp từ cổng Bộ GD&ĐT (moet.gov.vn).*
