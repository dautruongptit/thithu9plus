import { useEffect, useState } from "react";
import { Card, Icon, btnPrimary } from "@/components/common";
import { api, type Progress, type SubjectProgress } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/routes/routeConfig";

const WEAKEST = 3;
const fmt = (n: number | null) => (n === null ? "—" : n.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) : "");

/** One bar per paper on a fixed 0-10 scale, so subjects can be compared. Each bar opens that paper. */
function Scores({ s }: { s: SubjectProgress }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-bold text-slate-500">{s.scores.length > 1 ? `Điểm ${s.scores.length} bài gần nhất` : "Điểm bài gần nhất"}</p>
      <ol className="mt-2 flex h-28 items-end gap-1 border-b border-line">
        {s.scores.map((x) => (
          <li key={x.id} className="flex h-full min-w-0 max-w-10 flex-1 flex-col justify-end">
            <a href={`#${ROUTES.examResult}/${x.id}`} aria-label={`Bài ngày ${day(x.submittedAt)}: ${fmt(x.score)} điểm. Xem lại`} title={`${day(x.submittedAt)}: ${fmt(x.score)}`}
              className="group flex h-full flex-col justify-end text-center">
              <span className="font-mono text-[11px] font-bold tracking-tighter text-slate-600">{x.score.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}</span>
              <span className="mx-auto mt-0.5 block w-full max-w-6 rounded-t bg-indigo-brand transition group-hover:bg-indigo-700" style={{ height: `${Math.max(2, x.score * 8)}%` }} />
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Subject({ s }: { s: SubjectProgress }) {
  const [all, setAll] = useState(false);
  return (
    <li className="py-6 first:pt-4 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-lg">{s.subject.name}</h3>
        <p className="text-sm text-slate-600">{s.papers} bài · trung bình <b className="font-mono text-ink">{fmt(s.average)}</b> · cao nhất <b className="font-mono text-ink">{fmt(s.best)}</b></p>
      </div>
      <div className="mt-4 grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {s.scores.length > 0 && <Scores s={s} />}
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-500">Tỉ lệ câu đúng theo chuyên đề, thấp nhất trước</p>
          <ul className="mt-2 space-y-2.5">
            {(all ? s.topics : s.topics.slice(0, WEAKEST)).map((t) => (
              <li key={t.id}>
                <p className="flex justify-between gap-3 text-sm"><span className="font-semibold">{t.name}</span><span className="shrink-0 font-mono text-xs font-bold text-slate-600">{t.correct}/{t.total} câu</span></p>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-indigo-brand" style={{ width: `${(t.correct / t.total) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          {s.topics.length > WEAKEST && <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="mt-1 min-h-11 text-sm font-bold text-indigo-brand hover:underline">{all ? "Thu gọn" : `Xem cả ${s.topics.length} chuyên đề`}</button>}
        </div>
      </div>
      {s.toReview > 0 && (
        <a href={`#${ROUTES.review}?mon=${s.subject.code}`} className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-4 text-sm font-bold hover:bg-slate-50">Ôn {s.toReview} câu sai môn {s.subject.name}<Icon n="right" className="size-4" /></a>
      )}
    </li>
  );
}

/** Scores and weak topics per subject, from handed-in papers. */
export default function ProgressOverview() {
  const { user } = useAuth();
  const [data, setData] = useState<Progress | null>(null); // null = loading
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setData(null);
    setFailed(false);
    api.exams.progress()
      .then((d) => { if (active) setData(d); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [user?.id, attempt]);

  return (
    <Card as="section" className="p-5 md:px-12 md:py-7">
      <h2 className="text-xl">Tiến độ học tập</h2>
      {failed ? (
        <div className="mt-4">
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700">Chưa tải được tiến độ. Kiểm tra mạng rồi thử lại.</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-3 min-h-11 rounded-xl border border-line px-4 text-sm font-bold hover:bg-slate-50">Thử lại</button>
        </div>
      ) : data === null ? <p className="py-8 text-center text-slate-500">Đang tải…</p>
        : data.papers === 0 ? (
          <div className="py-4">
            <p className="text-sm text-slate-600">Nộp bài thi thử đầu tiên để xem điểm từng môn và chuyên đề còn yếu.</p>
            <a href={"#" + ROUTES.exam} className={btnPrimary + " mt-4"}>Vào thi thử</a>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-line">{data.subjects.map((s) => <Subject key={s.subject.id} s={s} />)}</ul>
            <p className="mt-5 text-xs text-slate-500">Không tính bài nộp trắng.</p>
          </>
        )}
    </Card>
  );
}
