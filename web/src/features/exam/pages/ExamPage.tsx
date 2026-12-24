import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Card, Chip, Crumbs, Icon, Page, btnPrimary } from "@/components/common";
import { pad } from "@/utils/format";
import { useCountdown } from "@/hooks/useCountdown";

const TOTAL = 50;
const SUBJECTS = ["Toán", "Ngữ Văn", "Tiếng Anh", "Vật Lý", "Hóa Học", "Sinh Học", "Lịch Sử", "Địa Lý", "ĐGNL"];
const LEVELS = ["Cơ bản", "Trung bình", "Nâng cao"];
const TIMES = [45, 60, 90];

const T = [
  { t: "Cho hàm số f(x) = x³ − 3x + 2. Giá trị cực đại của hàm số là:", f: "f'(x) = 3x² − 3", o: ["0", "2", "4", "−1"], c: 2, sol: ["Giải f'(x) = 0 ⇔ x = ±1.", "f''(x) = 6x, nên f''(−1) = −6 < 0: x = −1 là điểm cực đại.", "Giá trị cực đại: f(−1) = −1 + 3 + 2 = 4."], pdf: ["Tổng ôn Hàm số & Đồ thị 12", "Cực trị hàm bậc 3"] },
  { t: "Tính tích phân sau:", f: "I = ∫₀¹ (2x + 1) dx", o: ["1", "2", "3", "4"], c: 1, sol: ["Nguyên hàm: ∫(2x + 1)dx = x² + x + C.", "I = (1² + 1) − (0² + 0) = 2."], pdf: ["Tuyển tập 500 bài Tích phân"] },
  { t: "Nghiệm của phương trình logarit sau là:", f: "log₂(x − 1) = 3", o: ["x = 7", "x = 8", "x = 9", "x = 10"], c: 2, sol: ["Điều kiện: x > 1.", "log₂(x − 1) = 3 ⇔ x − 1 = 2³ = 8.", "Vậy x = 9 (thỏa điều kiện)."], pdf: ["Chuyên đề Mũ & Logarit"] },
  { t: "Tìm giới hạn:", f: "lim (x→0) sin(x) / x", o: ["0", "1", "∞", "Không tồn tại"], c: 1, sol: ["Đây là giới hạn đặc biệt.", "lim (x→0) sin x / x = 1."], pdf: ["Công thức giới hạn cần nhớ"] },
];
function getQ(n: number) {
  const b = T[n % 4], s = Math.floor(n / 4) % 4;
  const o = b.o.map((_, i) => b.o[(i + s) % 4]);
  return { ...b, o, c: o.indexOf(b.o[b.c]) };
}

type Ans = Record<number, number>;
type Stage = { s: "select" } | { s: "exam"; title: string; dur: number } | { s: "result"; title: string; ans: Ans; dur: number; elapsed: number };

export default function ExamPage({ Shell }: { Shell: ComponentType<{ route: string; children: ReactNode }> }) {
  const [st, setSt] = useState<Stage>({ s: "select" });
  if (st.s === "exam") return <Room key={st.title} title={st.title} dur={st.dur} onFinish={(ans, elapsed) => setSt({ s: "result", title: st.title, ans, dur: st.dur, elapsed })} onExit={() => setSt({ s: "select" })} />;
  return (
    <Shell route="/thi-thu">
      {st.s === "select" ? <Select onStart={(title, dur) => setSt({ s: "exam", title, dur })} /> : <Results {...st} onRetry={() => setSt({ s: "select" })} />}
    </Shell>
  );
}

