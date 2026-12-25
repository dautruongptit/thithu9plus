import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Card, Chip, Crumbs, Icon, Page, btnPrimary } from "@/components/common";
import { pad } from "@/utils/format";
import Room from "../Room";
import { clearDraft, loadDraft, secondsLeft, type Draft } from "../draft";
import { PART_FILL, PART_KIND, PART_NAME, partNo, partsOf, stripLabel } from "../parts";
import { useAuth } from "@/lib/auth";
import { ApiError, api, type ExamResult, type Session, type Subject } from "@/lib/api";

/**
 * Môn thi, thời gian và cấu trúc đề theo Quyết định 764/QĐ-BGDĐT (THPT 2025).
 * Chỉ để hiển thị: server tự áp thời gian, số câu và điểm khi tạo đề (ExamBlueprint).
 */
type ExamSubject = { code: string; name: string; minutes: number; p1: number; p2: number; p3: number };
const EXAM_SUBJECTS: ExamSubject[] = [
  { code: "TOAN", name: "Toán", minutes: 90, p1: 12, p2: 4, p3: 6 },
  { code: "VATLI", name: "Vật lí", minutes: 50, p1: 18, p2: 4, p3: 6 },
  { code: "HOA", name: "Hóa học", minutes: 50, p1: 18, p2: 4, p3: 6 },
  { code: "SINH", name: "Sinh học", minutes: 50, p1: 18, p2: 4, p3: 6 },
  { code: "ANH", name: "Ngoại ngữ (Anh)", minutes: 50, p1: 40, p2: 0, p3: 0 },
];

const fmtPoints = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

type Stage =
  | { s: "select" }
  | { s: "room"; session: Session; subject: string; draft: Draft | null }
  | { s: "result"; result: ExamResult };

