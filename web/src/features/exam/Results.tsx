import { useEffect, useState } from "react";
import { Card, Icon, Page } from "@/components/common";
import { pad } from "@/utils/format";
import { api, type ExamResult, type ResultQuestion, type Subject, type Topic } from "@/lib/api";
import { ROUTES } from "@/routes/routeConfig";
import { PART_KIND, PART_NAME, partNo } from "./parts";
import ExamText from "./ExamText";
import Solution from "./Solution";

const fmt = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
const LEVELS = ["", "Cơ bản", "Trung bình", "Nâng cao"];
const ghost = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold hover:bg-slate-50 disabled:opacity-40";
const solid = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-brand px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40";

const answered = (q: ResultQuestion) =>
  q.type === "SHORT_ANSWER" ? !!q.textAnswer?.trim()
    : (q.selectedOptionIds?.length ?? 0) + (q.falseOptionIds?.length ?? 0) > 0;

/** "Bạn chọn: B · Đáp án: D", in the words of each question type. */
function summary(q: ResultQuestion): [string, string] {
  if (q.type === "SHORT_ANSWER") return [q.textAnswer?.trim() || "—", q.acceptedAnswers?.[0] ?? "—"];
  if (q.type === "TRUE_FALSE") {
    const mine = q.options.map((o) => (q.selectedOptionIds?.includes(o.id) ? "Đ" : q.falseOptionIds?.includes(o.id) ? "S" : "–"));
    return [mine.join(" "), q.options.map((o) => (o.correct ? "Đ" : "S")).join(" ")];
  }
  const letters = (keep: (id: number, correct: boolean) => boolean) =>
    q.options.map((o, i) => (keep(o.id, o.correct) ? "ABCDEF"[i] : "")).join("") || "—";
  return [letters((id) => !!q.selectedOptionIds?.includes(id)), letters((_, correct) => correct)];
}