/* ---------- State 1: selection ---------- */
function Pills({ label, items, v, set, fmt = (x: string | number) => String(x) }: { label: string; items: (string | number)[]; v: string | number; set: (x: any) => void; fmt?: (x: any) => string }) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={label}>
        {items.map((x) => <button key={x} aria-pressed={v === x} onClick={() => set(x)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition ${v === x ? "border-indigo-brand bg-indigo-brand text-white" : "border-line bg-white hover:border-indigo-300"}`}>{fmt(x)}</button>)}
      </div>
    </div>
  );
}

function Select({ onStart }: { onStart: (t: string, d: number) => void }) {
  const [sub, setSub] = useState("Toán");
  const [lv, setLv] = useState("Tất cả");
  const [time, setTime] = useState(90);
  const exams = Array.from({ length: 6 }, (_, i) => ({ title: `Đề thi thử ${sub} THPT 2027 - Đề ${i + 1}`, lv: LEVELS[i % 3], n: ((i * 37 + sub.length * 13) % 90) / 10 + 2 })).filter((e) => lv === "Tất cả" || e.lv === lv);
  return (
    <Page title="Thi thử Online theo môn">
      <Crumbs items={[["Trang chủ", "#/"], ["Thi thử Online"]]} />
      <h1 className="text-3xl md:text-5xl">Chọn môn & vào phòng thi thử</h1>
      <p className="mt-2 text-slate-600">Đề chuẩn cấu trúc, chấm điểm tức thì và lời giải chi tiết từng câu.</p>
      <Card className="mt-6 space-y-5 p-5 md:p-6">
        <Pills label="Môn thi" items={SUBJECTS} v={sub} set={setSub} />
        <div className="grid gap-5 md:grid-cols-2">
          <Pills label="Độ khó" items={["Tất cả", ...LEVELS]} v={lv} set={setLv} />
          <Pills label="Thời gian làm bài" items={TIMES} v={time} set={setTime} fmt={(x) => `${x} phút`} />
        </div>
      </Card>
      <h2 className="mt-8 text-2xl">{exams.length} đề môn {sub}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {exams.map((e) => (
          <Card as="article" key={e.title} className="flex flex-col p-5 transition hover:border-indigo-brand">
            <div className="flex items-center gap-2"><Chip tone={e.lv === "Cơ bản" ? "mint" : e.lv === "Nâng cao" ? "coral" : "indigo"}>{e.lv}</Chip><Chip>{TOTAL} câu</Chip></div>
            <h3 className="mt-3 flex-1 text-lg leading-snug">{e.title}</h3>
            <p className="mt-2 text-xs text-slate-500">{e.n.toFixed(1)}k lượt thi · {time} phút</p>
            <button onClick={() => onStart(e.title, time * 60)} className={btnPrimary + " mt-4 w-full"}><Icon n="play" className="size-4" fill />Bắt đầu thi</button>
          </Card>
        ))}
      </div>
    </Page>
  );
}

/* ---------- State 2: exam room ---------- */
function Room({ title, dur, onFinish, onExit }: { title: string; dur: number; onFinish: (a: Ans, el: number) => void; onExit: () => void }) {
  const left = useCountdown(dur);
  const [cur, setCur] = useState(0);
  const [ans, setAns] = useState<Ans>({});
  const [flag, setFlag] = useState<Set<number>>(new Set());
  const [dark, setDark] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [saved, setSaved] = useState(true);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { document.title = title + " | LuyenThi24"; window.scrollTo(0, 0); }, [title]);
  useEffect(() => { if (left === 0) onFinish(ans, dur); }, [left]);

  const q = getQ(cur);
  const pick = (i: number) => { setAns({ ...ans, [cur]: i }); setSaved(false); setTimeout(() => setSaved(true), 700); };
  const toggleFlag = () => { const n = new Set(flag); n.has(cur) ? n.delete(cur) : n.add(cur); setFlag(n); };
  const done = Object.keys(ans).length;
  const urgent = left < 300;
  const D = dark;
  const card = D ? "border-slate-700 bg-slate-800/60" : "border-line bg-white";
  const submit = () => setConfirm(true);

  const Matrix = (
    <div>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-10 lg:grid-cols-5">
        {Array.from({ length: TOTAL }, (_, i) => {
          const f = flag.has(i), a = i in ans, c = i === cur;
          const cls = f ? "bg-coral text-white border-coral" : a ? "bg-indigo-brand text-white border-indigo-brand" : D ? "border-slate-600 text-slate-300" : "border-line bg-white text-slate-600";
          return <button key={i} onClick={() => { setCur(i); setSheet(false); }} aria-label={`Câu ${i + 1}`} aria-current={c} className={`grid aspect-square place-items-center rounded-xl border font-mono text-sm font-bold transition ${cls} ${c ? "ring-2 ring-mint ring-offset-2 " + (D ? "ring-offset-ink" : "ring-offset-white") : ""}`}>{i + 1}</button>;
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-500">
        <li className="flex items-center gap-1.5"><i className="size-3 rounded bg-indigo-brand" />Đã làm</li>
        <li className="flex items-center gap-1.5"><i className="size-3 rounded bg-coral" />Xem lại</li>
        <li className="flex items-center gap-1.5"><i className="size-3 rounded border border-slate-400" />Chưa làm</li>
      </ul>
    </div>
  );
  const Progress = (
    <div>
      <div className="mb-1.5 flex justify-between text-sm font-bold"><span>Tiến độ</span><span className="font-mono">{done}/{TOTAL}</span></div>
      <div className={`h-3 overflow-hidden rounded-full ${D ? "bg-slate-700" : "bg-slate-200"}`} role="progressbar" aria-valuenow={done} aria-valuemax={TOTAL}><div className="h-full rounded-full bg-mint transition-all" style={{ width: `${(done / TOTAL) * 100}%` }} /></div>
    </div>
  );

  return (
    <div className={`min-h-screen transition-colors ${D ? "bg-ink text-slate-100" : "bg-paper text-ink"}`}>
      <header className={`sticky top-0 z-40 border-b backdrop-blur-xl ${D ? "border-slate-700 bg-ink/80" : "border-line bg-white/80"}`}>
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-2 px-3 md:gap-4 md:px-8">
          <button onClick={() => window.confirm("Thoát phòng thi? Bài làm sẽ không được nộp.") && onExit()} aria-label="Thoát phòng thi" className={`grid size-10 shrink-0 place-items-center rounded-xl border ${D ? "border-slate-600" : "border-line"}`}><Icon n="left" /></button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-extrabold md:text-base">{title}</h1>
            <p className={`flex items-center gap-1.5 text-xs font-bold ${saved ? "text-mint" : "text-amber-500"}`}><span className={`size-1.5 rounded-full ${saved ? "bg-mint" : "animate-pulse bg-amber-500"}`} />{saved ? "Lưu nháp tự động" : "Đang lưu..."}</p>
          </div>
          <div role="timer" aria-label="Thời gian còn lại" className={`rounded-2xl px-3 py-2 font-mono text-xl font-bold md:px-5 md:text-3xl ${urgent ? "animate-pulse bg-coral text-white" : D ? "bg-slate-800 text-mint" : "bg-ink text-mint"}`}>{pad(Math.floor(left / 3600))}:{pad(Math.floor((left % 3600) / 60))}:{pad(left % 60)}</div>
          <button onClick={() => setDark(!D)} aria-label="Đổi giao diện sáng/tối" className={`grid size-10 shrink-0 place-items-center rounded-xl border ${D ? "border-slate-600" : "border-line"}`}><Icon n={D ? "sun" : "moon"} /></button>
          <button onClick={submit} className="hidden shrink-0 rounded-2xl bg-mint px-5 py-3 text-sm font-extrabold text-ink hover:brightness-95 sm:block">Nộp bài</button>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1320px] gap-5 px-3 py-5 pb-32 md:px-8 lg:grid-cols-[7fr_3fr] lg:pb-8">
        <section aria-label={`Câu hỏi ${cur + 1}`} className={`rounded-3xl border p-5 md:p-8 ${card}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-xl">Câu {cur + 1} <span className="text-slate-400">/ {TOTAL}</span></h2>
            {flag.has(cur) && <span className="rounded-full bg-coral/15 px-3 py-1 text-xs font-bold text-coral">Đã đánh dấu</span>}
          </div>
          <p className="mt-5 text-lg font-medium leading-relaxed">{q.t}</p>
          <div className={`my-5 rounded-2xl border border-dashed px-5 py-6 text-center font-mono text-xl md:text-2xl ${D ? "border-slate-600 bg-slate-900" : "border-indigo-200 bg-indigo-50/60 text-indigo-900"}`}>{q.f}</div>
          <div className={`mb-6 grid h-28 place-items-center rounded-2xl text-sm ${D ? "bg-slate-900 text-slate-500" : "bg-slate-100 text-slate-400"}`}>Vùng hình minh họa / đồ thị</div>
          <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
            {q.o.map((o, i) => {
              const on = ans[cur] === i;
              return (
                <button key={i} role="radio" aria-checked={on} onClick={() => pick(i)} className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left font-semibold transition active:scale-[.99] ${on ? "border-indigo-brand bg-indigo-brand/10" : D ? "border-slate-700 hover:border-slate-500" : "border-line hover:border-indigo-300"}`}>
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl font-mono font-bold ${on ? "bg-indigo-brand text-white" : D ? "bg-slate-700" : "bg-slate-100"}`}>{"ABCD"[i]}</span>
                  <span className="font-mono">{o}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-2 md:gap-3">
            <button disabled={cur === 0} onClick={() => setCur(cur - 1)} className={`flex items-center gap-1.5 rounded-2xl border px-4 py-3 text-sm font-bold disabled:opacity-40 ${D ? "border-slate-600" : "border-line"}`}><Icon n="left" className="size-4" />Câu trước</button>
            <button onClick={toggleFlag} className={`flex items-center gap-1.5 rounded-2xl border px-4 py-3 text-sm font-bold ${flag.has(cur) ? "border-coral bg-coral text-white" : "border-coral text-coral"}`}><Icon n="flag" className="size-4" />Đánh dấu xem lại</button>
            <button disabled={cur === TOTAL - 1} onClick={() => setCur(cur + 1)} className="ml-auto flex items-center gap-1.5 rounded-2xl bg-indigo-brand px-5 py-3 text-sm font-bold text-white disabled:opacity-40">Câu tiếp theo<Icon n="right" className="size-4" /></button>
          </div>
        </section>
        <aside className={`hidden h-fit space-y-6 rounded-3xl border p-6 lg:sticky lg:top-24 lg:block ${card}`} aria-label="Bảng câu hỏi">
          <h2 className="text-lg">Danh sách câu hỏi</h2>{Progress}{Matrix}
        </aside>
      </main>

      <div className={`fixed inset-x-0 bottom-0 z-40 border-t p-3 lg:hidden ${D ? "border-slate-700 bg-ink" : "border-line bg-white"}`}>
        <div className="flex items-center gap-3">
          <button onClick={() => setSheet(true)} className="flex-1 text-left" aria-label="Mở bảng câu hỏi">
            <span className="mx-auto mb-2 block h-1 w-10 rounded-full bg-slate-300" />
            <span className="flex items-center justify-between text-xs font-bold"><span>Vuốt lên: bảng câu hỏi</span><span className="font-mono">{done}/{TOTAL}</span></span>
            <span className="mt-1.5 block h-2 rounded-full bg-slate-200"><span className="block h-full rounded-full bg-mint" style={{ width: `${(done / TOTAL) * 100}%` }} /></span>
          </button>
          <button onClick={submit} className="rounded-2xl bg-mint px-5 py-3 text-sm font-extrabold text-ink">Nộp bài</button>
        </div>
      </div>
      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Bảng câu hỏi">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setSheet(false)} />
          <div className={`sheet-enter absolute inset-x-0 bottom-0 max-h-[80vh] space-y-5 overflow-auto rounded-t-3xl p-5 ${D ? "bg-slate-900" : "bg-white"}`}>
            <button onClick={() => setSheet(false)} aria-label="Đóng" className="mx-auto block h-1.5 w-12 rounded-full bg-slate-300" />
            <h2 className="text-lg">Danh sách câu hỏi</h2>{Progress}{Matrix}
          </div>
        </div>
      )}
      {confirm && (
        <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="cf">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={() => setConfirm(false)} />
          <div className={`relative w-full max-w-md rounded-3xl border p-6 text-ink ${"border-line bg-white"}`}>
            <h2 id="cf" className="text-2xl">Nộp bài thi?</h2>
            <p className="mt-1 text-sm text-slate-600">Còn {pad(Math.floor(left / 60))}:{pad(left % 60)} - bạn vẫn có thể nộp sớm.</p>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              {[["Đã làm", done, "text-indigo-brand"], ["Chưa làm", TOTAL - done, "text-coral"], ["Xem lại", flag.size, "text-amber-500"]].map(([l, v, c]) => <div key={l as string} className="rounded-2xl bg-slate-50 py-3"><div className={`font-mono text-3xl font-bold ${c}`}>{v}</div><div className="text-xs font-semibold text-slate-500">{l}</div></div>)}
            </div>
            {TOTAL - done > 0 && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">Bạn còn {TOTAL - done} câu chưa trả lời.</p>}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button onClick={() => setConfirm(false)} className="rounded-2xl border border-line py-3 font-bold hover:bg-slate-50">Tiếp tục làm</button>
              <button onClick={() => onFinish(ans, dur - left)} className="rounded-2xl bg-mint py-3 font-extrabold text-ink hover:brightness-95">Nộp bài</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- State 3: results ---------- */
function Results({ title, ans, dur, elapsed, onRetry }: { title: string; ans: Ans; dur: number; elapsed: number; onRetry: () => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const status = (i: number) => (!(i in ans) ? "skip" : ans[i] === getQ(i).c ? "ok" : "bad");
  const all = Array.from({ length: TOTAL }, (_, i) => status(i));
  const ok = all.filter((x) => x === "ok").length, bad = all.filter((x) => x === "bad").length, skip = TOTAL - ok - bad;
  const score = (ok / TOTAL) * 10;
  const pct = Math.min(99, Math.round(35 + score * 6));
  const R = 52, C = 2 * Math.PI * R;
  const segs = [[ok, "#10B981"], [bad, "#FF6B6B"], [skip, "#CBD5E1"]] as const;
  let off = 0;
  const color = { ok: "bg-mint text-white", bad: "bg-coral text-white", skip: "bg-slate-200 text-slate-600" };
  useEffect(() => { document.title = "Kết quả thi thử | LuyenThi24"; }, []);

  return (
    <Page title="Kết quả thi thử">
      <Crumbs items={[["Trang chủ", "#/"], ["Thi thử Online", "#/thi-thu"], ["Kết quả"]]} />
      <section className="overflow-hidden rounded-[28px] bg-ink p-6 text-white md:p-10" aria-label="Tổng kết điểm">
        <p className="text-sm font-bold text-mint">{score >= 8 ? "Xuất sắc! Bạn đang ở top đầu." : score >= 5 ? "Làm tốt lắm! Cố thêm chút nữa." : "Đừng nản, xem lời giải để bứt phá nhé."}</p>
        <h1 className="mt-1 text-2xl md:text-3xl">{title}</h1>
        <div className="mt-6 grid items-center gap-8 md:grid-cols-[auto_1fr]">
          <div className="flex items-center gap-6">
            <div className="relative size-40 shrink-0">
              <svg viewBox="0 0 128 128" className="-rotate-90" role="img" aria-label={`${ok} đúng, ${bad} sai, ${skip} chưa làm`}>
                <circle cx="64" cy="64" r={R} fill="none" stroke="#1e293b" strokeWidth="14" />
                {segs.map(([n, c]) => { const len = (n / TOTAL) * C; const el = n > 0 && <circle key={c} cx="64" cy="64" r={R} fill="none" stroke={c} strokeWidth="14" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} />; off += len; return el; })}
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center"><div><div className="font-mono text-4xl font-bold">{score.toFixed(1)}</div><div className="text-xs text-slate-400">/ 10 điểm</div></div></div>
            </div>
            <ul className="space-y-2 text-sm font-semibold">
              <li className="flex items-center gap-2"><i className="size-3 rounded-full bg-mint" />Đúng <b className="font-mono">{ok}</b></li>
              <li className="flex items-center gap-2"><i className="size-3 rounded-full bg-coral" />Sai <b className="font-mono">{bad}</b></li>
              <li className="flex items-center gap-2"><i className="size-3 rounded-full bg-slate-300" />Bỏ qua <b className="font-mono">{skip}</b></li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[["Thời gian làm", `${pad(Math.floor(elapsed / 60))}:${pad(elapsed % 60)}`, `/ ${Math.round(dur / 60)} phút`], ["Xếp hạng", `Top ${100 - pct}%`, `Vượt ${pct}% thí sinh`]].map(([l, v, s]) => <div key={l} className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4"><p className="text-xs font-bold text-slate-400">{l}</p><p className="mt-1 font-mono text-2xl font-bold">{v}</p><p className="text-xs text-slate-400">{s}</p></div>)}
            <button onClick={onRetry} className="col-span-2 rounded-2xl bg-mint py-3.5 font-extrabold text-ink hover:brightness-95">Làm đề khác</button>
          </div>
        </div>
      </section>

      <Card as="section" className="mt-6 p-5 md:p-8">
        <h2 className="text-2xl">Ma trận đáp án</h2>
        <p className="mt-1 text-sm text-slate-600">Chọn một câu để xem đáp án & lời giải chi tiết.</p>
        <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-10 md:grid-cols-[repeat(25,minmax(0,1fr))]">
          {all.map((s, i) => <button key={i} onClick={() => setOpen(i)} aria-label={`Câu ${i + 1}: ${s === "ok" ? "đúng" : s === "bad" ? "sai" : "chưa làm"}`} className={`grid aspect-square place-items-center rounded-xl font-mono text-sm font-bold transition hover:scale-105 md:text-xs ${color[s]}`}>{i + 1}</button>)}
        </div>
        <ul className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-slate-600">
          <li className="flex items-center gap-1.5"><i className="size-3 rounded bg-mint" />Câu đúng</li>
          <li className="flex items-center gap-1.5"><i className="size-3 rounded bg-coral" />Câu sai</li>
          <li className="flex items-center gap-1.5"><i className="size-3 rounded bg-slate-300" />Chưa làm</li>
        </ul>
      </Card>

      {open !== null && <Drawer i={open} ans={ans} setOpen={setOpen} />}
    </Page>
  );
}

function Drawer({ i, ans, setOpen }: { i: number; ans: Ans; setOpen: (n: number | null) => void }) {
  const q = getQ(i);
  const mine = ans[i];
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={`Lời giải câu ${i + 1}`}>
      <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(null)} />
      <div className="sheet-enter absolute inset-y-0 right-0 w-full max-w-xl overflow-y-auto border-l border-line bg-white p-5 md:p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl">Câu {i + 1}</h2>
          <button onClick={() => setOpen(null)} aria-label="Đóng" className="grid size-10 place-items-center rounded-xl border border-line"><Icon n="x" /></button>
        </div>
        <p className="mt-4 font-medium leading-relaxed">{q.t}</p>
        <div className="my-4 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/60 px-4 py-5 text-center font-mono text-xl text-indigo-900">{q.f}</div>
        <div className="space-y-2">
          {q.o.map((o, k) => {
            const right = k === q.c, wrong = k === mine && !right;
            return (
              <div key={k} className={`flex items-center gap-3 rounded-2xl border-2 p-3 font-semibold ${right ? "border-mint bg-emerald-50" : wrong ? "border-coral bg-red-50" : "border-line"}`}>
                <span className={`grid size-8 place-items-center rounded-lg font-mono font-bold ${right ? "bg-mint text-white" : wrong ? "bg-coral text-white" : "bg-slate-100"}`}>{"ABCD"[k]}</span>
                <span className="flex-1 font-mono">{o}</span>
                {right && <span className="text-xs font-bold text-emerald-700">Đáp án đúng</span>}
                {wrong && <span className="text-xs font-bold text-red-600">Bạn chọn</span>}
              </div>
            );
          })}
          {mine === undefined && <p className="text-sm font-semibold text-slate-500">Bạn chưa trả lời câu này.</p>}
        </div>
        <h3 className="mt-7 text-lg">Đáp án & Lời giải chi tiết</h3>
        <ol className="mt-3 space-y-3">
          {q.sol.map((s, k) => <li key={k} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-indigo-brand text-xs font-bold text-white">{k + 1}</span><span className="font-mono text-sm leading-relaxed">{s}</span></li>)}
        </ol>
        <div className="mt-4 rounded-2xl bg-emerald-50 p-4 font-bold text-emerald-800">Chọn đáp án {"ABCD"[q.c]}: {q.o[q.c]}</div>
        <h3 className="mt-7 text-lg">Tài liệu liên quan</h3>
        <ul className="mt-3 space-y-2">{q.pdf.map((p) => <li key={p}><a href="#/tai-lieu" className="flex items-center gap-3 rounded-xl border border-line p-3 text-sm font-semibold hover:border-indigo-brand"><span className="grid h-9 w-7 place-items-center rounded border border-line text-[8px] font-bold text-coral">PDF</span>{p}</a></li>)}</ul>
        <div className="mt-7 flex gap-3">
          <button disabled={i === 0} onClick={() => setOpen(i - 1)} className="flex-1 rounded-2xl border border-line py-3 font-bold disabled:opacity-40">Câu trước</button>
          <button disabled={i === TOTAL - 1} onClick={() => setOpen(i + 1)} className="flex-1 rounded-2xl bg-indigo-brand py-3 font-bold text-white disabled:opacity-40">Câu tiếp</button>
        </div>
      </div>
    </div>
  );
}
