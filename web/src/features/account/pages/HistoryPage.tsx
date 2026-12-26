import { useEffect, useState } from "react";
import { Card, Crumbs, Icon, Page, Pagination, btnPrimary } from "@/components/common";
import { useAuth } from "@/lib/auth";
import { api, type HistoryItem } from "@/lib/api";
import { loadDraft } from "@/features/exam/draft";
import { ROUTES } from "@/routes/routeConfig";
import SignInFirst from "../components/SignInFirst";

const PAGE_SIZE = 7;
const score = (n: number) => n.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nameOf = (i: HistoryItem) => i.title ?? (i.subject ? `Đề thi nhanh môn ${i.subject.name}` : "Bài thi thử");
const minutes = (i: HistoryItem) =>
  i.submittedAt ? `${Math.max(1, Math.round((new Date(i.submittedAt).getTime() - new Date(i.startTime).getTime()) / 60000))} phút` : "—";
const action = "grid size-11 place-items-center rounded-lg border border-line bg-white hover:bg-slate-50 lg:size-9";
const SORTS: [string, string, (a: HistoryItem, b: HistoryItem) => number][] = [
  ["new", "mới nhất", (a, b) => b.id - a.id],
  ["old", "cũ nhất", (a, b) => a.id - b.id],
  ["high", "điểm cao", (a, b) => b.score - a.score || b.id - a.id],
  ["low", "điểm thấp", (a, b) => a.score - b.score || b.id - a.id],
];

/** Every exam of the signed-in student, as a table. */
export default function HistoryPage() {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<HistoryItem[] | null>(null); // null = loading
  const [error, setError] = useState(false);
  const [sort, setSort] = useState("new");
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setItems(null);
    setError(false);
    api.exams.history()
      .then((d) => { if (active) setItems(d); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [user?.id, attempt]);

  if (!user) return <SignInFirst title="Lịch sử thi" loading={loading} />;

  const sorted = [...(items ?? [])].sort(SORTS.find(([k]) => k === sort)?.[2]);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const first = (current - 1) * PAGE_SIZE;
  const shown = sorted.slice(first, first + PAGE_SIZE);
  const draftId = loadDraft(user.id)?.sessionId; // answers of a running exam live only in this browser

  const actions = (i: HistoryItem) => {
    const retake = i.paperId ? `#${ROUTES.exam}?de=${i.paperId}` : `#${ROUTES.exam}${i.subject ? `?mon=${i.subject.code}` : ""}`;
    if (i.status === "IN_PROGRESS") {
      return i.id === draftId
        ? <a href={"#" + ROUTES.exam + "?lam-tiep=1"} className={action + " !w-auto px-3 text-sm font-semibold"}>Làm tiếp</a>
        : <span className="text-xs text-slate-500">Đang làm trên máy khác</span>;
    }
    return (
      <>
        <a href={`#${ROUTES.examResult}/${i.id}`} title="Xem lại" aria-label={`Xem lại ${nameOf(i)}`} className={action}><Icon n="eye" className="size-4" /></a>
        <a href={retake} title="Thi lại" aria-label={`Thi lại ${nameOf(i)}`} className={action}><Icon n="retry" className="size-4" /></a>
      </>
    );
  };
  const points = (i: HistoryItem) => (i.status === "SUBMITTED" ? score(i.score) : "—");
  const correct = (i: HistoryItem) => (i.status === "SUBMITTED" ? `${i.correctCount}/${i.totalQuestions}` : i.status === "EXPIRED" ? "Hết giờ" : "Đang làm");
  const subject = (i: HistoryItem) => i.subject
    ? <span className="inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800">{i.subject.name}</span> : "—";
  const date = (i: HistoryItem) => new Date(i.startTime).toLocaleDateString("vi-VN");

  return (
    <Page title="Lịch sử thi">
      <Crumbs items={[["Trang chủ", "#/"], ["Lịch sử thi"]]} />
      <h1 className="sr-only">Lịch sử thi</h1>
      <Card className="flex justify-end !rounded-xl p-3 md:p-4">
        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sắp xếp"
          className="min-h-11 rounded-lg border border-line bg-white px-3 text-sm lg:min-h-9">
          {SORTS.map(([k, label]) => <option key={k} value={k}>Sắp xếp: {label}</option>)}
        </select>
      </Card>

      <Card className="mt-3 overflow-hidden !rounded-xl">
        {error ? (
          <div className="p-8 text-center">
            <p role="alert" className="text-sm font-semibold text-red-700">Chưa tải được lịch sử thi. Kiểm tra mạng rồi thử lại.</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className={btnPrimary + " mt-3"}>Thử lại</button>
          </div>
        ) : items === null ? (
          <p className="p-10 text-center text-slate-500">Đang tải…</p>
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-bold">Bạn chưa làm bài thi nào</p>
            <a href={"#" + ROUTES.exam} className={btnPrimary + " mt-3"}>Vào thi thử</a>
          </div>
        ) : (
          <>
            <table className="hidden w-full text-sm lg:table">
              <thead className="bg-indigo-50/60 text-left">
                <tr>{["Tên đề thi", "Môn học", "Ngày hoàn thành", "Điểm số", "Số câu đúng", "Thời gian làm bài", "Hành động"].map((h) => <th key={h} scope="col" className="px-4 py-2.5 font-bold last:text-right">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((i) => (
                  <tr key={i.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2">{nameOf(i)}</td>
                    <td className="px-4 py-2">{subject(i)}</td>
                    <td className="px-4 py-2 text-slate-600">{date(i)}</td>
                    <td className="px-4 py-2 font-extrabold text-indigo-brand">{points(i)}</td>
                    <td className="px-4 py-2">{correct(i)}</td>
                    <td className="px-4 py-2 text-slate-600">{minutes(i)}</td>
                    <td className="px-4 py-2"><div className="flex justify-end gap-2">{actions(i)}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-line lg:hidden">
              {shown.map((i) => (
                <li key={i.id} className="p-4">
                  <p className="font-semibold [overflow-wrap:anywhere]">{nameOf(i)}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">{subject(i)}<span>{date(i)}</span><span>{minutes(i)}</span></p>
                  <div className="mt-2 flex items-center gap-2"><p className="mr-auto text-sm"><b className="text-indigo-brand">{points(i)}</b> điểm · {correct(i)}</p>{actions(i)}</div>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-3 md:px-4">
              <p className="text-sm text-slate-500" aria-live="polite">Hiển thị {first + 1}–{first + shown.length} trong tổng số {items.length} đề đã thi</p>
              {pages > 1 && <Pagination page={current} pages={pages} onPage={setPage} />}
            </div>
          </>
        )}
      </Card>
    </Page>
  );
}
