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

const EXAMS = [
  ["Đề thi thử Toán THPT 2025 - Đề 12", "90 phút · 50 câu · 12.4k lượt thi"],
  ["Vật lý - Chuyên Hà Nội Amsterdam", "50 phút · 40 câu · 8.1k lượt thi"],
  ["Tiếng Anh - Sở GD TP.HCM", "60 phút · 50 câu · 6.7k lượt thi"],
];
const GOALS: [string, number, number, string][] = [
  ["Toán học", 8.8, 9.2, "bg-indigo-brand"],
  ["Vật Lý", 8.6, 9.0, "bg-mint"],
  ["Hóa Học", 8.9, 9.3, "bg-sky-500"],
];
const PDFS = [["Sổ tay 50+ Công thức Giải tích 12", "24 trang · 4.2k lượt tải"], ["Bí kíp viết Nghị luận Xã hội 9+", "18 trang · 3.8k lượt tải"]];
const TAGS = ["#THPTQuocGia2027", "#DeChinhThuc2025", "#Toan12", "#SoHaNoi", "#CoLoiGiaiChiTiet", "#DGNL_HCM"];

const Head = ({ t, s, badge }: { t: string; s?: string; badge?: string }) => (
  <div className="mb-4 flex items-start justify-between gap-3">
    <div>
      <h3 className="text-lg">{t}</h3>
      {s && <p className="mt-0.5 text-xs text-slate-500">{s}</p>}
    </div>
    {badge && <Chip tone="mint">{badge}</Chip>}
  </div>
);

