import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/common";
import { pad } from "@/utils/format";
import { ApiError, api, type ExamResult, type RoomQuestion, type Session } from "@/lib/api";
import AnswerSheet, { SHORT_LENGTH } from "./AnswerSheet";
import { examTheme, saveExamTheme } from "./theme";
import PartTabs from "./PartTabs";
import { clearDraft, isAnswered, saveDraft, secondsLeft, type Answers, type Draft } from "./draft";
import { PART_FILL, PART_HINT, PART_KIND, PART_NAME, partNo, partsOf, stripLabel, type Part } from "./parts";
import ExamText, { Inline } from "./ExamText";

type Props = {
  userId: number;
  session: Session;
  subject: string;
  draft: Draft | null;
  onFinish: (r: ExamResult) => void;
  onExit: () => void;
};

export default function Room({ userId, session, subject, draft, onFinish, onExit }: Props) {
  const questions = session.questions;
  const TOTAL = questions.length;
  const parts = partsOf(questions);

  const [answers, setAnswers] = useState<Answers>({ chosen: draft?.chosen ?? {}, wrong: draft?.wrong ?? {}, text: draft?.text ?? {} });
  const [flags, setFlags] = useState<number[]>(draft?.flags ?? []);
  const [cur, setCur] = useState(Math.min(draft?.current ?? 0, TOTAL - 1));
  const [receivedAt] = useState(draft?.receivedAt ?? Date.now());
  const [now, setNow] = useState(Date.now());
  const [saved, setSaved] = useState(true);
  const [D, setD] = useState(() => examTheme() === "dark");
  const setDark = (dark: boolean) => { setD(dark); saveExamTheme(dark ? "dark" : "light"); };
  const [sheet, setSheet] = useState(false);
  const [paper, setPaper] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  const lastSeen = useRef<Record<string, number>>({});

  const left = secondsLeft({ durationSeconds: session.durationSeconds, receivedAt }, now);
  const current = (paused: boolean): Draft => ({
    ...answers, sessionId: session.id, subject, durationSeconds: session.durationSeconds, receivedAt, flags, current: cur, paused,
  });

  useEffect(() => { document.title = "Đang thi | Sĩ Tử 9+"; window.scrollTo(0, 0); }, []);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { setSaved(saveDraft(userId, current(false))); }, [answers, flags, cur]);

  const submit = async () => {
    if (busy.current) return;
    busy.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const result = await api.exams.submit(session.id, {
        answers: questions.map((q) => ({
          questionId: q.questionId,
          selectedOptionIds: answers.chosen[q.questionId] ?? [],
          falseOptionIds: answers.wrong[q.questionId] ?? [],
          textAnswer: (answers.text[q.questionId] ?? "").replace(/\s/g, ""),
        })),
      });
      clearDraft(userId);
      onFinish(result);
    } catch (e) {
      busy.current = false;
      setSubmitting(false);
      setConfirm(true);
      setError(e instanceof ApiError && e.status === 409
        ? "Bài thi này đã nộp hoặc đã hết hạn nộp trên máy chủ."
        : "Nộp bài chưa thành công, bài làm vẫn còn nguyên. Kiểm tra mạng rồi bấm nộp lại.");
    }
  };
  useEffect(() => { if (left === 0) void submit(); /* auto-submit on timeout */ }, [left]);

  const exit = () => {
    if (!window.confirm("Thoát phòng thi? Bài làm được lưu trên máy này nhưng đồng hồ vẫn chạy.")) return;
    saveDraft(userId, current(true));
    onExit();
  };

  const q = questions[cur];
  const go = (i: number) => { lastSeen.current[questions[i].type] = i; setCur(i); setSheet(false); };
  /** Back to the question last viewed in that part, or its first one. */
  const goPart = (p: Part) => go(lastSeen.current[p] ?? questions.findIndex((x) => x.type === p));
  useEffect(() => { lastSeen.current[q.type] = cur; }, []);

  const pick = (qq: RoomQuestion, optionId: number) => setAnswers((a) => ({ ...a, chosen: { ...a.chosen, [qq.questionId]: [optionId] } }));
  const setText = (qq: RoomQuestion, value: string) => setAnswers((a) => ({ ...a, text: { ...a.text, [qq.questionId]: value } }));
  /** Mark one ý Đúng or Sai; pressing the same mark again clears it. */
  const mark = (qq: RoomQuestion, optionId: number, value: "T" | "F") => setAnswers((a) => {
    const id = qq.questionId;
    const t = a.chosen[id] ?? [], f = a.wrong[id] ?? [];
    const again = (value === "T" ? t : f).includes(optionId);
    const without = (xs: number[]) => xs.filter((x) => x !== optionId);
    return {
      ...a,
      chosen: { ...a.chosen, [id]: value === "T" && !again ? [...without(t), optionId] : without(t) },
      wrong: { ...a.wrong, [id]: value === "F" && !again ? [...without(f), optionId] : without(f) },
    };
  });
  const flagged = flags.includes(cur);
  const toggleFlag = () => setFlags(flagged ? flags.filter((x) => x !== cur) : [...flags, cur]);

  const done = questions.filter((x) => isAnswered(x, answers)).length;
  const count = (p: Part) => {
    const mine = questions.map((x, i) => ({ x, i })).filter(({ x }) => x.type === p);
    return { done: mine.filter(({ x }) => isAnswered(x, answers)).length, total: mine.length, flagged: mine.filter(({ i }) => flags.includes(i)).length };
  };
  const step = (to: number, verb: string, plain: string) =>
    questions[to] && questions[to].type !== q.type ? `${verb} ${PART_NAME[questions[to].type]}` : plain;

  const card = D ? "border-slate-700 bg-slate-800/60" : "border-line bg-white";
  const edge = D ? "border-slate-600" : "border-line";
  const clock = `${left >= 3600 ? pad(Math.floor(left / 3600)) + ":" : ""}${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;

  // Answer sheet panel: every part at once, whichever part is open.
  const Matrix = (
    <div>
      <div className="mb-1.5 flex justify-between text-sm font-bold"><span>Tiến độ</span><span className="font-mono">{done}/{TOTAL}</span></div>
      <div className={`mb-5 h-3 overflow-hidden rounded-full ${D ? "bg-slate-700" : "bg-slate-200"}`} role="progressbar" aria-label="Tiến độ" aria-valuenow={done} aria-valuemax={TOTAL}>
        <div className="h-full rounded-full bg-mint transition-all" style={{ width: `${TOTAL ? (done / TOTAL) * 100 : 0}%` }} />
      </div>
      {parts.map((p) => (
        <div key={p} className="mb-3">
          <p className="mb-1.5 text-xs font-bold text-slate-400">{PART_NAME[p]}</p>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10 lg:grid-cols-5">
            {questions.map((x, i) => {
              if (x.type !== p) return null;
              const cls = flags.includes(i) ? "border-coral bg-coral text-white" : isAnswered(x, answers) ? "border-indigo-brand bg-indigo-brand text-white" : D ? "border-slate-600 text-slate-300" : "border-line bg-white text-slate-600";
              return (
                <button key={x.questionId} type="button" onClick={() => go(i)} aria-label={`${PART_NAME[p]} câu ${partNo(questions, i)}`} aria-current={i === cur}
                  className={`grid aspect-square place-items-center rounded-xl border font-mono text-sm font-bold transition ${cls} ${i === cur ? "ring-2 ring-mint ring-offset-2 " + (D ? "ring-offset-ink" : "ring-offset-white") : ""}`}>
                  {partNo(questions, i)}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <button type="button" onClick={() => { setPaper(true); setSheet(false); }}
        className={`min-h-11 w-full rounded-2xl border-2 border-indigo-brand px-4 py-2.5 text-sm font-bold ${D ? "text-indigo-400" : "text-indigo-brand"}`}>
        Phiếu tô đáp án
      </button>
      <ul className={`mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold ${D ? "text-slate-400" : "text-slate-500"}`}>
        <li className="flex items-center gap-1.5"><i className="size-3 rounded bg-indigo-brand" />Đã làm</li>
        <li className="flex items-center gap-1.5"><i className="size-3 rounded bg-coral" />Xem lại</li>
        <li className="flex items-center gap-1.5"><i className="size-3 rounded border border-slate-400" />Chưa làm</li>
      </ul>
    </div>
  );

  return (
    <div className={`min-h-screen transition-colors ${D ? "bg-ink text-slate-100" : "bg-paper text-ink"}`}>
      <header className={`sticky top-0 z-40 border-b backdrop-blur-xl ${D ? "border-slate-700 bg-ink/90" : "border-line bg-white/90"}`}>
        <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-2 px-3 md:h-16 md:gap-4 md:px-8">
          <button type="button" onClick={exit} aria-label="Thoát phòng thi" className={`grid size-11 shrink-0 place-items-center rounded-full border ${edge}`}><Icon n="x" className="size-4" /></button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-extrabold md:text-base">Thi thử {subject}</h1>
            <p className={`truncate text-[11px] font-bold md:text-xs ${saved ? "text-mint" : "text-coral"}`}>
              {saved ? "Đã lưu nháp" : "Không lưu được nháp"}
              <span className={`hidden font-normal sm:inline ${D ? "text-slate-400" : "text-slate-500"}`}> · {TOTAL} câu · {Math.round(session.durationSeconds / 60)} phút</span>
            </p>
          </div>
          <div role="timer" aria-label="Thời gian còn lại" className={`rounded-full px-3 py-1.5 font-mono text-sm font-bold md:px-5 md:py-2 md:text-xl ${left < 300 ? "animate-pulse bg-coral text-white" : D ? "bg-slate-800 text-mint" : "bg-ink text-mint"}`}>{clock}</div>
          <button type="button" onClick={() => setDark(!D)} aria-label="Đổi giao diện sáng/tối" className={`hidden size-11 shrink-0 place-items-center rounded-full border md:grid ${edge}`}><Icon n={D ? "sun" : "moon"} /></button>
          <button type="button" onClick={() => setConfirm(true)} className="min-h-11 shrink-0 rounded-full bg-mint px-4 py-2 text-sm font-extrabold text-ink hover:brightness-95 md:px-5 md:py-2.5">Nộp bài</button>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-3 py-4 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:py-5 lg:pb-8">
        <div className="grid gap-5 lg:grid-cols-[7fr_3fr]">
          <section aria-label={`${PART_NAME[q.type]} câu ${partNo(questions, cur)}`} className={`min-w-0 rounded-3xl border p-4 [overflow-wrap:anywhere] md:p-8 ${card}`}>
            <div className="flex items-center justify-between gap-3">
              <h2 className={`rounded-full border px-3.5 py-1.5 font-mono text-sm font-bold ${PART_FILL[q.type]}`}>Câu {partNo(questions, cur)} / {count(q.type).total}</h2>
              <button type="button" onClick={toggleFlag} aria-pressed={flagged} className={`flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${flagged ? "border-coral bg-coral text-white" : "border-coral text-coral"}`}>
                <Icon n="flag" className="size-3.5" />{flagged ? "Đã đánh dấu" : "Xem lại"}
              </button>
            </div>
            <p className={`mt-3 text-xs font-semibold ${D ? "text-slate-400" : "text-slate-500"}`}><b className={D ? "text-slate-100" : "text-ink"}>{PART_NAME[q.type]} · {PART_KIND[q.type]}.</b> {PART_HINT[q.type]}</p>
            <ExamText text={q.content} className="mt-3 text-base font-medium leading-relaxed md:text-lg" />

            {q.type === "SHORT_ANSWER" ? (
              <div className="mt-5">
                <label htmlFor="sa" className="mb-1.5 block text-sm font-bold">Đáp án của bạn</label>
                <input id="sa" value={answers.text[q.questionId] ?? ""} maxLength={SHORT_LENGTH} inputMode="text"
                  onChange={(e) => setText(q, e.target.value.replace(/\./g, ",").replace(/[^0-9,-]/g, ""))}
                  placeholder="Nhập đáp án…" autoComplete="off"
                  className={`h-12 w-full max-w-sm rounded-2xl border-2 px-4 text-base font-semibold outline-none transition ${D ? "border-slate-700 bg-slate-800 focus:border-mint" : "border-line bg-white focus:border-indigo-brand"}`} />
              </div>
            ) : q.type === "TRUE_FALSE" ? (
              <div role="group" className="mt-5 space-y-3">
                {q.options.map((o, i) => {
                  const isT = !!answers.chosen[q.questionId]?.includes(o.id), isF = !!answers.wrong[q.questionId]?.includes(o.id);
                  const idle = D ? "border-slate-600 hover:border-slate-400" : "border-line hover:border-slate-400";
                  return (
                    <div key={o.id} className={`flex flex-col gap-3 rounded-2xl border-2 p-3 sm:flex-row sm:items-center md:p-4 ${D ? "border-slate-700" : "border-line"}`}>
                      <div className="flex flex-1 items-start gap-3">
                        <span className={`grid size-8 shrink-0 place-items-center rounded-lg font-mono font-bold ${D ? "bg-slate-700" : "bg-slate-100"}`}>{"abcd"[i] ?? i + 1}</span>
                        <span className="min-w-0 flex-1 pt-1 font-semibold"><Inline text={stripLabel(o.content)} /></span>
                      </div>
                      <div className="flex gap-2 pl-11 sm:pl-0">
                        <button type="button" onClick={() => mark(q, o.id, "T")} aria-pressed={isT} className={`min-h-11 min-w-20 rounded-xl border-2 px-5 py-1.5 text-sm font-bold transition ${isT ? "border-mint bg-mint text-ink" : idle}`}>Đúng</button>
                        <button type="button" onClick={() => mark(q, o.id, "F")} aria-pressed={isF} className={`min-h-11 min-w-20 rounded-xl border-2 px-5 py-1.5 text-sm font-bold transition ${isF ? "border-coral bg-coral text-white" : idle}`}>Sai</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div role="group" className="mt-5 grid gap-2.5 sm:grid-cols-2 md:gap-3">
                {q.options.map((o, i) => {
                  const on = !!answers.chosen[q.questionId]?.includes(o.id);
                  return (
                    <button key={o.id} type="button" aria-pressed={on} onClick={() => pick(q, o.id)} className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left font-semibold transition active:scale-[.99] md:p-4 ${on ? "border-indigo-brand bg-indigo-brand/20" : D ? "border-slate-700 hover:border-slate-500" : "border-line hover:border-indigo-300"}`}>
                      <span className={`grid size-8 shrink-0 place-items-center rounded-full font-mono text-sm font-bold md:size-9 ${on ? "bg-indigo-brand text-white" : D ? "bg-slate-700" : "bg-slate-100"}`}>{"ABCDEF"[i]}</span>
                      <span className="min-w-0"><Inline text={o.content} /></span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className={`mt-7 hidden items-center justify-between border-t pt-5 lg:flex ${D ? "border-slate-700" : "border-line"}`}>
              <button type="button" disabled={cur === 0} onClick={() => go(cur - 1)} className={`flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-sm font-bold disabled:opacity-40 ${edge}`}><Icon n="left" className="size-4" />{step(cur - 1, "Về", "Câu trước")}</button>
              <button type="button" disabled={cur === TOTAL - 1} onClick={() => go(cur + 1)} className="flex items-center gap-1.5 rounded-full bg-indigo-brand px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">{step(cur + 1, "Sang", "Câu tiếp theo")}<Icon n="right" className="size-4" /></button>
            </div>
          </section>

          <aside className={`hidden h-fit space-y-5 rounded-3xl border p-6 lg:sticky lg:top-24 lg:block ${card}`} aria-label="Phiếu trả lời">
            <div className="flex items-center justify-between"><h2 className="text-lg">Phiếu trả lời</h2><span className={`font-mono text-sm font-bold ${D ? "text-slate-300" : "text-slate-500"}`}>{done}/{TOTAL}</span></div>
            {Matrix}
          </aside>
        </div>
      </main>

      {/* Phone and tablet: answer sheet handle + previous / next, as in design 2b-M */}
      <div className={`fixed inset-x-0 bottom-0 z-40 rounded-t-3xl border-t px-[max(1rem,env(safe-area-inset-left))] pb-[max(0.5rem,env(safe-area-inset-bottom))] short:pt-2 lg:hidden ${D ? "border-slate-700 bg-slate-900" : "border-line bg-white"}`}>
        <button type="button" onClick={() => setSheet(true)} aria-label="Mở phiếu trả lời" className="mx-auto flex h-11 w-24 items-center short:hidden"><span className="mx-auto block h-1 w-10 rounded-full bg-slate-400" /></button>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSheet(true)} className="min-h-11 min-w-0 flex-1 truncate py-2 text-left text-sm font-bold">Phiếu trả lời ({done}/{TOTAL})</button>
          <button type="button" disabled={cur === 0} onClick={() => go(cur - 1)} className={`min-h-11 rounded-full border px-4 py-2 text-sm font-bold disabled:opacity-40 ${edge}`}>{step(cur - 1, "Về", "Trước")}</button>
          <button type="button" disabled={cur === TOTAL - 1} onClick={() => go(cur + 1)} className="min-h-11 rounded-full bg-indigo-brand px-4 py-2 text-sm font-bold text-white disabled:opacity-40">{step(cur + 1, "Sang", "Tiếp")}</button>
        </div>
      </div>
      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Phiếu trả lời">
          <div className="absolute inset-0 bg-ink/60" onClick={() => setSheet(false)} />
          <div className={`sheet-enter absolute inset-x-0 bottom-0 max-h-[85dvh] space-y-4 overflow-auto rounded-t-3xl px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] short:max-h-dvh ${D ? "bg-slate-900" : "bg-white"}`}>
            <div className={`sticky top-0 z-10 flex items-center justify-between py-3 ${D ? "bg-slate-900" : "bg-white"}`}>
              <h2 className="text-lg">Phiếu trả lời ({done}/{TOTAL})</h2>
              <span className="flex gap-2">
                <button type="button" onClick={() => setDark(!D)} aria-label="Đổi giao diện sáng/tối" className={`grid size-11 place-items-center rounded-full border ${edge}`}><Icon n={D ? "sun" : "moon"} /></button>
                <button type="button" onClick={() => setSheet(false)} aria-label="Đóng" className={`grid size-11 place-items-center rounded-full border ${edge}`}><Icon n="x" className="size-4" /></button>
              </span>
            </div>
            {Matrix}
          </div>
        </div>
      )}

      {paper && (
        <div className="fixed inset-0 z-50 overflow-auto bg-ink/70 p-3 md:p-8" role="dialog" aria-modal="true" aria-label="Phiếu trả lời trắc nghiệm">
          <div className="mx-auto max-w-[1100px] rounded-2xl bg-white px-4 pb-4 text-ink md:px-6 md:pb-6">
            <div className="sticky -top-3 z-10 mb-2 flex items-center justify-between gap-3 bg-white py-3 md:-top-8">
              <h2 className="text-lg">Phiếu tô đáp án</h2>
              <button type="button" onClick={() => setPaper(false)} className="min-h-11 shrink-0 rounded-xl bg-indigo-brand px-4 py-2 text-sm font-bold text-white">Đóng phiếu</button>
            </div>
            <PartTabs parts={parts} active={q.type} count={count} onSelect={goPart} />
            <AnswerSheet part={q.type} questions={questions} answers={answers} onPick={pick} onMark={mark} onText={setText}
              onJump={(i) => { go(i); setPaper(false); }} />
          </div>
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="cf">
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={() => !submitting && setConfirm(false)} />
          <div className="relative max-h-[calc(100dvh-2rem)] w-full max-w-[40rem] overflow-y-auto rounded-2xl border border-line bg-white text-ink shadow-2xl">
            <div className="p-5 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <h2 id="cf" className="text-xl sm:text-2xl">Xác nhận nộp bài thi</h2>
                <button type="button" onClick={() => setConfirm(false)} disabled={submitting} aria-label="Đóng" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-slate-100 disabled:opacity-40"><Icon n="x" /></button>
              </div>
              {TOTAL - done > 0 ? (
                <p className="mt-4 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
                  <Icon n="alert" className="mt-0.5 size-6 shrink-0" />
                  <span>Bạn còn <b>{pad(TOTAL - done)} câu</b> chưa trả lời. Bạn có chắc chắn muốn nộp bài?</span>
                </p>
              ) : (
                <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">Bạn đã trả lời hết các câu. {left > 0 ? `Còn ${clock}, bạn vẫn có thể xem lại trước khi nộp.` : "Đã hết giờ làm bài."}</p>
              )}
              <dl className="mt-5 grid grid-cols-2 gap-3 sm:gap-4">
                {([
                  ["Tổng số câu", TOTAL, "file", "border-indigo-200 bg-indigo-50/60", "text-ink", "bg-indigo-100 text-indigo-brand"],
                  ["Đã trả lời", done, "check", "border-cyan-200 bg-cyan-50", "text-cyan-900", "bg-cyan-200/70 text-cyan-900"],
                  ["Chưa trả lời", TOTAL - done, "help", "border-red-200 bg-red-50", "text-red-700", "bg-red-100 text-red-700"],
                  ["Đánh dấu xem lại", flags.length, "flag", "border-violet-200 bg-violet-50", "text-violet-700", "bg-violet-100 text-violet-700"],
                ] as const).map(([label, value, icon, box, text, badge]) => (
                  <div key={label} className={`flex items-center justify-between gap-2 rounded-xl border p-3 sm:p-5 ${box}`}>
                    <div className={text}><dt className="text-xs font-semibold sm:text-sm">{label}</dt><dd className="mt-1 text-2xl font-extrabold sm:text-3xl">{pad(value)}</dd></div>
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl sm:size-12 ${badge}`}><Icon n={icon} /></span>
                  </div>
                ))}
              </dl>
              {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">{error}</p>}
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-line bg-indigo-50/60 p-5 sm:flex-row sm:justify-end sm:px-8">
              <button type="button" onClick={() => setConfirm(false)} disabled={submitting} className="min-h-12 rounded-xl border border-line bg-white px-6 font-semibold hover:bg-slate-50 disabled:opacity-40">Tiếp tục làm bài</button>
              <button type="button" onClick={() => void submit()} disabled={submitting} className="min-h-12 rounded-xl bg-indigo-brand px-6 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{submitting ? "Đang nộp…" : "Xác nhận nộp bài"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
