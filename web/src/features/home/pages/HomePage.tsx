import { Card, Chip, Icon, Page, btnLime, btnGhost, btnPrimary } from "@/components/common";
import { pad } from "@/utils/format";
import { useCountdown } from "@/hooks/useCountdown";

function Countdown() {
  const s = useCountdown(142 * 86400 + 5 * 3600 + 23 * 60 + 11);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return (
    <div className="flex gap-2" role="timer" aria-label="Đếm ngược kỳ thi">
      {[["Ngày", d], ["Giờ", h], ["Phút", m], ["Giây", s % 60]].map(([l, v]) => (
        <div key={l as string} className="flex-1 rounded-2xl bg-white/90 py-3 text-center text-coral">
          <div className="font-mono text-2xl font-bold sm:text-3xl">{pad(v as number)}</div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{l}</div>
        </div>
      ))}
    </div>
  );
}

const exams = [["Đề thi thử Toán THPT 2027 - Đề 12", "90 phút · 50 câu", "12.4k"], ["Vật lý - Chuyên Hà Nội Amsterdam", "50 phút · 40 câu", "8.1k"], ["Tiếng Anh - Sở GD TP.HCM", "60 phút · 50 câu", "6.7k"]];
const Head = ({ t, href, l = "Xem tất cả" }: { t: string; href: string; l?: string }) => (
  <div className="mb-3 flex items-center justify-between"><h3 className="text-lg">{t}</h3><a href={href} className="text-xs font-bold text-indigo-brand">{l} →</a></div>
);

