import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Card, Crumbs, Icon, Page, btnPrimary } from "@/components/common";
import Room from "../Room";
import { clearDraft, loadDraft, secondsLeft, type Draft } from "../draft";
import LoginPrompt from "../LoginPrompt";
import Results from "../Results";
import Catalog, { NO_FILTERS, type Filters } from "../Catalog";
import Detail from "../Detail";
import { paperApi, type Paper } from "../papers";
import { useAuth } from "@/lib/auth";
import { ApiError, api, type ExamResult, type Session } from "@/lib/api";

type Stage =
  | { s: "select" }
  | { s: "room"; session: Session; subject: string; draft: Draft | null }
  | { s: "result"; result: ExamResult };

export default function ExamPage({ Shell }: { Shell: ComponentType<{ route: string; children: ReactNode }> }) {
  const { user, loading } = useAuth();
  const [st, setSt] = useState<Stage>({ s: "select" });

  const [draft, setDraft] = useState<Draft | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // The home page links here with ?mon=CODE; a paper's own page is ?de=ID.
  const query = new URLSearchParams(location.hash.split("?")[1] ?? "");
  const [papers, setPapers] = useState<Paper[] | null>(null);
  const [papersFailed, setPapersFailed] = useState(false);
  const paper = papers?.find((p) => p.id === Number(query.get("de"))) ?? null;
  const [filters, setFilters] = useState<Filters>({ ...NO_FILTERS, subject: query.get("mon") ?? "" });

  useEffect(() => {
    paperApi.list().then(setPapers).catch(() => setPapersFailed(true));
  }, []);

  const [starting, setStarting] = useState(false);
  const startPaper = async (p: Paper) => {
    if (starting) return;
    if (draft && !window.confirm(`Bạn đang có bài thi ${draft.subject} làm dở. Bắt đầu đề mới sẽ bỏ bài đó, bạn chắc chứ?`)) return;
    setNotice(null);
    setStarting(true);
    try {
      setSt({ s: "room", session: await paperApi.start(p.id), subject: p.subject.name, draft: null });
    } catch (e) {
      setNotice(e instanceof ApiError ? e.message : "Không mở được đề thi. Kiểm tra mạng rồi thử lại.");
    } finally {
      setStarting(false);
    }
  };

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
        <Page title={paper ? paper.title : "Thi thử Online"}>
          {!paper && <h1 className="sr-only">Thi thử Online</h1>}
          {!paper && <Crumbs items={[["Trang chủ", "#/"], ["Thi thử"]]} />}
          {notice && <p role="status" className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">{notice}</p>}
          {draft && (
            <Card className="mb-4 flex flex-col gap-3 !border-indigo-brand p-4 sm:flex-row sm:items-center">
              <div className="flex-1">
                <p className="font-bold">Bài thi {draft.subject} đang làm dở</p>
                <p className="mt-0.5 text-sm text-slate-600">Còn khoảng {Math.ceil(secondsLeft(draft, Date.now()) / 60)} phút, đồng hồ vẫn đang chạy. Câu trả lời đã lưu trên máy này.</p>
              </div>
              <button type="button" onClick={() => resume(draft)} className={btnPrimary}>Làm tiếp</button>
            </Card>
          )}
          {paper ? <Detail paper={paper} onStart={startPaper} /> : (
            <>
              <Catalog papers={papers} failed={papersFailed} filters={filters} onFilters={setFilters} onStart={startPaper} />
            </>
          )}
        </Page>
      )}
    </Shell>
  );
}
