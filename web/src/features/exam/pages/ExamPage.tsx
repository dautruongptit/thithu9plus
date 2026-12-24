import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Card, Chip, Crumbs, Icon, Page, btnPrimary } from "@/components/common";
import { pad } from "@/utils/format";
import { useAuth } from "@/lib/auth";
import { ApiError, api, type ExamResult, type Session, type Subject, type Topic } from "@/lib/api";

/**
 * Môn thi và cấu trúc đề theo kỳ thi tốt nghiệp THPT 2025 (Bộ GD&ĐT).
 * p1: trắc nghiệm nhiều lựa chọn, p2: đúng/sai nhiều ý, p3: trả lời ngắn.
 * Tham khảo — cấu hình thực tế có thể đổi theo từng năm.
 */
type OfficialSubject = { code: string; name: string; minutes: number; p1: number; p2: number; p3: number };
const OFFICIAL_SUBJECTS: OfficialSubject[] = [
  { code: "TOAN", name: "Toán", minutes: 90, p1: 12, p2: 4, p3: 6 },
  { code: "VATLI", name: "Vật lí", minutes: 50, p1: 18, p2: 4, p3: 6 },
  { code: "HOA", name: "Hóa học", minutes: 50, p1: 18, p2: 4, p3: 6 },
  { code: "SINH", name: "Sinh học", minutes: 50, p1: 18, p2: 4, p3: 6 },
  { code: "DIA", name: "Địa lí", minutes: 50, p1: 18, p2: 4, p3: 6 },
  { code: "SU", name: "Lịch sử", minutes: 50, p1: 24, p2: 4, p3: 0 },
  { code: "GDKTPL", name: "Giáo dục kinh tế và pháp luật", minutes: 50, p1: 24, p2: 4, p3: 0 },
  { code: "TIN", name: "Tin học", minutes: 50, p1: 24, p2: 6, p3: 0 },
  { code: "CNCN", name: "Công nghệ công nghiệp", minutes: 50, p1: 24, p2: 4, p3: 0 },
  { code: "CNNN", name: "Công nghệ nông nghiệp", minutes: 50, p1: 24, p2: 4, p3: 0 },
  { code: "ANH", name: "Tiếng Anh", minutes: 50, p1: 40, p2: 0, p3: 0 },
  { code: "PHAP", name: "Tiếng Pháp", minutes: 50, p1: 40, p2: 0, p3: 0 },
  { code: "TRUNG", name: "Tiếng Trung", minutes: 50, p1: 40, p2: 0, p3: 0 },
  { code: "NHAT", name: "Tiếng Nhật", minutes: 50, p1: 40, p2: 0, p3: 0 },
  { code: "HAN", name: "Tiếng Hàn", minutes: 50, p1: 40, p2: 0, p3: 0 },
  { code: "NGA", name: "Tiếng Nga", minutes: 50, p1: 40, p2: 0, p3: 0 },
  { code: "DUC", name: "Tiếng Đức", minutes: 50, p1: 40, p2: 0, p3: 0 },
];

type Stage =
  | { s: "select" }
  | { s: "room"; session: Session }
  | { s: "result"; result: ExamResult };

export default function ExamPage({ Shell }: { Shell: ComponentType<{ route: string; children: ReactNode }> }) {
  const { user, loading } = useAuth();
  const [st, setSt] = useState<Stage>({ s: "select" });

  if (st.s === "room") {
    return (
      <Room
        key={st.session.id}
        session={st.session}
        onFinish={(result) => setSt({ s: "result", result })}
        onExit={() => setSt({ s: "select" })}
      />
    );
  }

  return (
    <Shell route="/thi-thu">
      {loading ? (
        <Page title="Thi thử Online"><p className="text-slate-500">Đang tải…</p></Page>
      ) : !user ? (
        <LoginPrompt />
      ) : st.s === "select" ? (
        <Select onStart={(session) => setSt({ s: "room", session })} />
      ) : (
        <Results result={st.result} onRetry={() => setSt({ s: "select" })} />
      )}
    </Shell>
  );
}

