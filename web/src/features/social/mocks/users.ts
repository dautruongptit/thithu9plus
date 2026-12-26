import type { CommunityUser, Grade, Role } from "../types";

// Sample members of the preview. They exist in this browser only.
const ago = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();

type Row = [name: string, role: Role, grade: Grade | null, joinedDaysAgo: number, bio: string];

const ROWS: Row[] = [
  ["Nguyễn Minh Anh", "student", 12, 210, "Ôn khối A00, mục tiêu vào ngành Công nghệ thông tin."],
  ["Trần Gia Bảo", "student", 12, 180, "Thích Toán, sợ Hình không gian."],
  ["Lê Thu Hà", "student", 11, 95, "Đang cày Hóa hữu cơ."],
  ["Phạm Đức Huy", "student", 12, 300, "Khối A01. Hỏi nhiều, trả lời cũng nhiều."],
  ["Hoàng Khánh Linh", "student", 12, 12, "Mới tham gia, mong được mọi người giúp."],
  ["Vũ Quang Minh", "student", 11, 150, "Mê Vật lí và cờ vua."],
  ["Đặng Ngọc Trâm", "student", 12, 240, "Ôn khối B00, ước mơ học Y."],
  ["Bùi Tuấn Kiệt", "student", 10, 45, "Lớp 10, học sớm cho đỡ cuống."],
  ["Đỗ Phương Thảo", "student", 12, 190, "Luyện đọc hiểu tiếng Anh mỗi ngày."],
  ["Ngô Hải Đăng", "student", 12, 270, "Thích tìm cách giải ngắn."],
  ["Dương Mỹ Duyên", "student", 11, 60, ""],
  ["Lý Nhật Nam", "student", 12, 130, "Khối D01."],
  ["Phan Bảo Ngọc", "student", 10, 20, "Đang làm quen chương trình THPT."],
  ["Võ Thành Long", "student", 12, 320, "Cố gắng 9+ Toán."],
  ["Trịnh Yến Nhi", "student", 12, 75, ""],
  ["Mai Anh Tuấn", "student", 11, 115, "Thích Sinh học."],
  ["Cao Thị Hồng", "student", 12, 200, "Ôn Lí mỗi tối."],
  ["Đinh Công Sơn", "student", 12, 8, ""],
  ["Tạ Kim Chi", "student", 10, 33, "Muốn học chắc gốc Toán."],
  ["Lương Gia Hân", "student", 12, 165, "Khối B08."],
  ["Hồ Trung Kiên", "student", 12, 140, "Làm đề mỗi cuối tuần."],
  ["Chu Diệu Linh", "student", 11, 88, ""],
  ["La Quốc Việt", "student", 12, 25, "Quyết tâm cải thiện Hóa."],
  ["Kiều Minh Châu", "student", 12, 225, "Thích giải thích lại cho bạn bè."],
  ["Nguyễn Hữu Phúc", "student", 10, 15, ""],
  ["Trần Thị Vân", "student", 12, 105, "Ôn thi và giữ gìn giấc ngủ."],
  ["Phạm Anh Khoa", "student", 11, 170, "Ham Toán tổ hợp."],
  ["Thầy Nguyễn Văn Hùng", "teacher", null, 420, "Giáo viên Toán THPT (tài khoản minh họa)."],
  ["Cô Lê Thị Mai", "teacher", null, 390, "Giáo viên Hóa học (tài khoản minh họa)."],
  ["Thầy Trần Quốc Dũng", "teacher", null, 350, "Giáo viên Vật lí (tài khoản minh họa)."],
  ["Cô Phạm Thanh Hương", "teacher", null, 310, "Giáo viên Tiếng Anh (tài khoản minh họa)."],
  ["Đỗ Minh Trí", "expert", null, 280, "Cộng tác viên môn Sinh học (tài khoản minh họa)."],
  ["Vũ Hoàng Yến", "expert", null, 260, "Cộng tác viên môn Toán (tài khoản minh họa)."],
];

const users: CommunityUser[] = ROWS.map(([name, role, grade, days, communityBio], i) => ({
  id: `m${i + 1}`, name, role, grade, communityBio, joinedAt: ago(days * 24),
}));

export default users;
