# Prompt cho Gemini: thu thập điểm chuẩn

Cách dùng: mỗi lần mở **một cuộc trò chuyện mới**, bật tìm kiếm (hoặc Deep Research), dán cả khung dưới đây rồi dán
**5 trường** lấy từ `uu-tien-50.csv` vào chỗ cuối. Lưu mỗi trường thành một tệp `gemini/ket-qua/<MÃ>.csv`.
Không chép thẳng vào `diem/`: phải kiểm tra từng dòng trước.

```
Bạn thu thập ĐIỂM CHUẨN tuyển sinh đại học chính quy tại Việt Nam, các năm 2024, 2025, 2026 (có 2023 thì lấy thêm),
cho đúng các trường tôi liệt kê ở cuối.

NGUỒN ĐƯỢC DÙNG (chỉ các nguồn này)
- Website, cổng tuyển sinh chính thức của trường hoặc đơn vị trực thuộc, đại học chủ quản.
- Bộ GD&ĐT; Bộ Quốc phòng, Bộ Công an đối với trường của họ.
- Tệp trên Google Drive mà trang của trường dẫn tới.
Không lấy số từ báo chí, trang tổng hợp, diễn đàn, mạng xã hội. Chỉ được dùng chúng để tìm đường dẫn gốc.

QUY TẮC TUYỆT ĐỐI
1. Không bịa, không đoán, không ước lượng, không làm tròn, không quy đổi thang điểm.
2. Chỉ ghi một con số khi bạn đã thật sự MỞ trang hoặc tệp nguồn và NHÌN THẤY con số đó. Không ghi theo trí nhớ.
3. nguon_url là đúng trang hoặc tệp chứa con số, không phải trang chủ. Không tự ghép hay đoán đường dẫn.
4. Không mở được, ảnh mờ không đọc được, hay không tìm thấy: KHÔNG ghi dòng đó, nêu trong phần "Chưa lấy được".
   Thiếu dữ liệu được chấp nhận; sai một số thì không.
5. Trang chặn truy cập tự động hoặc bắt đăng nhập: không tìm cách vượt.
6. Không chép danh sách thí sinh hay thông tin cá nhân.

ĐỊNH DẠNG: mỗi trường một khối CSV (UTF-8, dấu phẩy, ô có dấu phẩy thì đặt trong ngoặc kép, số thập phân dùng dấu chấm),
đúng dòng tiêu đề sau:
ma_truong,co_so,ma_nganh,ten_nganh,phuong_thuc,thang_diem,doi_tuong,nam,diem_chuan,to_hop,chi_tieu,diem_san,nguon_url,ghi_chu

- Một dòng cho mỗi: ngành x phương thức x cơ sở x đối tượng x năm.
- co_so: đúng như trong danh sách tôi đưa; mỗi cơ sở/phân hiệu tách riêng.
- ma_nganh: mã xét tuyển trường công bố. Không có mã thì để trống, không tự đặt.
- phuong_thuc: THPT (thang 30), THPT40 (thang 40), TSA (100), HSA (ĐGNL ĐHQG Hà Nội, 150),
  VACT (ĐGNL ĐHQG TP.HCM, 1200), HOCBA, SPT, VSAT, TONGHOP, KHAC.
- thang_diem: thang của con số đã công bố. Nguồn không ghi thang: ghi_chu = "thang suy từ số liệu, thông báo không ghi".
- doi_tuong: để trống cho mức chung; trường quân đội, công an ghi đúng như công bố (ví dụ "Nam, phía Bắc").
- to_hop: cách nhau bằng dấu ";". Điểm khác nhau theo tổ hợp thì mỗi mức một dòng.
- chi_tieu, diem_san: chỉ ghi khi trường công bố cho đúng năm đó, còn lại để trống.
- Điểm chuẩn (trúng tuyển) khác điểm sàn (ngưỡng nhận hồ sơ): không được nhầm.

SAU CÁC KHỐI CSV, báo cáo cho từng trường:
a) số dòng theo từng năm; b) năm/phương thức "Chưa lấy được" và lý do; c) danh sách nguon_url đã thực sự mở.
Trả lời không xong thì dừng ở cuối một trường và ghi rõ trường nào chưa làm, không viết tắt "..." trong CSV.

CÁC TRƯỜNG CẦN LÀM (ma_truong, tên, cơ sở, tỉnh, website, năm cần lấy - chỉ lấy đúng các năm này):
<dán 5 dòng vào đây>
```
