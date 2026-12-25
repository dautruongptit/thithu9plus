import { Icon, Logo } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";

const COLS: [string, [string, string][]][] = [
  ["Đề thi theo năm", [["Đề thi 2027 (Mới)", ROUTES.exam], ["Đề chính thức 2025", ROUTES.exam], ["Đề thi 2024 - 2023", ROUTES.exam], ["Đề thi 2022 - 2021", ROUTES.exam]]],
  ["Môn & Tỉnh thành", [["Toán • Lý • Hóa • Sinh", ROUTES.exam], ["Ngữ Văn • Tiếng Anh", ROUTES.exam], ["Đề Sở GD&ĐT Hà Nội", ROUTES.exam], ["Đề Sở TP.HCM & Chuyên", ROUTES.exam]]],
  ["Tài nguyên & Tra cứu", [["Kho PDF Lớp 10-12", ROUTES.docs], ["Tra cứu điểm chuẩn ĐH", ROUTES.universities], ["Cộng đồng Q&A", ROUTES.qa], ["Gói thành viên", ROUTES.pricing]]],
];

const TAGS = ["#THPT2027", "#Toan12", "#DGNL"];

export default function Footer() {
  return (
    <footer className="mt-16 bg-ink text-slate-300" aria-label="Sơ đồ trang web">
      <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-14 md:px-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo onDark />
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">Nền tảng luyện thi THPT Quốc Gia & ĐGNL chuẩn Gen Z. Nhận đề thi thử mới mỗi tuần qua email:</p>
          <form className="mt-4 flex gap-2" onSubmit={(e) => e.preventDefault()}>
            <label className="sr-only" htmlFor="nl">Email</label>
            <input id="nl" type="email" placeholder="Email của bạn..." className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none focus:border-mint" />
            <button className="min-h-11 min-w-11 rounded-xl bg-lime-300 px-4 text-sm font-extrabold text-ink"><Icon n="mail" className="size-5 sm:hidden" /><span className="hidden sm:inline">Đăng ký</span></button>
          </form>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
          {COLS.map(([t, ls]) => (
            <div key={t}>
              <h3 className="text-sm font-bold tracking-normal text-lime-300">{t}</h3>
              <ul className="mt-3 text-sm lg:space-y-2">{ls.map(([l, h]) => <li key={l}><a href={"#" + h} className="inline-flex min-h-11 items-center hover:text-white lg:min-h-0">{l}</a></li>)}</ul>
            </div>
          ))}
          <div>
            <h3 className="text-sm font-bold tracking-normal text-lime-300">Tag SEO & Cộng đồng</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {TAGS.map((t) => <span key={t} className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300">{t}</span>)}
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-sm font-bold">
              {["TikTok", "Discord", "Facebook"].map((s) => <a key={s} href="#/" className="inline-flex min-h-11 items-center hover:text-mint lg:min-h-0">{s}</a>)}
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-800 py-5 text-center text-xs text-slate-500">© 2026 Sĩ Tử 9+. Luyện thi THPT Quốc gia thông minh.</div>
    </footer>
  );
}
