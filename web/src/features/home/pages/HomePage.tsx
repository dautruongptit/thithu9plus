import { Card, Chip, Icon, Page, btnPrimary, btnGhost } from "@/components/common";
import { pad } from "@/utils/format";
import { useCountdown } from "@/hooks/useCountdown";
import heroStudy from "@/assets/hero-study.png";

// Target: THPT 2027 exam day. The official date is not announced yet; the
// 2026–2027 school-year plan (QĐ 2308/QĐ-BGDĐT) pencils the exam in on
// 11–12/06/2027, so it is shown as "dự kiến" and counts down to the real date.
const EXAM_DATE_LABEL = "11/06/2027";
const EXAM_DATE = new Date("2027-06-11T07:30:00+07:00");
const secondsUntilExam = () => Math.max(0, Math.floor((EXAM_DATE.getTime() - Date.now()) / 1000));

function Countdown() {
  const s = useCountdown(secondsUntilExam());
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  const cells: [string, number, boolean][] = [["Ngày", d, true], ["Giờ", h, false], ["Phút", m, false], ["Giây", s % 60, false]];
  return (
    <div className="grid grid-cols-4 gap-2" role="timer" aria-label="Đếm ngược kỳ thi THPT 2027 (dự kiến)">
      {cells.map(([l, v, hot]) => (
        <div key={l} className="rounded-xl bg-white/10 py-2.5 text-center">
          <div className={`font-mono text-2xl font-extrabold ${hot ? "text-mint" : "text-white"}`}>{pad(v)}</div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{l}</div>
        </div>
      ))}
    </div>
  );
}

// Real features of the app — honest navigation, no fabricated stats.
const FEATURES: { title: string; desc: string; href: string; icon: string }[] = [
  { title: "Thi thử theo môn", desc: "5 môn Toán, Vật lí, Hóa học, Sinh học, Ngoại ngữ — đề bốc ngẫu nhiên từ ngân hàng, chấm điểm tự động kèm lời giải chi tiết.", href: "/thi-thu", icon: "play" },
  { title: "Kho tài liệu PDF", desc: "Tài liệu ôn thi theo môn và chuyên đề — xem trước và tải về.", href: "/tai-lieu", icon: "file" },
  { title: "Tra cứu điểm chuẩn", desc: "Điểm chuẩn đại học theo ngành, so sánh nhanh tối đa 3 trường.", href: "/tra-cuu", icon: "cap" },
  { title: "Hỏi đáp Q&A", desc: "Đặt câu hỏi và nhận lời giải, trao đổi cùng cộng đồng sĩ tử.", href: "/hoi-dap", icon: "chat" },
];

const TAGS = ["#THPTQuocGia2027", "#DeChinhThuc2025", "#Toan12", "#SoHaNoi", "#CoLoiGiaiChiTiet", "#DGNL_HCM"];

export default function HomePage() {
  return (
    <Page title="Luyện thi Đại học chuẩn Gen Z, bứt phá 9+">
      {/* Hero */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="dotgrid relative overflow-hidden rounded-[28px] border border-line bg-gradient-to-br from-indigo-50 via-white to-white p-6 md:p-10 lg:col-span-7">
          <Chip tone="mint"><Icon n="flame" className="size-3.5" />Luyện thi THPT 2027</Chip>
          <h1 className="mt-5 text-[2.2rem] leading-[1.05] md:text-5xl">Luyện thi Đại học chuẩn Gen Z, cày đề mượt mà – bứt phá <span className="rounded-2xl bg-indigo-brand px-2 text-white">9+</span></h1>
          <p className="mt-5 max-w-xl text-base text-slate-600">Phòng thi thử THPT Quốc Gia & ĐGNL, kho đề chuẩn Bộ GD&ĐT kèm lời giải chi tiết từng bước cho mọi môn.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href="#/thi-thu" className={btnPrimary + " !py-4 text-base"}><Icon n="play" className="size-4" fill />Vào phòng thi thử ngay</a>
            <a href="#/tai-lieu" className={btnGhost + " !py-4 text-base"}><Icon n="file" />Kho tài liệu</a>
          </div>
        </div>
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="relative flex-1 overflow-hidden rounded-[28px] border border-line bg-gradient-to-br from-indigo-100 to-white">
            <img src={heroStudy} alt="Học sinh ôn luyện cùng Sĩ Tử 9+" loading="lazy" className="h-full min-h-48 w-full object-contain p-2" />
            <span className="absolute right-6 top-6"><Icon n="sparkle" className="size-6 text-mint" /></span>
          </div>
          <Card className="!border-0 !bg-ink p-6 text-white">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-300">ĐẾM NGƯỢC KỲ THI THPT 2027</span>
              <span className="font-mono text-slate-400">{EXAM_DATE_LABEL} · dự kiến</span>
            </div>
            <div className="mt-4"><Countdown /></div>
          </Card>
        </div>
      </section>

      {/* Bento Hub — real features only */}
      <section aria-labelledby="hub" className="mt-14">
        <h2 id="hub" className="text-2xl md:text-3xl">Bento Hub — Luyện thi toàn diện</h2>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <Card as="article" key={f.href} className="group flex flex-col p-6 transition hover:border-indigo-brand">
              <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n={f.icon} /></span>
              <h3 className="mt-4 text-lg">{f.title}</h3>
              <p className="mt-1.5 flex-1 text-sm text-slate-600">{f.desc}</p>
              <a href={"#" + f.href} className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-indigo-brand">Khám phá <Icon n="right" className="size-4" /></a>
            </Card>
          ))}
        </div>

        {/* Hot topic tags (navigation) */}
        <Card className="mt-5 flex flex-wrap items-center gap-2 p-5">
          <span className="text-sm font-bold text-slate-500">Chủ đề hot:</span>
          {TAGS.map((t, i) => (
            <a key={t} href="#/thi-thu" className={`rounded-full px-3 py-1 text-xs font-bold transition ${i === 0 ? "bg-indigo-50 text-indigo-brand" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{t}</a>
          ))}
        </Card>
      </section>
    </Page>
  );
}
