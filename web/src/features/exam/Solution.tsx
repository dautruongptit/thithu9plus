import type { ResultQuestion } from "@/lib/api";
import { stripLabel } from "./parts";
import ExamText, { Inline } from "./ExamText";

/** A marked answer next to the right one, with the explanation. */
export default function Solution({ q }: { q: ResultQuestion }) {
  const selected = new Set(q.selectedOptionIds ?? []);
  const falseSet = new Set(q.falseOptionIds ?? []);
  return (
    <>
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
                  <span className="min-w-0 flex-1 font-semibold"><Inline text={stripLabel(o.content)} /></span>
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
                <div key={o.id} className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 md:p-4 ${right ? "border-2 border-cyan-800 bg-cyan-50" : wrong ? "border-2 border-red-700 bg-red-50" : "border-line"}`}>
                  <span className={`grid size-9 shrink-0 place-items-center rounded-lg font-mono font-bold ${right ? "bg-cyan-900 text-white" : wrong ? "bg-red-700 text-white" : "border border-line bg-slate-50"}`}>{"ABCDEF"[k]}</span>
                  <span className="min-w-[11rem] flex-1"><Inline text={o.content} /></span>
                  {right && <span className="rounded-full bg-cyan-900 px-3 py-1 text-xs font-semibold text-white">✓ {selected.has(o.id) ? "Bạn chọn đúng" : "Đáp án đúng"}</span>}
                  {wrong && <span className="rounded-full bg-red-700 px-3 py-1 text-xs font-semibold text-white">✕ Bạn chọn</span>}
                </div>
              );
            })}
            {selected.size === 0 && <p className="text-sm font-semibold text-slate-500">Bạn chưa trả lời câu này.</p>}
          </>
        )}
      </div>
      {q.explanation && (
        <div className="mt-4 rounded-xl border border-line bg-indigo-50/60 p-4">
          <h3 className="text-base text-indigo-brand">Lời giải chi tiết</h3>
          <ExamText text={q.explanation} className="mt-2 text-sm leading-relaxed" />
        </div>
      )}
    </>
  );
}