/** The marked paper: right after submitting, and when reopening an old exam. */
export default function Results({ result, onRetry }: { result: ExamResult; onRetry: () => void }) {
  const qs = result.questions;
  const total = result.totalQuestions || qs.length;
  const ok = result.correctCount ?? qs.filter((q) => q.correct).length;
  const wrong = qs.map((_, i) => i).filter((i) => !qs[i].correct);
  const all = qs.map((_, i) => i);
  const [tab, setTab] = useState<"wrong" | "all">(wrong.length ? "wrong" : "all");
  const [cur, setCur] = useState(wrong[0] ?? 0);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const list = tab === "wrong" ? wrong : all;
  const at = list.indexOf(cur);
  const q = qs[cur];

  useEffect(() => { document.title = "Kết quả thi thử | Sĩ Tử 9+"; window.scrollTo(0, 0); }, []);
  useEffect(() => {
    api.questions.topics().then(setTopics).catch(() => {});
    api.questions.subjects().then(setSubjects).catch(() => {});
  }, []);

  const topicOf = (x: ResultQuestion) => topics.find((t) => t.id === x.topicId)?.name;
  const subject = subjects.find((s) => s.id === result.subjectId)?.name;
  const spent = result.submittedAt
    ? Math.max(0, Math.round((new Date(result.submittedAt).getTime() - new Date(result.startTime).getTime()) / 1000))
    : 0;
  const title = result.title ?? (subject ? `Đề thi nhanh môn ${subject}` : "Bài thi thử");
  const retake = result.paperId ? `#${ROUTES.exam}?de=${result.paperId}` : null;
  const show = (i: number) => { setCur(i); };
  const stats = [
    ["Điểm số", fmt(result.score ?? 0), "/ 10", "border-indigo-200 bg-indigo-50 text-indigo-brand"],
    ["Số câu đúng", String(ok), `/ ${total}`, "border-cyan-200 bg-cyan-50 text-cyan-900"],
    ["Số câu sai", String(total - ok), `/ ${total}`, "border-red-200 bg-red-50 text-red-700"],
    ["Tỉ lệ chính xác", `${total ? Math.round((ok / total) * 100) : 0}%`, "", "border-line bg-indigo-50/50 text-ink"],
  ];

  return (
    <Page title="Kết quả thi thử">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-slate-500">
          <a href={"#" + ROUTES.history} className="inline-flex min-h-11 items-center hover:text-indigo-brand">Lịch sử thi</a>
          <Icon n="right" className="size-4" /><span aria-current="page" className="font-semibold text-ink">Chi tiết kết quả thi</span>
        </nav>
        <div className="flex flex-wrap gap-2">
          <a href={"#" + ROUTES.history} className={ghost}><Icon n="left" className="size-4" />Quay lại</a>
          {retake
            ? <a href={retake} onClick={onRetry} className={solid}><Icon n="retry" className="size-4" />Thi lại đề này</a>
            : <button type="button" onClick={onRetry} className={solid}><Icon n="retry" className="size-4" />Làm đề khác</button>}
        </div>
      </div>

      <Card as="section" className="grid gap-4 !rounded-2xl p-5 md:p-6 xl:grid-cols-[1fr_auto] xl:items-center">
        <div className="min-w-0">
          {subject && <span className="inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-brand">Môn {subject}</span>}
          <h1 className="mt-2 text-xl md:text-2xl">{title}</h1>
          <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-500">
            <span className="flex items-center gap-1.5"><Icon n="cal" className="size-4" />Ngày thi: <b className="text-ink">{new Date(result.startTime).toLocaleDateString("vi-VN")}</b></span>
            <span className="flex items-center gap-1.5"><Icon n="clock" className="size-4" />Thời gian làm bài: <b className="text-ink">{result.status === "EXPIRED" ? "hết giờ, chưa nộp" : `${pad(Math.floor(spent / 60))}:${pad(spent % 60)}`} / {Math.round(result.durationSeconds / 60)} phút</b></span>
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([label, value, unit, tone]) => (
            <div key={label} className={`rounded-xl border px-4 py-3 ${tone}`}>
              <dt className="text-xs font-semibold">{label}</dt>
              <dd className="mt-1 text-2xl font-extrabold">{value} <span className="text-sm font-semibold text-ink">{unit}</span></dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card className="overflow-hidden !rounded-2xl">
          <div role="tablist" className="grid grid-cols-2 gap-2 border-b border-line bg-indigo-50/40 p-3">
            {([["wrong", `Các câu sai (${wrong.length})`], ["all", `Tất cả câu hỏi (${qs.length})`]] as const).map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k}
                onClick={() => { setTab(k); if (k === "wrong" && !wrong.includes(cur) && wrong.length) setCur(wrong[0]); }}
                className={`min-h-11 rounded-lg px-2 text-sm font-semibold ${tab === k ? "border border-line bg-white text-indigo-brand shadow-sm" : "text-slate-600"}`}>{label}</button>
            ))}
          </div>
          <ul className="max-h-80 divide-y divide-line overflow-y-auto lg:max-h-[36rem]">
            {list.map((i) => {
              const [mine, right] = summary(qs[i]);
              return (
                <li key={qs[i].questionId}>
                  <button type="button" onClick={() => show(i)} aria-current={i === cur}
                    className={`flex w-full items-center gap-3 border-l-4 px-4 py-3 text-left ${i === cur ? "border-indigo-brand bg-indigo-50" : "border-transparent hover:bg-slate-50"}`}>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <b>{PART_NAME[qs[i].type]} · Câu {partNo(qs, i)}</b>
                        {topicOf(qs[i]) && <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs text-indigo-800">{topicOf(qs[i])}</span>}
                      </span>
                      <span className="mt-1 flex flex-wrap gap-x-3 text-xs">
                        <span className={qs[i].correct ? "text-cyan-800" : "text-red-700"}>Bạn chọn: <b>{mine}</b></span>
                        <span className="text-cyan-800">Đáp án: <b>{right}</b></span>
                      </span>
                    </span>
                    <Icon n="right" className="size-4 shrink-0 text-slate-400" />
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        {q && (
          <Card as="section" className="!rounded-2xl p-5 [overflow-wrap:anywhere] md:p-6">
            <div className="flex flex-wrap items-center gap-3 border-b border-line pb-3">
              <h2 className="text-xl">Câu {partNo(qs, cur)}</h2>
              <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800">{topicOf(q) ?? PART_KIND[q.type]}</span>
              <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${q.correct ? "bg-cyan-100 text-cyan-900" : "bg-red-100 text-red-700"}`}>
                <Icon n={q.correct ? "check" : "x"} className="size-3.5" />{q.correct ? "Trả lời đúng" : answered(q) ? "Trả lời sai" : "Chưa trả lời"}
              </span>
              <span className="ml-auto text-xs text-slate-500">
                {q.difficulty ? `Mức độ: ${LEVELS[q.difficulty] ?? q.difficulty} · ` : ""}{fmt(q.pointsRatio * q.points)}/{fmt(q.points)} điểm
              </span>
            </div>
            <ExamText text={q.content} className="mt-4 leading-relaxed" />
            <Solution q={q} />
            <div className="mt-5 flex justify-between gap-3 border-t border-line pt-4">
              <button type="button" disabled={at <= 0} onClick={() => show(list[at - 1])} className={ghost}><Icon n="left" className="size-4" />Câu trước</button>
              <button type="button" disabled={at < 0 || at >= list.length - 1} onClick={() => show(list[at + 1])} className={solid}>Câu tiếp theo<Icon n="right" className="size-4" /></button>
            </div>
          </Card>
        )}
      </div>
    </Page>
  );
}