function LoginPrompt() {
  return (
    <Page title="Thi thử Online">
      <Crumbs items={[["Trang chủ", "#/"], ["Thi thử Online"]]} />
      <Card className="mx-auto mt-10 max-w-md p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="cap" /></span>
        <h1 className="mt-4 text-2xl">Cần đăng nhập để thi thử</h1>
        <p className="mt-2 text-slate-600">Đăng nhập để tạo đề, làm bài và lưu kết quả của bạn.</p>
        <a href="#/dang-nhap" className={btnPrimary + " mt-6 w-full"}>Đăng nhập / Đăng ký</a>
      </Card>
    </Page>
  );
}

/* ---------- State 1: selection ---------- */
function Select({ onStart }: { onStart: (s: Session) => void }) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [code, setCode] = useState<string>("TOAN");
  const [topics, setTopics] = useState<Topic[]>([]);
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const apiSubject = subjects.find((s) => s.code === code) ?? null;
  const available = apiSubject !== null;
  const official = OFFICIAL_SUBJECTS.find((o) => o.code === code) ?? OFFICIAL_SUBJECTS[0];
  const minutes = official.minutes;

  useEffect(() => {
    api.questions.subjects().then(setSubjects).catch(() => setError("Không tải được danh sách môn."));
  }, []);

  useEffect(() => {
    setCounts({});
    setTopics([]);
    if (!apiSubject) return;
    api.questions.topics(apiSubject.id).then(setTopics).catch(() => setTopics([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiSubject?.id]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const step = (id: number, d: number) =>
    setCounts((c) => ({ ...c, [id]: Math.max(0, Math.min(20, (c[id] || 0) + d)) }));

  const start = async () => {
    if (!available) {
      setError("Môn này chưa có ngân hàng câu hỏi — hiện đã mở Toán, Vật lí, Hóa học.");
      return;
    }
    const chosen = Object.entries(counts)
      .filter(([, n]) => n > 0)
      .map(([topicId, count]) => ({ topicId: Number(topicId), count }));
    if (chosen.length === 0) {
      setError("Chọn ít nhất 1 chủ đề (số câu > 0).");
      return;
    }
    setError(null);
    setStarting(true);
    try {
      const session = await api.exams.generate({ topics: chosen, durationSeconds: minutes * 60 });
      onStart(session);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Không tạo được đề thi.");
    } finally {
      setStarting(false);
    }
  };

  const structure: [string, number][] = [
    ["Phần I · Nhiều lựa chọn", official.p1],
    ["Phần II · Đúng/Sai", official.p2],
    ["Phần III · Trả lời ngắn", official.p3],
  ];

  return (
    <Page title="Thi thử Online theo môn">
      <Crumbs items={[["Trang chủ", "#/"], ["Thi thử Online"]]} />
      <h1 className="text-3xl md:text-5xl">Chọn môn & vào phòng thi thử</h1>
      <p className="mt-2 text-slate-600">Môn thi và thời gian theo cấu trúc kỳ thi tốt nghiệp THPT 2025.</p>

      <Card className="mt-6 space-y-5 p-5 md:p-6">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Môn thi (THPT 2025)</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Môn thi">
            {OFFICIAL_SUBJECTS.map((o) => {
              const has = subjects.some((s) => s.code === o.code);
              const active = code === o.code;
              return (
                <button key={o.code} aria-pressed={active} onClick={() => setCode(o.code)}
                  className={`shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition ${active ? "border-indigo-brand bg-indigo-brand text-white" : has ? "border-line bg-white hover:border-indigo-300" : "border-dashed border-line bg-slate-50 text-slate-400 hover:border-slate-300"}`}>
                  {o.name}
                  {!has && <span className={`ml-1.5 text-[10px] font-extrabold ${active ? "text-white/80" : "text-slate-400"}`}>• Sắp có</span>}
                </button>
              );
            })}
            {subjects.length === 0 && <span className="text-sm text-slate-400">Đang tải môn…</span>}
          </div>
        </div>

        <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ink font-mono text-lg font-extrabold text-mint">{minutes}′</span>
            <div>
              <p className="text-sm font-bold">{official.name}</p>
              <p className="text-xs text-slate-500">Thời gian làm bài: {minutes} phút</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            {structure.filter(([, n]) => n > 0).map(([l, n]) => (
              <span key={l} className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-slate-600">{l}: <b className="text-ink">{n}</b> câu</span>
            ))}
          </div>
        </div>
        <p className="-mt-2 text-xs text-slate-400">Cấu trúc tham khảo theo Bộ GD&ĐT 2025; cấu hình thực tế có thể thay đổi theo từng năm.</p>

        {available ? (
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Chủ đề & số câu</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {topics.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3">
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{t.name}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => step(t.id, -1)} aria-label="Giảm" className="grid size-8 place-items-center rounded-lg border border-line font-bold disabled:opacity-40" disabled={!counts[t.id]}>−</button>
                    <span className="w-6 text-center font-mono font-bold">{counts[t.id] || 0}</span>
                    <button onClick={() => step(t.id, 1)} aria-label="Tăng" className="grid size-8 place-items-center rounded-lg border border-line font-bold">+</button>
                  </div>
                </div>
              ))}
              {topics.length === 0 && <span className="text-sm text-slate-400">Đang tải chủ đề…</span>}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line bg-slate-50 p-6 text-center">
            <p className="text-sm font-bold text-slate-600">Môn {official.name} sắp có ngân hàng câu hỏi</p>
            <p className="mt-1 text-xs text-slate-500">Hiện đã mở: Toán, Vật lí, Hóa học. Các môn khác đang được cập nhật.</p>
          </div>
        )}

        {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">{error}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <Chip tone="indigo">{total} câu</Chip>
          <Chip>{minutes} phút</Chip>
          <button onClick={start} disabled={starting || !available || total === 0} className={btnPrimary + " ml-auto"}>
            <Icon n="play" className="size-4" fill />{starting ? "Đang tạo đề…" : "Bắt đầu thi"}
          </button>
        </div>
      </Card>
    </Page>
  );
}

/* ---------- State 2: exam room ---------- */
function Room({ session, onFinish, onExit }: { session: Session; onFinish: (r: ExamResult) => void; onExit: () => void }) {
  const questions = session.questions;
  const TOTAL = questions.length;
  const startMs = new Date(session.startTime).getTime();

  const [now, setNow] = useState(Date.now());
  const [cur, setCur] = useState(0);
  const [ans, setAns] = useState<Record<number, number[]>>({});
  const [flag, setFlag] = useState<Set<number>>(new Set());
  const [dark, setDark] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const submitting = useRef(false);

  const left = Math.max(0, session.durationSeconds - Math.floor((now - startMs) / 1000));

  useEffect(() => { document.title = "Đang thi | Sĩ Tử 9+"; window.scrollTo(0, 0); }, []);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const doSubmit = async () => {
    if (submitting.current) return;
    submitting.current = true;
    try {
      const answers = questions.map((q) => ({
        questionId: q.questionId,
        selectedOptionIds: ans[q.questionId] ?? [],
      }));
      const result = await api.exams.submit(session.id, { answers });
      onFinish(result);
    } catch {
      submitting.current = false;
      setConfirm(false);
      alert("Nộp bài thất bại. Vui lòng thử lại.");
    }
  };

  useEffect(() => { if (left === 0) doSubmit(); /* auto-submit on timeout */ }, [left]);

  const q = questions[cur];
  const pick = (optionId: number) => {
    setAns((a) => {
      const set = new Set(a[q.questionId] ?? []);
      if (set.has(optionId)) set.delete(optionId); else set.add(optionId);
      return { ...a, [q.questionId]: [...set] };
    });
  };
  const toggleFlag = () => { const n = new Set(flag); n.has(cur) ? n.delete(cur) : n.add(cur); setFlag(n); };
  const done = questions.filter((qq) => (ans[qq.questionId]?.length ?? 0) > 0).length;
  const urgent = left < 300;
  const D = dark;
  const card = D ? "border-slate-700 bg-slate-800/60" : "border-line bg-white";

  const Matrix = (
    <div>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-10 lg:grid-cols-5">
        {questions.map((qq, i) => {
          const f = flag.has(i), a = (ans[qq.questionId]?.length ?? 0) > 0, c = i === cur;
          const cls = f ? "bg-coral text-white border-coral" : a ? "bg-indigo-brand text-white border-indigo-brand" : D ? "border-slate-600 text-slate-300" : "border-line bg-white text-slate-600";
          return <button key={qq.questionId} onClick={() => { setCur(i); setSheet(false); }} aria-label={`Câu ${i + 1}`} aria-current={c} className={`grid aspect-square place-items-center rounded-xl border font-mono text-sm font-bold transition ${cls} ${c ? "ring-2 ring-mint ring-offset-2 " + (D ? "ring-offset-ink" : "ring-offset-white") : ""}`}>{i + 1}</button>;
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
      <div className={`h-3 overflow-hidden rounded-full ${D ? "bg-slate-700" : "bg-slate-200"}`} role="progressbar" aria-valuenow={done} aria-valuemax={TOTAL}><div className="h-full rounded-full bg-mint transition-all" style={{ width: `${TOTAL ? (done / TOTAL) * 100 : 0}%` }} /></div>
    </div>
  );

  return (
    <div className={`min-h-screen transition-colors ${D ? "bg-ink text-slate-100" : "bg-paper text-ink"}`}>
      <header className={`sticky top-0 z-40 border-b backdrop-blur-xl ${D ? "border-slate-700 bg-ink/80" : "border-line bg-white/80"}`}>
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-2 px-3 md:gap-4 md:px-8">
          <button onClick={() => window.confirm("Thoát phòng thi? Bài làm sẽ không được nộp.") && onExit()} aria-label="Thoát phòng thi" className={`grid size-10 shrink-0 place-items-center rounded-xl border ${D ? "border-slate-600" : "border-line"}`}><Icon n="left" /></button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-extrabold md:text-base">Phiên thi #{session.id}</h1>
            <p className="flex items-center gap-1.5 text-xs font-bold text-mint">
              <span className="size-1.5 rounded-full bg-mint" />Lưu nháp tự động
              <span className="font-normal text-slate-400">· {TOTAL} câu · {Math.round(session.durationSeconds / 60)} phút</span>
            </p>
          </div>
          <div role="timer" aria-label="Thời gian còn lại" className={`rounded-2xl px-3 py-2 font-mono text-xl font-bold md:px-5 md:text-3xl ${urgent ? "animate-pulse bg-coral text-white" : D ? "bg-slate-800 text-mint" : "bg-ink text-mint"}`}>{pad(Math.floor(left / 3600))}:{pad(Math.floor((left % 3600) / 60))}:{pad(left % 60)}</div>
          <button onClick={() => setDark(!D)} aria-label="Đổi giao diện sáng/tối" className={`grid size-10 shrink-0 place-items-center rounded-xl border ${D ? "border-slate-600" : "border-line"}`}><Icon n={D ? "sun" : "moon"} /></button>
          <button onClick={() => setConfirm(true)} className="hidden shrink-0 rounded-2xl bg-mint px-5 py-3 text-sm font-extrabold text-ink hover:brightness-95 sm:block">Nộp bài</button>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1320px] gap-5 px-3 py-5 pb-32 md:px-8 lg:grid-cols-[7fr_3fr] lg:pb-8">
        <section aria-label={`Câu hỏi ${cur + 1}`} className={`rounded-3xl border p-5 md:p-8 ${card}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-xl">Câu {cur + 1} <span className="text-slate-400">/ {TOTAL}</span></h2>
            {flag.has(cur) && <span className="rounded-full bg-coral/15 px-3 py-1 text-xs font-bold text-coral">Đã đánh dấu</span>}
          </div>
          <p className="mt-5 whitespace-pre-line text-lg font-medium leading-relaxed">{q.content}</p>
          <p className="mt-2 text-xs font-semibold text-slate-400">Có thể chọn nhiều đáp án.</p>
          <div role="group" className="mt-5 grid gap-3 sm:grid-cols-2">
            {q.options.map((o, i) => {
              const on = (ans[q.questionId] ?? []).includes(o.id);
              return (
                <button key={o.id} aria-pressed={on} onClick={() => pick(o.id)} className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left font-semibold transition active:scale-[.99] ${on ? "border-indigo-brand bg-indigo-brand/10" : D ? "border-slate-700 hover:border-slate-500" : "border-line hover:border-indigo-300"}`}>
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl font-mono font-bold ${on ? "bg-indigo-brand text-white" : D ? "bg-slate-700" : "bg-slate-100"}`}>{"ABCDEF"[i]}</span>
                  <span>{o.content}</span>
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
        <aside className={`hidden h-fit space-y-6 rounded-3xl border p-6 lg:sticky lg:top-24 lg:block ${card}`} aria-label="Phiếu trả lời">
          <div className="flex items-center justify-between"><h2 className="text-lg">Phiếu trả lời</h2><span className="font-mono text-sm font-bold text-slate-400">{done}/{TOTAL}</span></div>{Progress}{Matrix}
        </aside>
      </main>

      <div className={`fixed inset-x-0 bottom-0 z-40 border-t p-3 lg:hidden ${D ? "border-slate-700 bg-ink" : "border-line bg-white"}`}>
        <div className="flex items-center gap-3">
          <button onClick={() => setSheet(true)} className="flex-1 text-left" aria-label="Mở bảng câu hỏi">
            <span className="mx-auto mb-2 block h-1 w-10 rounded-full bg-slate-300" />
            <span className="flex items-center justify-between text-xs font-bold"><span>Mở bảng câu hỏi</span><span className="font-mono">{done}/{TOTAL}</span></span>
            <span className="mt-1.5 block h-2 rounded-full bg-slate-200"><span className="block h-full rounded-full bg-mint" style={{ width: `${TOTAL ? (done / TOTAL) * 100 : 0}%` }} /></span>
          </button>
          <button onClick={() => setConfirm(true)} className="rounded-2xl bg-mint px-5 py-3 text-sm font-extrabold text-ink">Nộp bài</button>
        </div>
      </div>
      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Bảng câu hỏi">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setSheet(false)} />
          <div className={`sheet-enter absolute inset-x-0 bottom-0 max-h-[80vh] space-y-5 overflow-auto rounded-t-3xl p-5 ${D ? "bg-slate-900" : "bg-white"}`}>
            <button onClick={() => setSheet(false)} aria-label="Đóng" className="mx-auto block h-1.5 w-12 rounded-full bg-slate-300" />
            <h2 className="text-lg">Phiếu trả lời</h2>{Progress}{Matrix}
          </div>
        </div>
      )}
      {confirm && (
        <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="cf">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={() => !submitting.current && setConfirm(false)} />
          <div className="relative w-full max-w-md rounded-3xl border border-line bg-white p-6 text-ink">
            <h2 id="cf" className="text-2xl">Nộp bài thi?</h2>
            <p className="mt-1 text-sm text-slate-600">Còn {pad(Math.floor(left / 60))}:{pad(left % 60)} - bạn vẫn có thể nộp sớm.</p>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              {([["Đã làm", done, "text-indigo-brand"], ["Chưa làm", TOTAL - done, "text-coral"], ["Xem lại", flag.size, "text-amber-500"]] as const).map(([l, v, c]) => <div key={l} className="rounded-2xl bg-slate-50 py-3"><div className={`font-mono text-3xl font-bold ${c}`}>{v}</div><div className="text-xs font-semibold text-slate-500">{l}</div></div>)}
            </div>
            {TOTAL - done > 0 && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">Bạn còn {TOTAL - done} câu chưa trả lời.</p>}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button onClick={() => setConfirm(false)} disabled={submitting.current} className="rounded-2xl border border-line py-3 font-bold hover:bg-slate-50 disabled:opacity-40">Tiếp tục làm</button>
              <button onClick={doSubmit} disabled={submitting.current} className="rounded-2xl bg-mint py-3 font-extrabold text-ink hover:brightness-95 disabled:opacity-60">{submitting.current ? "Đang nộp…" : "Nộp bài"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- State 3: results ---------- */
function Results({ result, onRetry }: { result: ExamResult; onRetry: () => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const qs = result.questions;
  const total = result.totalQuestions || qs.length;
  const status = (i: number): "ok" | "bad" | "skip" => {
    const q = qs[i];
    if (!q.selectedOptionIds || q.selectedOptionIds.length === 0) return "skip";
    return q.correct ? "ok" : "bad";
  };
  const all = qs.map((_, i) => status(i));
  const ok = result.correctCount ?? all.filter((x) => x === "ok").length;
  const bad = all.filter((x) => x === "bad").length;
  const skip = total - ok - bad;
  const score = result.score ?? 0;
  const elapsed = result.submittedAt
    ? Math.max(0, Math.floor((new Date(result.submittedAt).getTime() - new Date(result.startTime).getTime()) / 1000))
    : 0;
  const R = 52, C = 2 * Math.PI * R;
  const segs = [[ok, "#10B981"], [bad, "#FF6B6B"], [skip, "#CBD5E1"]] as const;
  let off = 0;
  const color = { ok: "bg-mint text-white", bad: "bg-coral text-white", skip: "bg-slate-200 text-slate-600" } as const;
  useEffect(() => { document.title = "Kết quả thi thử | Sĩ Tử 9+"; }, []);

  return (
    <Page title="Kết quả thi thử">
      <Crumbs items={[["Trang chủ", "#/"], ["Thi thử Online", "#/thi-thu"], ["Kết quả"]]} />
      <section className="overflow-hidden rounded-[28px] bg-ink p-6 text-white md:p-10" aria-label="Tổng kết điểm">
        <p className="text-sm font-bold text-mint">{score >= 8 ? "Xuất sắc! Bạn đang ở top đầu." : score >= 5 ? "Làm tốt lắm! Cố thêm chút nữa." : "Đừng nản, xem lời giải để bứt phá nhé."}</p>
        <h1 className="mt-1 text-2xl md:text-3xl">Kết quả phiên thi #{result.id}</h1>
        <div className="mt-6 grid items-center gap-8 md:grid-cols-[auto_1fr]">
          <div className="flex items-center gap-6">
            <div className="relative size-40 shrink-0">
              <svg viewBox="0 0 128 128" className="-rotate-90" role="img" aria-label={`${ok} đúng, ${bad} sai, ${skip} chưa làm`}>
                <circle cx="64" cy="64" r={R} fill="none" stroke="#1e293b" strokeWidth="14" />
                {segs.map(([n, c]) => { const len = total ? (n / total) * C : 0; const el = n > 0 && <circle key={c} cx="64" cy="64" r={R} fill="none" stroke={c} strokeWidth="14" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} />; off += len; return el; })}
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
            {([["Thời gian làm", `${pad(Math.floor(elapsed / 60))}:${pad(elapsed % 60)}`, `/ ${Math.round(result.durationSeconds / 60)} phút`], ["Số câu đúng", `${ok}/${total}`, `${total ? Math.round((ok / total) * 100) : 0}%`]] as const).map(([l, v, s]) => <div key={l} className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4"><p className="text-xs font-bold text-slate-400">{l}</p><p className="mt-1 font-mono text-2xl font-bold">{v}</p><p className="text-xs text-slate-400">{s}</p></div>)}
            <button onClick={onRetry} className="col-span-2 rounded-2xl bg-mint py-3.5 font-extrabold text-ink hover:brightness-95">Làm đề khác</button>
          </div>
        </div>
      </section>

      <Card as="section" className="mt-6 p-5 md:p-8">
        <h2 className="text-2xl">Ma trận đáp án</h2>
        <p className="mt-1 text-sm text-slate-600">Chọn một câu để xem đáp án & lời giải chi tiết.</p>
        <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-10 md:grid-cols-[repeat(25,minmax(0,1fr))]">
          {all.map((s, i) => <button key={qs[i].questionId} onClick={() => setOpen(i)} aria-label={`Câu ${i + 1}: ${s === "ok" ? "đúng" : s === "bad" ? "sai" : "chưa làm"}`} className={`grid aspect-square place-items-center rounded-xl font-mono text-sm font-bold transition hover:scale-105 md:text-xs ${color[s]}`}>{i + 1}</button>)}
        </div>
      </Card>

      {open !== null && <Drawer qs={qs} i={open} setOpen={setOpen} />}
    </Page>
  );
}

function Drawer({ qs, i, setOpen }: { qs: ExamResult["questions"]; i: number; setOpen: (n: number | null) => void }) {
  const q = qs[i];
  const selected = new Set(q.selectedOptionIds ?? []);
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
          <h2 className="text-2xl">Câu {i + 1} {q.correct ? <Chip tone="mint">Đúng</Chip> : <Chip tone="coral">Chưa đúng</Chip>}</h2>
          <button onClick={() => setOpen(null)} aria-label="Đóng" className="grid size-10 place-items-center rounded-xl border border-line"><Icon n="x" /></button>
        </div>
        <p className="mt-4 whitespace-pre-line font-medium leading-relaxed">{q.content}</p>
        <div className="mt-4 space-y-2">
          {q.options.map((o, k) => {
            const right = o.correct, wrong = selected.has(o.id) && !o.correct;
            return (
              <div key={o.id} className={`flex items-center gap-3 rounded-2xl border-2 p-3 font-semibold ${right ? "border-mint bg-emerald-50" : wrong ? "border-coral bg-red-50" : "border-line"}`}>
                <span className={`grid size-8 place-items-center rounded-lg font-mono font-bold ${right ? "bg-mint text-white" : wrong ? "bg-coral text-white" : "bg-slate-100"}`}>{"ABCDEF"[k]}</span>
                <span className="flex-1">{o.content}</span>
                {right && <span className="text-xs font-bold text-emerald-700">Đáp án đúng</span>}
                {wrong && <span className="text-xs font-bold text-red-600">Bạn chọn</span>}
              </div>
            );
          })}
          {selected.size === 0 && <p className="text-sm font-semibold text-slate-500">Bạn chưa trả lời câu này.</p>}
        </div>
        {q.explanation && (
          <>
            <h3 className="mt-7 text-lg">Lời giải</h3>
            <p className="mt-2 whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed">{q.explanation}</p>
          </>
        )}
        <div className="mt-7 flex gap-3">
          <button disabled={i === 0} onClick={() => setOpen(i - 1)} className="flex-1 rounded-2xl border border-line py-3 font-bold disabled:opacity-40">Câu trước</button>
          <button disabled={i === qs.length - 1} onClick={() => setOpen(i + 1)} className="flex-1 rounded-2xl bg-indigo-brand py-3 font-bold text-white disabled:opacity-40">Câu tiếp</button>
        </div>
      </div>
    </div>
  );
}
