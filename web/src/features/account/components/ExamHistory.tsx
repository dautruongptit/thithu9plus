import { useEffect, useState } from "react";
import { Card, Chip, Icon, btnPrimary } from "@/components/common";
import { useAuth } from "@/lib/auth";
import { ApiError, api, type HistoryItem } from "@/lib/api";
import { loadDraft } from "@/features/exam/draft";

const PAGE = 10;
const action = "inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-white px-4 text-sm font-bold transition hover:bg-slate-50";

const fmtScore = (n: number) => n.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

function errorText(e: unknown): string {
  if (e instanceof ApiError && e.status === 401) return "Phiên đăng nhập đã hết. Hãy đăng nhập lại để xem lịch sử thi.";
  return "Chưa tải được lịch sử thi. Kiểm tra mạng rồi thử lại.";
}

function Row({ item, resumable }: { item: HistoryItem; resumable: boolean }) {
  const submitted = item.status === "SUBMITTED", running = item.status === "IN_PROGRESS";
  const name = item.subject?.name ?? "Bài thi";
  const when = fmtWhen(item.startTime);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
      <div className="min-w-0 flex-1 basis-44">
        <p className="flex flex-wrap items-center gap-2">
          <b>{name}</b>
          {submitted ? <Chip tone="mint">Đã nộp</Chip> : running ? <Chip tone="indigo">Đang làm dở</Chip> : <Chip tone="coral">Hết giờ, chưa nộp</Chip>}
        </p>
        <p className="mt-1 text-sm text-slate-500"><time dateTime={item.startTime}>{when}</time></p>
        {running && !resumable && <p className="mt-1 text-xs text-slate-500">Chỉ làm tiếp được trên trình duyệt đã bắt đầu bài này.</p>}
      </div>
      {submitted && (
        <p className="text-right">
          <span className="block font-mono text-xl font-bold">{fmtScore(item.score)}<span className="text-xs font-semibold text-slate-500"> / 10</span></span>
          <span className="text-xs text-slate-500">Đúng {item.correctCount}/{item.totalQuestions} câu</span>
        </p>
      )}
      {running ? resumable && <a href="#/thi-thu" className={action} aria-label={`Làm tiếp ${name}, ${when}`}>Làm tiếp</a>
        : <a href={`#/thi-thu/ket-qua/${item.id}`} className={action} aria-label={`Xem lại ${name}, ${when}`}>Xem lại</a>}
    </li>
  );
}

/** The signed-in student's exams, newest first. */
export default function ExamHistory() {
  const { user } = useAuth();
  const [items, setItems] = useState<HistoryItem[] | null>(null); // null = loading
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setItems(null);
    setError(null);
    api.exams.history()
      .then((d) => { if (active) setItems(d); })
      .catch((e) => { if (active) setError(errorText(e)); });
    return () => { active = false; };
  }, [user?.id, attempt]);

  if (!user) return null;
  const draftId = loadDraft(user.id)?.sessionId; // answers of a running exam live only in this browser

  return (
    <Card as="section" className="p-5 md:p-6">
      <h2 className="text-xl">Lịch sử thi{items && items.length > 0 && ` (${items.length})`}</h2>
      {error ? (
        <div className="mt-4">
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700">{error}</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className={action + " mt-3"}>Thử lại</button>
        </div>
      ) : items === null ? (
        <p className="py-8 text-center text-slate-500">Đang tải…</p>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="file" /></span>
          <p className="font-bold">Bạn chưa làm bài thi nào</p>
          <p className="max-w-sm text-sm text-slate-500">Điểm và lời giải của mỗi bài thi sẽ được lưu ở đây.</p>
          <a href="#/thi-thu" className={btnPrimary + " mt-1"}>Vào thi thử</a>
        </div>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-line">
            {items.slice(0, shown).map((i) => <Row key={i.id} item={i} resumable={i.id === draftId} />)}
          </ul>
          {items.length > shown && (
            <button type="button" onClick={() => setShown((n) => n + PAGE)} className={action + " mt-2 w-full"}>Xem thêm {Math.min(PAGE, items.length - shown)} bài</button>
          )}
        </>
      )}
    </Card>
  );
}
