import { Card, Crumbs, Page } from "@/components/common";
import { openCookieSettings } from "@/lib/consent";
import { ROUTES } from "@/routes/routeConfig";

type Section = { title: string; points: string[] };
export type LegalKind = "terms" | "privacy";

const UPDATED = "26/12/2026";

const DOCS: Record<LegalKind, { title: string; intro: string; sections: Section[] }> = {
  terms: {
    title: "Điều khoản sử dụng",
    intro: "Khi tạo tài khoản và dùng Sĩ Tử 9+, bạn đồng ý với các điều khoản dưới đây.",
    sections: [
      { title: "1. Tài khoản", points: [
        "Bạn cung cấp thông tin đúng và tự giữ mật khẩu của mình. Mọi việc làm bằng tài khoản của bạn được xem là do bạn thực hiện.",
        "Hệ thống tạo sẵn một tên đăng nhập. Bạn đổi được, tên không được trùng, và mỗi lần đổi cách nhau ít nhất 3 tháng.",
        "Nếu bạn chưa đủ 16 tuổi, hãy dùng trang khi đã được cha mẹ hoặc người giám hộ đồng ý.",
      ] },
      { title: "2. Đề thi, đáp án và tài liệu", points: [
        "Đề thi và tài liệu chỉ để học tập. Đáp án và lời giải là bản tham khảo, không phải đáp án chính thức, và có thể có sai sót.",
        "Điểm thi thử không bảo đảm kết quả thi thật. Điểm chuẩn và thông tin trường cần được đối chiếu với thông báo chính thức của nhà trường.",
        "Không sao chép hàng loạt, bán lại hay dùng công cụ tự động để lấy dữ liệu của trang.",
      ] },
      { title: "3. Quy tắc cộng đồng", points: [
        "Trao đổi lịch sự. Không đăng nội dung xúc phạm, quấy rối, phản cảm, vi phạm pháp luật, quảng cáo hay spam.",
        "Không đăng thông tin cá nhân của người khác khi chưa được họ đồng ý, và không đăng tài liệu bạn không có quyền chia sẻ.",
        "Không gian lận, mạo danh hay phá hoại hệ thống.",
      ] },
      { title: "4. Xử lý vi phạm", points: [
        "Nội dung vi phạm có thể bị ẩn hoặc xóa.",
        "Tài khoản vi phạm có thể bị tạm ngưng trong một thời gian hoặc bị khóa. Lý do được báo khi bạn đăng nhập.",
      ] },
      { title: "5. Nội dung bạn đăng", points: [
        "Bạn giữ quyền với nội dung của mình và cho phép Sĩ Tử 9+ hiển thị nội dung đó trong phạm vi hoạt động của trang.",
      ] },
      { title: "6. Thay đổi", points: [
        "Trang có thể thay đổi tính năng và điều khoản. Thay đổi quan trọng sẽ được thông báo trên trang trước khi áp dụng.",
      ] },
    ],
  },
  privacy: {
    title: "Chính sách bảo mật",
    intro: "Trang này nói rõ Sĩ Tử 9+ lưu những gì về bạn và dùng để làm gì.",
    sections: [
      { title: "1. Thông tin được lưu", points: [
        "Khi đăng ký: họ tên, email, tên đăng nhập và mật khẩu (chỉ lưu ở dạng đã băm, không đọc ngược được).",
        "Khi bạn tự điền: số điện thoại, ngày sinh, ảnh đại diện, giới thiệu và đường liên kết mạng xã hội.",
        "Khi bạn dùng trang: bài thi đã làm và kết quả, mục đã lưu, nội dung đăng ở cộng đồng, thông báo.",
      ] },
      { title: "2. Dùng để làm gì", points: [
        "Để đăng nhập, chấm bài, hiển thị tiến độ, vận hành cộng đồng và xử lý vi phạm.",
        "Không bán dữ liệu của bạn và không dùng để quảng cáo.",
      ] },
      { title: "3. Ai xem được", points: [
        "Email và số điện thoại không hiển thị cho người khác.",
        "Người đã đăng nhập xem được tiểu sử của bạn.",
        "Đường liên kết và ngày sinh chỉ hiện khi bạn chọn Công khai, hoặc Bạn bè (với người đã kết bạn), ở mục Hồ sơ cá nhân.",
        "Người đã đăng nhập xem được tên, ảnh đại diện và nội dung bạn đăng ở cộng đồng.",
        "Quản trị viên xem được thông tin tài khoản để hỗ trợ và xử lý vi phạm.",
      ] },
      { title: "4. Cookie và dữ liệu trên thiết bị", points: [
        "Cookie đăng nhập là bắt buộc để trang hoạt động.",
        "Một số lựa chọn được ghi nhớ trên trình duyệt của bạn (email đăng nhập, màu nền phòng thi). Bạn tắt được ở Cài đặt cookie.",
        "Trang không dùng cookie đo lường hay quảng cáo.",
      ] },
      { title: "5. Quyền của bạn", points: [
        "Bạn xem và sửa thông tin ở mục Hồ sơ cá nhân và Cài đặt.",
        "Muốn xóa tài khoản và dữ liệu, hãy gửi yêu cầu qua mục Trợ giúp.",
      ] },
    ],
  },
};

/** Terms of use and privacy policy. */
export default function LegalPage({ kind }: { kind: LegalKind }) {
  const doc = DOCS[kind];
  return (
    <Page title={doc.title}>
      <Crumbs items={[["Trang chủ", "#/"], [doc.title]]} />
      <Card as="section" className="mx-auto max-w-3xl p-5 md:p-10">
        <h1 className="text-2xl">{doc.title}</h1>
        <p className="mt-1 text-xs text-slate-500">Cập nhật ngày {UPDATED}</p>
        <p className="mt-4 text-sm leading-relaxed text-slate-700">{doc.intro}</p>
        {doc.sections.map((s) => (
          <section key={s.title} className="mt-6">
            <h2 className="text-base">{s.title}</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
              {s.points.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </section>
        ))}
        <p className="mt-8 flex flex-wrap gap-x-5 border-t border-line pt-3 text-sm font-bold text-indigo-brand">
          <a href={"#" + (kind === "terms" ? ROUTES.privacy : ROUTES.terms)} className="inline-flex min-h-11 items-center hover:underline">{DOCS[kind === "terms" ? "privacy" : "terms"].title}</a>
          <a href={"#" + ROUTES.help} className="inline-flex min-h-11 items-center hover:underline">Trợ giúp</a>
          <button type="button" onClick={openCookieSettings} className="min-h-11 hover:underline">Cài đặt cookie</button>
        </p>
      </Card>
    </Page>
  );
}
