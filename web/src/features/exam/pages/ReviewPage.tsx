import { useEffect, useRef, useState } from "react";
import { Card, Chip, Crumbs, Icon, Page, btnGhost, btnPrimary } from "@/components/common";
import { ApiError, api, type AnswerInput, type ResultQuestion, type ReviewQuestion, type SubjectProgress } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/routes/routeConfig";
import { SHORT_LENGTH } from "../AnswerSheet";
import LoginPrompt from "../LoginPrompt";
import Solution from "../Solution";
import { PART_FILL, PART_HINT, PART_KIND, stripLabel } from "../parts";

const errorText = (e: unknown) =>
  e instanceof ApiError && e.status === 401 ? "Phiên đăng nhập đã hết. Hãy đăng nhập lại." : "Kiểm tra mạng rồi thử lại.";

/** #/on-cau-sai: questions missed in past exams, one at a time, with the solution right after each answer. */
export default function ReviewPage({ route }: { route: string }) {
  const { user, loading } = useAuth();
  const code = new URLSearchParams(route.split("?")[1] ?? "").get("mon");
  const [subjects, setSubjects] = useState<SubjectProgress[] | null>(null); // null = loading
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Leaving a round changes the counts, so this also runs when the subject in the address changes.
  useEffect(() => {
    if (!user) return;
    let active = true;
    setSubjects(null);
    setError(null);
    api.exams.progress()
      .then((p) => { if (active) setSubjects(p.subjects); })
      .catch((e) => { if (active) setError(errorText(e)); });
    return () => { active = false; };
  }, [user?.id, code, attempt]);

  if (!loading && !user) return <LoginPrompt />;
  const chosen = code ? subjects?.find((s) => s.subject.code === code) : undefined;
  return (
    <Page title="Ôn lại câu sai">
      <Crumbs items={chosen
        ? [["Trang chủ", "#/"], ["Ôn lại câu sai", "#" + ROUTES.review], [chosen.subject.name]]
        : [["Trang chủ", "#/"], ["Ôn lại câu sai"]]} />
      {error ? <Problem text={error} onRetry={() => setAttempt((n) => n + 1)} />
        : subjects === null ? <p className="py-16 text-center text-slate-500">Đang tải…</p>
        : chosen ? <Round key={chosen.subject.id} subject={chosen.subject} />
        : <Choose subjects={subjects} />}
    </Page>
  );
}

function Problem({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <Card className="mx-auto mt-10 max-w-md p-8 text-center">
      <h1 className="text-2xl" role="alert">Chưa tải được câu cần ôn</h1>
      <p className="mt-2 text-slate-600">{text}</p>
      <button type="button" onClick={onRetry} className={btnPrimary + " mt-6 w-full"}>Thử lại</button>
    </Card>
  );
}