export default function ExamPage({ Shell }: { Shell: ComponentType<{ route: string; children: ReactNode }> }) {
  const { user, loading } = useAuth();
  const [st, setSt] = useState<Stage>({ s: "select" });

  const [draft, setDraft] = useState<Draft | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const drop = (d: Draft, message: string | null) => {
    if (user) clearDraft(user.id);
    setDraft((x) => (x?.sessionId === d.sessionId ? null : x));
    setNotice(message);
  };
  const resume = async (d: Draft) => {
    setNotice(null);
    try {
      const session = await api.exams.session(d.sessionId);
      if (session.status === "IN_PROGRESS") {
        setSt({ s: "room", session, subject: d.subject, draft: d });
      } else if (session.status === "SUBMITTED") {
        const result = await api.exams.result(d.sessionId);
        drop(d, null);
        setSt({ s: "result", result });
      } else {
        drop(d, `Bài thi ${d.subject} trước đó đã hết giờ khi bạn không ở trong phòng thi nên không nộp được.`);
      }
    } catch (e) {
      if (e instanceof ApiError && (e.status === 403 || e.status === 404)) drop(d, null);
      else setNotice("Chưa mở lại được bài đang làm dở. Kiểm tra mạng rồi bấm Làm tiếp.");
    }
  };
  // After a reload go straight back to the room; after leaving on purpose just offer it.
  useEffect(() => {
    if (!user || st.s !== "select") return;
    const d = loadDraft(user.id);
    setDraft(d);
    if (d && !d.paused) void resume(d);
  }, [user?.id, st.s]);

  if (st.s === "room" && user) {
    return (
      <Room
        key={st.session.id}
        userId={user.id}
        session={st.session}
        subject={st.subject}
        draft={st.draft}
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
      ) : st.s === "result" ? (
        <Results result={st.result} onRetry={() => setSt({ s: "select" })} />
      ) : (
        <Select draft={draft} notice={notice} onResume={resume}
          onStart={(session, subject) => { setNotice(null); setSt({ s: "room", session, subject, draft: null }); }} />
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
type SelectProps = {
  draft: Draft | null;
  notice: string | null;
  onResume: (d: Draft) => void;
  onStart: (s: Session, subject: string) => void;
};
function Select({ draft, notice, onResume, onStart }: SelectProps) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [code, setCode] = useState<string>("TOAN");
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const apiSubject = subjects.find((s) => s.code === code) ?? null;
  const available = apiSubject !== null;
  const official = EXAM_SUBJECTS.find((o) => o.code === code) ?? EXAM_SUBJECTS[0];
  const minutes = official.minutes;
  const questionCount = official.p1 + official.p2 + official.p3;

  useEffect(() => {
    api.questions.subjects().then(setSubjects).catch(() => setError("Không tải được danh sách môn."));
  }, []);

  const start = async () => {
    if (!apiSubject) {
      setError("Môn này chưa có ngân hàng câu hỏi.");
      return;
    }
    if (draft && !window.confirm(`Bạn đang có bài thi ${draft.subject} làm dở. Bắt đầu đề mới sẽ bỏ bài đó, bạn chắc chứ?`)) return;
    setError(null);
    setStarting(true);
    try {
      const session = await api.exams.generate({ subjectId: apiSubject.id });
      onStart(session, official.name);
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
      <p className="mt-2 text-slate-600">Thi thử THPT Quốc gia — đề bốc ngẫu nhiên từ ngân hàng, thời gian theo quy định của Bộ GD&ĐT cho từng môn.</p>

      {notice && <p role="status" className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">{notice}</p>}
      {draft && (
        <Card className="mt-5 flex flex-col gap-3 !border-indigo-brand p-5 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="font-bold">Bài thi {draft.subject} đang làm dở</p>
            <p className="mt-0.5 text-sm text-slate-600">Còn khoảng {Math.ceil(secondsLeft(draft, Date.now()) / 60)} phút, đồng hồ vẫn đang chạy. Câu trả lời đã lưu trên máy này.</p>
          </div>
          <button type="button" onClick={() => onResume(draft)} className={btnPrimary}>Làm tiếp</button>
        </Card>
      )}

      <Card className="mt-6 space-y-5 p-5 md:p-6">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Chọn môn thi</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Môn thi">
            {EXAM_SUBJECTS.map((o) => {
              const has = subjects.some((s) => s.code === o.code);
              const active = code === o.code;
              return (
                <button key={o.code} aria-pressed={active} onClick={() => setCode(o.code)}
                  className={`shrink-0 rounded-full border px-5 py-2.5 text-sm font-bold transition ${active ? "border-indigo-brand bg-indigo-brand text-white" : has ? "border-line bg-white hover:border-indigo-300" : "border-dashed border-line bg-slate-50 text-slate-400 hover:border-slate-300"}`}>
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
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-ink font-mono text-xl font-extrabold text-mint">{minutes}′</span>
            <div>
              <p className="text-sm font-bold">{official.name}</p>
              <p className="text-xs text-slate-500">Thời gian làm bài: {minutes} phút (theo Bộ GD&ĐT)</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            {structure.filter(([, n]) => n > 0).map(([l, n]) => (
              <span key={l} className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-slate-600">{l}: <b className="text-ink">{n}</b> câu</span>
            ))}
          </div>
        </div>
        <p className="-mt-2 text-xs text-slate-400">Cấu trúc tham khảo theo Quyết định 764/QĐ-BGDĐT (THPT 2025); có thể thay đổi theo từng năm.</p>

        {available ? (
          <div className="rounded-2xl border border-line p-5 text-center">
            <p className="text-sm text-slate-500">Đề thi thử sẽ gồm</p>
            <p className="mt-1 text-2xl font-extrabold"><span className="text-indigo-brand">{questionCount}</span> câu · {minutes} phút</p>
            <p className="mt-1 text-xs text-slate-500">Bốc ngẫu nhiên từ ngân hàng câu hỏi môn {official.name}, chấm điểm và có lời giải chi tiết.</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line bg-slate-50 p-6 text-center">
            <p className="text-sm font-bold text-slate-600">Môn {official.name} sắp có ngân hàng câu hỏi</p>
            <p className="mt-1 text-xs text-slate-500">Ngân hàng câu hỏi đang được cập nhật.</p>
          </div>
        )}

        {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">{error}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <Chip tone="indigo">{available ? `${questionCount} câu` : "Sắp có"}</Chip>
          <Chip>{minutes} phút</Chip>
          <button onClick={start} disabled={starting || !available} className={btnPrimary + " ml-auto"}>
            <Icon n="play" className="size-4" fill />{starting ? "Đang tạo đề…" : "Bắt đầu thi"}
          </button>
        </div>
      </Card>
    </Page>
  );
}

/* ---------- State 3: results ---------- */
function Results({ result, onRetry }: { result: ExamResult; onRetry: () => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const qs = result.questions;
  const total = result.totalQuestions || qs.length;
  const answeredR = (q: ExamResult["questions"][number]) => {
    if (q.type === "SHORT_ANSWER") return !!(q.textAnswer && q.textAnswer.trim());
    if (q.type === "TRUE_FALSE") return (q.selectedOptionIds?.length ?? 0) + (q.falseOptionIds?.length ?? 0) > 0;
    return (q.selectedOptionIds?.length ?? 0) > 0;
  };
  const status = (i: number): "ok" | "bad" | "skip" => {
    const q = qs[i];
    if (!answeredR(q)) return "skip";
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
        <p className="text-sm font-bold text-mint">{score >= 8 ? "Xuất sắc!" : score >= 5 ? "Làm tốt lắm! Cố thêm chút nữa." : "Đừng nản, xem lời giải để bứt phá nhé."}</p>
        <h1 className="mt-1 text-2xl md:text-3xl">Kết quả phiên thi #{result.id}</h1>
        <div className="mt-6 grid items-center gap-8 md:grid-cols-[auto_1fr]">
          <div className="flex items-center gap-6">
            <div className="relative size-40 shrink-0">
              <svg viewBox="0 0 128 128" className="-rotate-90" role="img" aria-label={`${ok} đúng, ${bad} sai, ${skip} chưa làm`}>
                <circle cx="64" cy="64" r={R} fill="none" stroke="#1e293b" strokeWidth="14" />
                {segs.map(([n, c]) => { const len = total ? (n / total) * C : 0; const el = n > 0 && <circle key={c} cx="64" cy="64" r={R} fill="none" stroke={c} strokeWidth="14" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} />; off += len; return el; })}
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center"><div><div className="font-mono text-4xl font-bold">{score.toFixed(2)}</div><div className="text-xs text-slate-400">/ 10 điểm</div></div></div>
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
        {partsOf(qs).map((p) => {
          const mine = qs.map((q, i) => ({ q, i })).filter(({ q }) => q.type === p);
          const got = mine.reduce((sum, { q }) => sum + q.pointsRatio * q.points, 0);
          const max = mine.reduce((sum, { q }) => sum + q.points, 0);
          return (
            <div key={p} className="mt-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className={`rounded-full border px-3 py-1 text-sm ${PART_FILL[p]}`}>{PART_NAME[p]} · {PART_KIND[p]}</h3>
                <span className="text-sm font-semibold text-slate-600">Đúng {mine.filter(({ q }) => q.correct).length}/{mine.length} câu, đạt {fmtPoints(got)} / {fmtPoints(max)} điểm</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {mine.map(({ q, i }) => (
                  <button key={q.questionId} type="button" onClick={() => setOpen(i)} aria-label={`${PART_NAME[p]} câu ${partNo(qs, i)}: ${all[i] === "ok" ? "đúng" : all[i] === "bad" ? "sai" : "chưa làm"}`}
                    className={`grid size-11 place-items-center rounded-xl font-mono text-sm font-bold transition hover:scale-105 ${color[all[i]]}`}>{partNo(qs, i)}</button>
                ))}
              </div>
            </div>
          );
        })}
      </Card>

      {open !== null && <Drawer qs={qs} i={open} setOpen={setOpen} />}
    </Page>
  );
}

function Drawer({ qs, i, setOpen }: { qs: ExamResult["questions"]; i: number; setOpen: (n: number | null) => void }) {
  const q = qs[i];
  const selected = new Set(q.selectedOptionIds ?? []);
  const falseSet = new Set(q.falseOptionIds ?? []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={`Lời giải ${PART_NAME[q.type]} câu ${partNo(qs, i)}`}>
      <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(null)} />
      <div className="sheet-enter absolute inset-y-0 right-0 w-full max-w-xl overflow-y-auto border-l border-line bg-white p-5 md:p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl">Câu {partNo(qs, i)} {q.correct ? <Chip tone="mint">Đúng</Chip> : <Chip tone="coral">Chưa đúng</Chip>}</h2>
          <button onClick={() => setOpen(null)} aria-label="Đóng" className="grid size-10 place-items-center rounded-xl border border-line"><Icon n="x" /></button>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className={`rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${PART_FILL[q.type]}`}>{PART_NAME[q.type]} · {PART_KIND[q.type]}</span>
          <span className="text-xs font-bold text-slate-500">Đạt {fmtPoints(q.pointsRatio * q.points)} / {fmtPoints(q.points)} điểm</span>
        </div>
        <p className="mt-3 whitespace-pre-line font-medium leading-relaxed">{q.content}</p>
        <div className="mt-4 space-y-2">
          {q.type === "SHORT_ANSWER" ? (
            <>
              <div className={`rounded-2xl border-2 p-3 ${q.correct ? "border-mint bg-emerald-50" : "border-coral bg-red-50"}`}>
                <span className="text-xs font-bold text-slate-500">Bạn trả lời</span>
                <p className="mt-0.5 font-semibold">{q.textAnswer && q.textAnswer.trim() ? q.textAnswer : <span className="font-normal text-slate-400">(chưa trả lời)</span>}</p>
              </div>
              <div className="rounded-2xl border-2 border-mint bg-emerald-50 p-3">
                <span className="text-xs font-bold text-emerald-700">Đáp án đúng</span>
                <p className="mt-0.5 font-semibold">{(q.acceptedAnswers ?? []).join("  /  ") || "—"}</p>
              </div>
            </>
          ) : q.type === "TRUE_FALSE" ? (
            q.options.map((o, k) => {
              const markedT = selected.has(o.id), markedF = falseSet.has(o.id);
              const answered = markedT || markedF;
              const yCorrect = (markedT && o.correct) || (markedF && !o.correct);
              return (
                <div key={o.id} className={`rounded-2xl border-2 p-3 ${!answered ? "border-line" : yCorrect ? "border-mint bg-emerald-50" : "border-coral bg-red-50"}`}>
                  <div className="flex items-start gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-slate-100 font-mono text-sm font-bold">{"abcd"[k] ?? k + 1}</span>
                    <span className="flex-1 font-semibold">{stripLabel(o.content)}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${o.correct ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>Đáp án: {o.correct ? "Đúng" : "Sai"}</span>
                  </div>
                  <p className="mt-1 pl-10 text-xs font-semibold text-slate-500">Bạn chọn: {markedT ? "Đúng" : markedF ? "Sai" : "—"}</p>
                </div>
              );
            })
          ) : (
            <>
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
            </>
          )}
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
