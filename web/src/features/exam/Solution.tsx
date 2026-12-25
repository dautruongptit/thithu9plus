import type { ResultQuestion } from "@/lib/api";
import { stripLabel } from "./parts";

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
    </>
  );
}
