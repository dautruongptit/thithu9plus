import { Icon } from "@/components/common";

const COLS: [string, [string, string][]][] = [
  ["Đề thi theo môn", [["Đề thi thử Toán", "/thi-thu"], ["Đề thi thử Vật lý", "/thi-thu"], ["Đề thi thử Hóa học", "/thi-thu"], ["Đề thi thử Tiếng Anh", "/thi-thu"], ["Đề thi theo tỉnh thành", "/thi-thu"]]],
  ["Tài liệu lớp 10-12", [["Tài liệu Toán 12", "/tai-lieu"], ["Tài liệu Lý 11", "/tai-lieu"], ["Tài liệu Hóa 10", "/tai-lieu"], ["Đóng góp tài liệu", "/tai-lieu"]]],
  ["Tra cứu điểm chuẩn", [["Điểm chuẩn ĐH 2027", "/tra-cuu"], ["So sánh trường", "/tra-cuu"], ["Học phí các trường", "/tra-cuu"], ["Lịch học & nhắc nhở", "/lich-hoc"]]],
  ["Blog kinh nghiệm thi", [["Cách học Toán 9+", "/hoi-dap"], ["Chọn ngành, chọn trường", "/hoi-dap"], ["Quản lý thời gian ôn thi", "/lich-hoc"], ["Gói thành viên", "/goi-thanh-vien"]]],
];

export default function Footer() {
  return (
    <footer className="mt-16 bg-ink text-slate-300" aria-label="Sơ đồ trang web">
      <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-14 md:px-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="text-xl font-extrabold text-white">LuyenThi<span className="text-mint">24</span></p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">Nhận đề thi thử mới và mẹo ôn thi mỗi tuần. Không spam, huỷ bất cứ lúc nào.</p>
          <form className="mt-4 flex gap-2" onSubmit={(e) => e.preventDefault()}>
            <label className="sr-only" htmlFor="nl">Email</label>
            <input id="nl" type="email" placeholder="email@cuaban.com" className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none focus:border-mint" />
            <button className="rounded-xl bg-mint px-4 text-sm font-extrabold text-ink"><Icon n="mail" className="size-5 sm:hidden" /><span className="hidden sm:inline">Đăng ký</span></button>
          </form>
          <div className="mt-5 flex gap-2">
            {["TikTok", "Discord", "Facebook"].map((s) => <a key={s} href="#/" className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-bold hover:border-mint hover:text-mint">{s}</a>)}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
          {COLS.map(([t, ls]) => (
            <div key={t}>
              <h3 className="text-sm font-bold tracking-normal text-white">{t}</h3>
              <ul className="mt-3 space-y-2 text-sm">{ls.map(([l, h]) => <li key={l}><a href={"#" + h} className="hover:text-white">{l}</a></li>)}</ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-slate-800 py-5 text-center text-xs text-slate-500">© 2027 LuyenThi24. Luyện thi THPT Quốc gia thông minh.</div>
    </footer>
  );
}