export default function HomePage() {
  return (
    <Page title="Luyện thi Đại học thông minh, bứt phá điểm 9+">
      <section className="grid gap-4 md:gap-5 lg:grid-cols-12">
        <div className="dotgrid relative overflow-hidden rounded-[28px] border border-line bg-white p-6 md:p-10 lg:col-span-8">
          <div className="flex flex-wrap gap-2">
            <Chip tone="mint"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-70" /><span className="relative size-2 rounded-full bg-emerald-500" /></span>1,240+ sĩ tử đang thi</Chip>
            <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-xs font-extrabold">🔥 7 ngày liên tiếp</span>
          </div>
          <h1 className="mt-5 text-[2.4rem] leading-[1.02] md:text-6xl">Luyện thi Đại học thông minh, bứt phá <span className="rounded-2xl bg-indigo-brand px-2 text-white">điểm 9+</span> không áp lực</h1>
          <p className="mt-5 max-w-xl text-base text-slate-600 md:text-lg">Thi thử chuẩn cấu trúc Bộ GD&ĐT, kho tài liệu PDF, lời giải chi tiết từng câu và cộng đồng giải đáp 24/7 cho học sinh lớp 10-12.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href="#/thi-thu" className={btnLime + " !py-4 text-base"}><Icon n="play" className="size-4" fill />Vào phòng thi thử ngay</a>
            <a href="#/tai-lieu" className={btnGhost + " !py-4 text-base"}><Icon n="file" />Khám phá tài liệu PDF</a>
          </div>
        </div>
        <div className="flex flex-col gap-4 md:gap-5 lg:col-span-4">
          <Card className="flex-1 !border-0 bg-coral p-6 text-white">
            <p className="flex items-center gap-2 text-sm font-bold"><Icon n="clock" className="size-4" />Đếm ngược kỳ thi THPT 2026</p>
            <div className="mt-4"><Countdown /></div>
            <p className="mt-4 text-sm font-semibold text-white/90">Mỗi ngày 1 đề = +0.5 điểm sau 30 ngày.</p>
          </Card>
          <Card className="bg-ink p-6 text-white !border-ink">
            <div className="flex items-center justify-between"><p className="text-sm font-bold text-slate-300">Hôm nay của bạn</p><Chip tone="mint">+120 XP</Chip></div>
            <div className="mt-3 h-2.5 rounded-full bg-slate-700"><div className="h-full w-2/3 rounded-full bg-mint" /></div>
            <p className="mt-2 text-xs text-slate-400">2/3 nhiệm vụ hoàn thành</p>
          </Card>
        </div>
      </section>

      <section aria-labelledby="hub" className="mt-14">
        <h2 id="hub" className="text-3xl md:text-4xl">Mọi thứ bạn cần để ôn thi, một nơi duy nhất</h2>
        <div className="mt-6 grid auto-rows-auto gap-4 md:grid-cols-6 lg:grid-cols-12">
          <Card as="article" className="p-6 md:col-span-6 lg:col-span-6 lg:row-span-2">
            <Head t="Đề thi thử theo môn" href="#/thi-thu" />
            <ul className="space-y-3">
              {exams.map(([t, m, n], i) => (
                <li key={t}><a href="#/thi-thu" className="flex items-center gap-4 rounded-2xl border border-line p-4 transition hover:border-indigo-brand hover:bg-indigo-50/40">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-brand font-mono font-bold text-white">{i + 1}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-bold">{t}</span><span className="text-xs text-slate-500">{m} · {n} lượt thi</span></span>
                  <Icon n="right" className="size-4 text-slate-400" />
                </a></li>
              ))}
            </ul>
            <a href="#/thi-thu" className={btnPrimary + " mt-4 w-full"}>Làm đề ngay</a>
          </Card>

          <Card as="article" className="p-6 md:col-span-3 lg:col-span-3">
            <Head t="Tài liệu PDF hot" href="#/tai-lieu" />
            {["Tổng ôn Hàm số 12", "Công thức Lý 12", "Sơ đồ Hóa hữu cơ"].map((t) => (
              <a key={t} href="#/tai-lieu" className="mb-2 flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50"><span className="grid h-10 w-8 place-items-center rounded-md border border-line bg-slate-50 text-[8px] font-bold text-coral">PDF</span><span className="text-sm font-semibold leading-tight">{t}</span></a>
            ))}
          </Card>

          <a href="#/thi-thu" className="group rounded-3xl border border-line bg-indigo-brand p-6 text-white md:col-span-3 lg:col-span-3">
            <p className="text-xs font-bold text-indigo-200">Đề thi theo môn</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{["Toán", "Văn", "Anh", "Lý", "Hóa", "Sinh", "Sử", "Địa", "ĐGNL"].map((x) => <span key={x} className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold">{x}</span>)}</div>
            <p className="mt-4 text-sm font-bold">Chọn môn & vào thi →</p>
          </a>

          <Card as="article" className="p-6 md:col-span-3 lg:col-span-4">
            <Head t="Q&A nổi bật" href="#/hoi-dap" />
            {["Cách tìm cực trị hàm bậc 4?", "Ngành CNTT nên chọn trường nào?"].map((q, i) => (
              <a key={q} href="#/hoi-dap" className="mb-2 flex items-start gap-3 rounded-xl p-2 hover:bg-slate-50"><Chip tone="indigo"><Icon n="up" className="size-3" />{128 - i * 40}</Chip><span className="text-sm font-semibold leading-snug">{q}</span></a>
            ))}
          </Card>

          <a href="#/tra-cuu" className="rounded-3xl border border-line bg-mint p-6 md:col-span-3 lg:col-span-4">
            <Icon n="pin" className="size-7" />
            <h3 className="mt-3 text-xl">Tra cứu điểm chuẩn</h3>
            <p className="mt-1 text-sm font-medium">So sánh tới 3 trường theo điểm 3 năm, học phí, tỉ lệ việc làm.</p>
            <span className="mt-4 inline-block rounded-xl bg-ink px-4 py-2 text-sm font-bold text-white">Tra cứu →</span>
          </a>

          <a href="#/lich-hoc" className="block rounded-3xl border border-line bg-white p-6 md:col-span-6 lg:col-span-4">
            <div className="flex items-center justify-between"><h3 className="text-lg">Lịch học tuần này</h3><Icon n="cal" className="size-5 text-indigo-brand" /></div>
            <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-slate-500">
              {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d, i) => (
                <div key={d}><div>{d}</div><div className={`mt-1 grid h-12 place-items-center rounded-lg ${[0, 2, 4].includes(i) ? "bg-indigo-brand" : i === 5 ? "bg-coral" : "bg-slate-100"}`}>{i === 2 && <span className="size-1.5 rounded-full bg-mint" />}</div></div>
              ))}
            </div>
          </a>
        </div>
      </section>
    </Page>
  );
}
