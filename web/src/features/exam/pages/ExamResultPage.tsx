import { useEffect, useState } from "react";
import { Card, Crumbs, Icon, Page, btnGhost, btnPrimary } from "@/components/common";
import { useAuth } from "@/lib/auth";
import { ApiError, api, type ExamResult } from "@/lib/api";
import LoginPrompt from "../LoginPrompt";
import Results from "../Results";

type Problem = { title: string; text: string; retry?: boolean };

const NOT_FOUND: Problem = { title: "Không mở được bài thi này", text: "Bài thi không tồn tại hoặc không phải của bạn." };

function explain(e: unknown): Problem {
  if (e instanceof ApiError) {
    if ([400, 403, 404].includes(e.status)) return NOT_FOUND; // same words, so ids of other people's exams reveal nothing
    if (e.status === 409) return { title: "Bài thi này chưa nộp", text: "Nộp bài xong bạn mới xem được đáp án và lời giải." };
    if (e.status === 401) return { title: "Phiên đăng nhập đã hết", text: "Hãy đăng nhập lại để xem kết quả." };
  }
  return { title: "Chưa tải được kết quả", text: "Kiểm tra mạng rồi thử lại.", retry: true };
}

/** #/thi-thu/ket-qua/<id>: reopens a finished exam. Read-only: it never touches the running exam or its draft. */
export default function ExamResultPage({ id }: { id: string }) {
  const { user, loading } = useAuth();
  const [result, setResult] = useState<ExamResult | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user) return;
    if (!/^[1-9]\d{0,15}$/.test(id)) {
      setProblem(NOT_FOUND);
      return;
    }
    let active = true;
    setResult(null);
    setProblem(null);
    api.exams.result(Number(id))
      .then((r) => { if (active) setResult(r); })
      .catch((e) => { if (active) setProblem(explain(e)); });
    return () => { active = false; };
  }, [id, user?.id, attempt]);

  if (!loading && !user) return <LoginPrompt />;
  if (result) return <Results result={result} onRetry={() => { location.hash = "/thi-thu"; }} />;
  return (
    <Page title="Kết quả thi thử">
      <Crumbs items={[["Trang chủ", "#/"], ["Thi thử Online", "#/thi-thu"], ["Kết quả"]]} />
      {problem ? (
        <Card className="mx-auto mt-10 max-w-md p-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="file" /></span>
          <h1 className="mt-4 text-2xl" role="alert">{problem.title}</h1>
          <p className="mt-2 text-slate-600">{problem.text}</p>
          {problem.retry && <button type="button" onClick={() => setAttempt((n) => n + 1)} className={btnPrimary + " mt-6 w-full"}>Thử lại</button>}
          <a href="#/thi-thu" className={(problem.retry ? btnGhost + " mt-3" : btnPrimary + " mt-6") + " w-full"}>Về trang Thi thử</a>
        </Card>
      ) : <p className="py-16 text-center text-slate-500">Đang tải kết quả…</p>}
    </Page>
  );
}
