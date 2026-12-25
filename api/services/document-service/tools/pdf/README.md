# Bộ sinh PDF cho Kho tài liệu

Sinh 10 file trong `src/main/resources/data/documents/`. Nội dung tự soạn, chưa được giáo viên thẩm định.

```bash
npm ci
node build.mjs              # tất cả
node build.mjs <slug> ...   # chỉ vài file
```

- Cần Chromium, Chrome hoặc Edge trên máy (đặt `CHROME_PATH` nếu không tự tìm thấy), font Noto Sans và Cambria Math.
- Nội dung ở `content/*.mjs`: `$...$` là công thức toán, `{{...}}` là công thức hóa học.
- Câu có đáp án số phải kèm `check()` để tính lại. Build dừng nếu kết quả khác đáp án in trong file.
- Thêm file mới thì khai báo trong `DocumentSeedData.java`; unit test báo lỗi nếu hai bên lệch nhau.
- Khi nội dung đổi, lần khởi động sau (`SEED_ON_START=true`) sẽ tự thay file cũ. Tên file là khóa nhận diện nên không đổi tên file đã phát hành.