function Choose({ subjects }: { subjects: SubjectProgress[] }) {
  const some = subjects.some((s) => s.toReview > 0);
  return (
    <>
      <h1 className="text-3xl md:text-5xl">Ôn lại câu sai</h1>
      <p className="mt-2 max-w-2xl text-slate-600">Những câu bạn làm sai hoặc bỏ trống khi thi thử. Trả lời đúng thì câu đó ra khỏi danh sách, thi lại mà sai thì quay lại.</p>
      {!some ? (
        <Card className="mt-6 flex flex-col items-center gap-3 p-10 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n={subjects.length ? "check" : "file"} /></span>
          <h2 className="text-xl">{subjects.length ? "Bạn đã ôn hết câu sai" : "Chưa có câu nào để ôn"}</h2>
          <p className="max-w-sm text-sm text-slate-500">{subjects.length ? "Làm thêm một đề để tìm chỗ còn yếu." : "Làm và nộp một bài thi thử, câu sai sẽ được gom về đây."}</p>
          <a href={"#" + ROUTES.exam} className={btnPrimary + " mt-1"}>Vào thi thử</a>
        </Card>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => (
            <li key={s.subject.id}>
              <Card className="flex h-full flex-col p-5">
                <h2 className="text-lg">{s.subject.name}</h2>
                {s.toReview > 0 ? (
                  <>
                    <p className="mt-1 flex-1 text-sm text-slate-600"><b className="font-mono text-2xl text-ink">{s.toReview}</b> câu cần ôn</p>
                    <a href={`#${ROUTES.review}?mon=${s.subject.code}`} aria-label={`Ôn môn ${s.subject.name}`} className={btnPrimary + " mt-4"}>Ôn ngay</a>
                  </>
                ) : <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><Icon n="check" className="size-4" />Đã ôn hết</p>}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const NO_ANSWER: Required<AnswerInput> = { selectedOptionIds: [], falseOptionIds: [], textAnswer: "" };

function Round({ subject }: { subject: { id: number; name: string } }) {
  const [round, setRound] = useState<{ total: number; questions: ReviewQuestion[] } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const [answer, setAnswer] = useState(NO_ANSWER);
  const [marked, setMarked] = useState<ResultQuestion | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let active = true;
    setRound(null);
    setFailed(null);
    setI(0);
    setRight(0);
    api.exams.review(subject.id)
      .then((r) => { if (active) setRound(r); })
      .catch((e) => { if (active) setFailed(errorText(e)); });
    return () => { active = false; };
  }, [subject.id, attempt]);

  if (failed) return <Problem text={failed} onRetry={() => setAttempt((n) => n + 1)} />;
  if (!round) return <p className="py-16 text-center text-slate-500">Đang tải…</p>;

  const count = round.questions.length;
  if (i >= count) {
    const left = round.total - right;
    return (
      <Card className="mx-auto mt-8 max-w-md p-8 text-center">
        <h1 ref={heading} tabIndex={-1} className="text-2xl outline-none">{count === 0 ? `Bạn đã ôn hết câu sai môn ${subject.name}` : `Đúng ${right}/${count} câu`}</h1>
        <p className="mt-2 text-slate-600">{left > 0 ? `Môn ${subject.name} còn ${left} câu cần ôn.` : "Làm thêm một đề để tìm chỗ còn yếu."}</p>
        {left > 0 && <button type="button" onClick={() => setAttempt((n) => n + 1)} className={btnPrimary + " mt-6 w-full"}>Ôn tiếp</button>}
        <a href={"#" + ROUTES.review} className={btnGhost + " mt-3 w-full"}>Chọn môn khác</a>
      </Card>
    );
  }

  const q = round.questions[i];
  const done = q.type === "SHORT_ANSWER" ? answer.textAnswer.trim() !== ""
    : q.type === "TRUE_FALSE" ? answer.selectedOptionIds.length + answer.falseOptionIds.length === q.options.length
    : answer.selectedOptionIds.length > 0;

  const check = async (a: Required<AnswerInput>) => {
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      const r = await api.exams.answerReview(q.questionId, a);
      setMarked(r);
      if (r.correct) setRight((n) => n + 1);
    } catch (e) {
      setError("Chưa chấm được câu này. " + errorText(e));
    } finally {
      setSending(false);
    }
  };
  const next = () => {
    setMarked(null);
    setAnswer(NO_ANSWER);
    setError(null);
    setI(i + 1);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };
  const mark = (id: number, value: boolean) => setAnswer((a) => ({
    ...a,
    selectedOptionIds: value ? [...a.selectedOptionIds.filter((x) => x !== id), id] : a.selectedOptionIds.filter((x) => x !== id),
    falseOptionIds: value ? a.falseOptionIds.filter((x) => x !== id) : [...a.falseOptionIds.filter((x) => x !== id), id],
  }));

  return (
    <Card as="section" className="mx-auto mt-2 max-w-3xl p-5 [overflow-wrap:anywhere] md:p-8">
      <div className="flex items-center justify-between gap-3">
        <h1 ref={heading} tabIndex={-1} className="text-xl outline-none md:text-2xl">Câu {i + 1}/{count}</h1>
        <span className="text-sm font-bold text-slate-500">Môn {subject.name} còn {round.total - right} câu</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label="Tiến độ lượt ôn" aria-valuenow={i} aria-valuemax={count}>
        <div className="h-full rounded-full bg-mint transition-all" style={{ width: `${(i / count) * 100}%` }} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className={`rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${PART_FILL[q.type]}`}>{PART_KIND[q.type]}</span>
        <Chip tone="indigo">{q.topic}</Chip>
        {q.wrongCount > 1 && <Chip tone="coral">Đã sai {q.wrongCount} lần</Chip>}
      </div>
      <p className="mt-4 whitespace-pre-line text-base font-medium leading-relaxed md:text-lg">{q.content}</p>

      {marked ? (
        <div>
          <p role="status" className={`mt-5 flex items-center gap-2 rounded-2xl p-4 font-bold ${marked.correct ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
            <Icon n={marked.correct ? "check" : "x"} className="size-5 shrink-0" />{marked.correct ? "Đúng rồi. Câu này đã ra khỏi danh sách cần ôn." : "Chưa đúng. Câu này vẫn ở trong danh sách cần ôn."}
          </p>
          <Solution q={marked} />
          <button type="button" autoFocus onClick={next} className={btnPrimary + " mt-6 w-full"}>{i + 1 < count ? "Câu tiếp theo" : "Xem kết quả lượt này"}</button>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); if (done) void check(answer); }}>
          <p className="mt-3 text-xs font-semibold text-slate-500">{PART_HINT[q.type]}</p>
          {q.type === "SHORT_ANSWER" ? (
            <label className="mt-3 block">
              <span className="mb-1.5 block text-sm font-bold">Đáp án của bạn</span>
              <input value={answer.textAnswer} maxLength={SHORT_LENGTH} autoComplete="off" placeholder="Nhập đáp án…"
                onChange={(e) => setAnswer({ ...NO_ANSWER, textAnswer: e.target.value.replace(/\./g, ",").replace(/[^0-9,-]/g, "") })}
                className="h-12 w-full max-w-sm rounded-2xl border-2 border-line px-4 text-base font-semibold outline-none focus:border-indigo-brand" />
            </label>
          ) : q.type === "TRUE_FALSE" ? (
            <div className="mt-3 space-y-3">
              {q.options.map((o, k) => (
                <div key={o.id} role="group" aria-label={`Ý ${"abcd"[k] ?? k + 1}`} className="flex flex-col gap-3 rounded-2xl border-2 border-line p-3 sm:flex-row sm:items-center md:p-4">
                  <div className="flex flex-1 items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 font-mono font-bold">{"abcd"[k] ?? k + 1}</span>
                    <span className="min-w-0 flex-1 pt-1 font-semibold">{stripLabel(o.content)}</span>
                  </div>
                  <div className="flex gap-2 pl-11 sm:pl-0">
                    {([[true, "Đúng", "border-mint bg-mint text-ink"], [false, "Sai", "border-coral bg-coral text-white"]] as const).map(([value, label, on]) => {
                      const active = (value ? answer.selectedOptionIds : answer.falseOptionIds).includes(o.id);
                      return <button key={label} type="button" onClick={() => mark(o.id, value)} aria-pressed={active} className={`min-h-11 min-w-20 rounded-xl border-2 px-5 text-sm font-bold transition ${active ? on : "border-line hover:border-slate-400"}`}>{label}</button>;
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div role="group" aria-label="Các lựa chọn" className="mt-3 grid gap-2.5 sm:grid-cols-2 md:gap-3">
              {q.options.map((o, k) => {
                const on = answer.selectedOptionIds.includes(o.id);
                return (
                  <button key={o.id} type="button" aria-pressed={on} onClick={() => setAnswer({ ...NO_ANSWER, selectedOptionIds: [o.id] })}
                    className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left font-semibold transition md:p-4 ${on ? "border-indigo-brand bg-indigo-brand/20" : "border-line hover:border-indigo-300"}`}>
                    <span className={`grid size-8 shrink-0 place-items-center rounded-full font-mono text-sm font-bold ${on ? "bg-indigo-brand text-white" : "bg-slate-100"}`}>{"ABCDEF"[k]}</span>
                    <span className="min-w-0">{o.content}</span>
                  </button>
                );
              })}
            </div>
          )}
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" disabled={sending} onClick={() => void check(NO_ANSWER)} className={btnGhost + " disabled:opacity-50"}>Chưa biết, xem lời giải</button>
            <button type="submit" disabled={!done || sending} className={btnPrimary + " disabled:opacity-40"}>{sending ? "Đang chấm…" : "Kiểm tra"}</button>
          </div>
        </form>
      )}
    </Card>
  );
}
