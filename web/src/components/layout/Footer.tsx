import { Logo } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { openCookieSettings } from "@/lib/consent";

const COLS: [string, [string, string][]][] = [
  ["Môn & Tỉnh thành", [["Toán • Lý • Hóa • Sinh", ROUTES.exam], ["Ngữ Văn • Tiếng Anh", ROUTES.exam], ["Đề Sở GD&ĐT Hà Nội", ROUTES.exam], ["Đề Sở TP.HCM & Chuyên", ROUTES.exam]]],
  ["Tài nguyên & Tra cứu", [["Kho PDF Lớp 10-12", ROUTES.docs], ["Tra cứu điểm chuẩn ĐH", ROUTES.universities], ["Cộng đồng Q&A", ROUTES.qa], ["Gói thành viên", ROUTES.pricing]]],
];

const TAGS = ["#THPT2027", "#Toan12", "#DGNL"];

export default function Footer() {
  return (
    <footer className="mt-6 bg-ink text-slate-300" aria-label="Sơ đồ trang web">
      <div className="mx-auto grid max-w-[1080px] gap-6 px-4 py-8 md:px-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo onDark />
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">Nền tảng luyện thi THPT Quốc Gia & ĐGNL chuẩn Gen Z.</p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
          {COLS.map(([t, ls]) => (
            <div key={t}>
              <h3 className="text-sm font-bold tracking-normal text-lime-300">{t}</h3>
              <ul className="mt-3 text-sm lg:space-y-2">{ls.map(([l, h]) => <li key={l}><a href={"#" + h} className="inline-flex min-h-11 items-center hover:text-white lg:min-h-0">{l}</a></li>)}</ul>
            </div>
          ))}
          <div>
            <h3 className="text-sm font-bold tracking-normal text-lime-300">Chủ đề</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {TAGS.map((t) => <span key={t} className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300">{t}</span>)}
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-5 border-t border-slate-800 px-4 py-3 text-center text-xs text-slate-400">
        <span className="inline-flex min-h-11 items-center lg:min-h-8">© 2026 Sĩ Tử 9+. Luyện thi THPT Quốc gia thông minh.</span>
        <a href={"#" + ROUTES.terms} className="inline-flex min-h-11 items-center hover:text-white lg:min-h-8">Điều khoản sử dụng</a>
        <a href={"#" + ROUTES.privacy} className="inline-flex min-h-11 items-center hover:text-white lg:min-h-8">Chính sách bảo mật</a>
        <button type="button" onClick={openCookieSettings} className="min-h-11 hover:text-white lg:min-h-8">Cài đặt cookie</button>
      </div>
    </footer>
  );
}