export default function HomePage() {
  return (
    <Page title="Luyện thi Đại học chuẩn Gen Z, bứt phá 9+">
      {/* Hero */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="dotgrid relative overflow-hidden rounded-[28px] border border-line bg-gradient-to-br from-indigo-50 via-white to-white p-6 md:p-10 lg:col-span-7">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-xs font-extrabold text-ink"><Icon n="flame" className="size-3.5" />7 ngày liên tiếp</span>
            <Chip tone="mint"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-70" /><span className="relative size-2 rounded-full bg-emerald-500" /></span>1,240+ sĩ tử đang thi</Chip>
          </div>
          <h1 className="mt-5 text-[2.2rem] leading-[1.05] md:text-5xl">Luyện thi Đại học chuẩn Gen Z, cày đề mượt mà – bứt phá <span className="rounded-2xl bg-indigo-brand px-2 text-white">9+</span></h1>
          <p className="mt-5 max-w-xl text-base text-slate-600">Phòng thi thử THPT Quốc Gia & ĐGNL thời gian thực, kho đề chuẩn Bộ GD&ĐT 2021-2026 kèm lời giải chi tiết từng bước cho mọi môn.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href="#/thi-thu" className={btnPrimary + " !py-4 text-base"}><Icon n="play" className="size-4" fill />Vào phòng thi thử ngay</a>
            <a href="#/thi-thu" className={btnGhost + " !py-4 text-base"}><Icon n="file" />Kho đề các năm</a>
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
            <div className="mt-4 flex items-center justify-between border-t border-slate-700 pt-3 text-sm">
              <span className="text-slate-300">Mục tiêu của bạn: <b className="text-white">27.5+ Khối A00</b></span>
              <span className="font-bold text-mint">+0.8 tuần này</span>
            </div>
          </Card>
        </div>
      </section>

      {/* Bento Hub */}
      <section aria-labelledby="hub" className="mt-14">
        <div className="flex items-end justify-between">
          <h2 id="hub" className="text-2xl md:text-3xl">Bento Hub — Luyện thi toàn diện</h2>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Cập nhật hôm nay</span>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {/* Hot exams */}
          <Card as="article" className="p-6">
            <Head t="Đề thi thử đang hot theo năm & môn" s="Bấm vào làm ngay — chấm điểm tự động và xem lời giải chi tiết." />
            <ul className="space-y-3">
              {EXAMS.map(([t, m]) => (
                <li key={t}>
                  <div className="flex items-center gap-4 rounded-2xl border border-line p-4 transition hover:border-indigo-brand hover:bg-indigo-50/40">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{t}</span>
                      <span className="text-xs text-slate-500">{m}</span>
                    </span>
                    <a href="#/thi-thu" className="shrink-0 rounded-xl bg-indigo-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-700">Thi Ngay</a>
                  </div>
                </li>
              ))}
            </ul>
            <a href="#/thi-thu" className="mt-3 inline-block text-xs font-bold text-indigo-brand">Xem tất cả →</a>
          </Card>

          {/* Goal progress */}
          <Card as="article" className="p-6">
            <div className="mb-4 flex items-start justify-between">
              <h3 className="text-lg">Tiến độ mục tiêu 9+</h3>
              <Chip tone="mint">A00 • 26.3 / 27.5</Chip>
            </div>
            <div className="space-y-4">
              {GOALS.map(([name, cur, target, bar]) => (
                <div key={name}>
                  <div className="flex items-center justify-between text-sm font-bold"><span>{name}</span><span className="text-slate-500">{cur} / {target}</span></div>
                  <div className="mt-1.5 h-2.5 rounded-full bg-slate-100"><div className={`h-full rounded-full ${bar}`} style={{ width: `${(cur / target) * 100}%` }} /></div>
                </div>
              ))}
            </div>
            <a href="#/thi-thu" className="mt-5 block rounded-2xl bg-indigo-50 px-4 py-3 text-center text-sm font-bold text-indigo-brand transition hover:bg-indigo-100">Ôn ngay chuyên đề Tích phân (64%) →</a>
          </Card>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {/* Featured PDFs */}
          <Card as="article" className="p-6">
            <Head t="Tài liệu PDF nổi bật" badge="PDF Free" />
            {PDFS.map(([t, m]) => (
              <a key={t} href="#/tai-lieu" className="mb-2 flex items-center gap-3 rounded-xl border border-line p-3 transition hover:border-indigo-brand">
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{t}</span><span className="text-xs text-slate-500">{m}</span></span>
                <Icon n="down" className="size-4 shrink-0 text-indigo-brand" />
              </a>
            ))}
          </Card>

          {/* Q&A */}
          <Card as="article" className="p-6">
            <Head t="Hỏi đáp Q&A sôi nổi" badge="Giải nhanh 5p" />
            <a href="#/hoi-dap" className="mb-2 block rounded-xl border border-line p-3 transition hover:border-indigo-brand">
              <span className="flex items-center gap-2 text-[11px] font-bold"><Chip tone="mint">Đã có lời giải</Chip><span className="text-indigo-brand">#Toan12</span></span>
              <p className="mt-1.5 text-sm font-semibold leading-snug">Cách tìm cực trị hàm hợp chứa dấu giá trị tuyệt đối nhanh?</p>
            </a>
            <a href="#/hoi-dap" className="block rounded-xl border border-line p-3 transition hover:border-indigo-brand">
              <span className="flex items-center gap-2 text-[11px] font-bold text-slate-500"><span>18 bình luận</span><span className="text-indigo-brand">#ReviewNganh</span></span>
              <p className="mt-1.5 text-sm font-semibold leading-snug">27.2 điểm A01 nên chọn Khoa học Máy tính BKHN hay UET?</p>
            </a>
          </Card>

          {/* School lookup */}
          <Card as="article" className="p-6">
            <Head t="Tra cứu trường & Lịch học" />
            <label className="relative block">
              <Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input placeholder="Nhập tên trường hoặc mã ngành..." className="h-11 w-full rounded-xl border border-line bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-indigo-brand" />
            </label>
            <a href="#/lich-hoc" className="mt-3 flex items-center justify-between rounded-xl border border-line p-3 transition hover:border-indigo-brand">
              <span><span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">Lịch hôm nay • 20:00</span><span className="text-sm font-bold">Thi thử Toán Đề Sở TP.HCM</span></span>
              <Chip tone="mint">Nhắc tôi</Chip>
            </a>
          </Card>
        </div>

        {/* Hot tags */}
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
