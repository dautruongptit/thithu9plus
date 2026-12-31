import { Card, Crumbs, Icon, Page } from "@/components/common";

const TOPICS: [string, [string, string][]][] = [
  ["Thi thử", [
    ["Có những môn nào, thời gian bao lâu?", "Toán 90 phút. Vật lí, Hóa học, Sinh học và Tiếng Anh mỗi môn 50 phút. Chọn đề trong danh sách ở trang Thi thử; đề được soạn theo cấu trúc đề thi tốt nghiệp THPT từ năm 2025."],
    ["Đang thi mà tải lại trang hoặc lỡ thoát ra thì sao?", "Đáp án được lưu trên trình duyệt bạn đang dùng. Tải lại trang sẽ vào lại đúng bài. Nếu đã bấm thoát, mở trang Thi thử và chọn Làm tiếp. Đồng hồ vẫn chạy trong lúc bạn vắng mặt."],
    ["Hết giờ thì chuyện gì xảy ra?", "Bài tự nộp khi đồng hồ về 0, miễn là bạn đang mở phòng thi. Nếu bạn đã thoát ra trước đó và quay lại khi đã hết giờ, bài không nộp được nữa."],
    ["Có làm tiếp trên máy khác được không?", "Chưa. Bài đang làm chỉ nằm trên trình duyệt đã bắt đầu thi. Xoá dữ liệu trình duyệt cũng làm mất bài đang làm."],
  ]],
  ["Cách tính điểm", [
    ["Phần I, trắc nghiệm nhiều lựa chọn", "Mỗi câu đúng được 0,25 điểm."],
    ["Phần II, đúng sai", "Mỗi câu có 4 ý. Đúng 1 ý được 0,1 điểm, 2 ý được 0,25 điểm, 3 ý được 0,5 điểm, cả 4 ý được 1 điểm."],
    ["Phần III, trả lời ngắn", "Mỗi câu đúng được 0,5 điểm với môn Toán và 0,25 điểm với các môn khác. Đáp án tối đa 4 ký tự gồm chữ số, dấu trừ ở đầu và dấu phẩy, ví dụ -2,5."],
  ]],
  ["Ôn tập", [
    ["Câu làm sai được gom ở đâu?", "Bấm vào ảnh đại diện, chọn Thông tin của tôi, rồi bấm nút Ôn câu sai ở phần Tiến độ học tập. Ở đó có những câu bạn làm sai hoặc bỏ trống trong các bài đã nộp, trừ bài nộp trắng. Trả lời đúng thì câu đó ra khỏi danh sách, thi lại mà sai thì quay lại."],
    ["Xem mình yếu phần nào ở đâu?", "Bấm vào ảnh đại diện rồi chọn Thông tin của tôi. Phần Tiến độ học tập có điểm các bài gần nhất và tỉ lệ câu đúng theo từng chuyên đề."],
    ["Lưu tài liệu hoặc trường để xem lại thế nào?", "Đăng nhập rồi bấm biểu tượng đánh dấu ở tài liệu hoặc trường. Danh sách đi theo tài khoản nên máy khác cũng thấy."],
  ]],
  ["Tài khoản", [
    ["Quên mật khẩu thì làm thế nào?", "Ở trang Đăng nhập, bấm Quên mật khẩu và nhập email của bạn. Nếu hệ thống báo chưa gửi được email, hãy nhờ quản trị viên tạo liên kết đặt lại cho bạn."],
    ["Đổi tên hoặc mật khẩu ở đâu?", "Bấm vào ảnh đại diện ở góc trên bên phải. Tên sửa ở Thông tin của tôi; tên đăng nhập và mật khẩu đổi ở Cài đặt chung. Đổi mật khẩu xong, các thiết bị khác sẽ phải đăng nhập lại."],
  ]],
  ["Tài liệu và điểm chuẩn", [
    ["Tài liệu lấy từ đâu?", "Tài liệu có sẵn do Sĩ Tử 9+ tự soạn và chưa được giáo viên thẩm định. Hãy đối chiếu với sách giáo khoa khi ôn tập."],
    ["Điểm chuẩn có chính xác không?", "Điểm chuẩn lấy từ công bố của các trường; một số trường lấy qua báo chính thống và có ghi ở mục Ghi chú của từng ngành. Chỗ để dấu — là chưa có số được xác minh. Hãy đối chiếu lại thông báo của trường trước khi đăng ký nguyện vọng."],
  ]],
];

export default function HelpPage() {
  return (
    <Page title="Trợ giúp">
      <div className="mx-auto max-w-3xl">
        <Crumbs items={[["Trang chủ", "#/"], ["Trợ giúp"]]} />
        <h1 className="sr-only">Trợ giúp</h1>
        <div className="grid gap-6">
          {TOPICS.map(([topic, items]) => (
            <section key={topic}>
              <h2 className="text-xl">{topic}</h2>
              <Card className="mt-3 divide-y divide-line overflow-hidden">
                {items.map(([q, a]) => (
                  <details key={q} className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 font-bold hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 flex-1">{q}</span>
                      <Icon n="chevron" className="size-4 shrink-0 text-slate-400 transition group-open:rotate-180" />
                    </summary>
                    <p className="px-5 pb-4 leading-relaxed text-slate-600">{a}</p>
                  </details>
                ))}
              </Card>
            </section>
          ))}
        </div>
      </div>
    </Page>
  );
}
