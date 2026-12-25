/**
 * Interactive version of the THPT answer sheet (phiếu trả lời trắc nghiệm, từ 2025):
 * Phần I A-D, Phần II Đúng/Sai cho 4 ý, Phần III tô 4 ô ký tự. Only the parts and
 * rows the subject's paper has are shown. Always white like paper.
 */
import type { RoomQuestion } from "@/lib/api";

export const SHORT_LENGTH = 4;
export const PART_NAME: Record<string, string> = { MULTIPLE_CHOICE: "Phần I", TRUE_FALSE: "Phần II", SHORT_ANSWER: "Phần III" };

/** 1-based number of question i inside its part, as printed on the paper. */
export const partNo = (qs: { type: string }[], i: number) => qs.slice(0, i + 1).filter((x) => x.type === qs[i].type).length;

/** Sheet rule: "-" only in the first box, "," only in boxes 2 and 3, digits anywhere. */
const allowed = (ch: string, box: number) => (ch === "-" ? box === 0 : ch === "," ? box === 1 || box === 2 : true);
const SYMBOLS = ["-", ",", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** Returns the new 4-box value after filling (or clearing) one bubble. Empty boxes are spaces. */
function fillBox(value: string, box: number, ch: string) {
  const boxes = value.padEnd(SHORT_LENGTH, " ").split("");
  boxes[box] = boxes[box] === ch ? " " : ch;
  return boxes.join("").trimEnd();
}

type Props = {
  questions: RoomQuestion[];
  chosen: Record<number, number[]>;
  wrong: Record<number, number[]>;
  text: Record<number, string>;
  onPick: (q: RoomQuestion, optionId: number) => void;
  onMark: (q: RoomQuestion, optionId: number, value: "T" | "F") => void;
  onText: (q: RoomQuestion, value: string) => void;
  onJump: (index: number) => void;
};

function Bubble({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} aria-pressed={on} onClick={onClick}
      className={`size-5 shrink-0 rounded-full border transition ${on ? "border-slate-900 bg-slate-900" : "border-rose-400 bg-white hover:bg-rose-100"}`} />
  );
}

const Title = ({ children }: { children: string }) => <h3 className="mb-2 mt-5 text-sm font-extrabold uppercase">{children}</h3>;
const Block = "border border-rose-400 p-2";

export default function AnswerSheet({ questions, chosen, wrong, text, onPick, onMark, onText, onJump }: Props) {
  const part = (type: string) => questions.map((q, index) => ({ q, index })).filter((x) => x.q.type === type);
  const mc = part("MULTIPLE_CHOICE"), tf = part("TRUE_FALSE"), sa = part("SHORT_ANSWER");
  const columns = Array.from({ length: Math.ceil(mc.length / 10) }, (_, c) => mc.slice(c * 10, c * 10 + 10));
  const num = (n: number, index: number) => (
    <button type="button" onClick={() => onJump(index)} title="Đến câu này" className="w-6 text-right text-xs font-bold hover:underline">{n}</button>
  );

  return (
    <div className="text-slate-900">
      {mc.length > 0 && (
        <>
          <Title>Phần I</Title>
          <div className="flex flex-wrap items-start gap-3">
            {columns.map((col, c) => (
              <div key={c} className={Block}>
                <div className="mb-1 flex gap-3 pl-9 text-xs font-bold text-rose-600">{["A", "B", "C", "D"].map((l) => <span key={l} className="w-5 text-center">{l}</span>)}</div>
                {col.map(({ q, index }, r) => (
                  <div key={q.questionId} className="flex items-center gap-3 py-0.5">
                    {num(c * 10 + r + 1, index)}
                    {q.options.map((o, k) => <Bubble key={o.id} on={!!chosen[q.questionId]?.includes(o.id)} label={`Phần I câu ${c * 10 + r + 1} chọn ${"ABCD"[k]}`} onClick={() => onPick(q, o.id)} />)}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </>
      )}

      {tf.length > 0 && (
        <>
          <Title>Phần II</Title>
          <div className="flex flex-wrap items-start gap-3">
            {tf.map(({ q, index }, n) => (
              <div key={q.questionId} className={Block}>
                <button type="button" onClick={() => onJump(index)} className="mb-1 block w-full text-center text-xs font-bold hover:underline">Câu {n + 1}</button>
                <div className="mb-1 flex gap-3 pl-7 text-xs"><span className="w-8 text-center">Đúng</span><span className="w-8 text-center">Sai</span></div>
                {q.options.map((o, k) => (
                  <div key={o.id} className="flex items-center gap-3 py-0.5">
                    <span className="w-4 text-xs">{"abcd"[k]})</span>
                    <span className="flex w-8 justify-center"><Bubble on={!!chosen[q.questionId]?.includes(o.id)} label={`Phần II câu ${n + 1} ý ${"abcd"[k]} đúng`} onClick={() => onMark(q, o.id, "T")} /></span>
                    <span className="flex w-8 justify-center"><Bubble on={!!wrong[q.questionId]?.includes(o.id)} label={`Phần II câu ${n + 1} ý ${"abcd"[k]} sai`} onClick={() => onMark(q, o.id, "F")} /></span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </>
      )}

      {sa.length > 0 && (
        <>
          <Title>Phần III</Title>
          <div className="flex flex-wrap items-start gap-3">
            {sa.map(({ q, index }, n) => {
              const value = (text[q.questionId] ?? "").padEnd(SHORT_LENGTH, " ");
              const boxes = Array.from({ length: SHORT_LENGTH }, (_, b) => b);
              return (
                <div key={q.questionId} className={Block}>
                  <button type="button" onClick={() => onJump(index)} className="mb-1 block w-full text-center text-xs font-bold hover:underline">Câu {n + 1}</button>
                  <div className="mb-1 flex gap-1 pl-4">{boxes.map((b) => <span key={b} className="grid h-6 w-5 place-items-center border border-rose-400 font-mono text-sm font-bold">{value[b]}</span>)}</div>
                  {SYMBOLS.map((ch) => (
                    <div key={ch} className="flex items-center gap-1 py-0.5">
                      <span className="w-3 text-xs font-bold">{ch}</span>
                      {boxes.map((b) => allowed(ch, b)
                        ? <Bubble key={b} on={value[b] === ch} label={`Phần III câu ${n + 1} ô ${b + 1}: ${ch}`} onClick={() => onText(q, fillBox(text[q.questionId] ?? "", b, ch))} />
                        : <span key={b} className="size-5" />)}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
