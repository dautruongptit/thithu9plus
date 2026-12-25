import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Card, Chip, Crumbs, Icon, Page, btnPrimary } from "@/components/common";
import Room from "../Room";
import { clearDraft, loadDraft, secondsLeft, type Draft } from "../draft";
import LoginPrompt from "../LoginPrompt";
import Results from "../Results";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/routes/routeConfig";
import { ApiError, api, type ExamResult, type Session, type Subject } from "@/lib/api";

/**
 * Môn thi, thời gian và cấu trúc đề theo Quyết định 764/QĐ-BGDĐT (THPT 2025).
 * Chỉ để hiển thị: server tự áp thời gian, số câu và điểm khi tạo đề (ExamBlueprint).
 */
type ExamSubject = { code: string; name: string; minutes: number; p1: number; p2: number; p3: number };
const EXAM_SUBJECTS: ExamSubject[] = [
  { code: "TOAN", name: "Toán", minutes: 90, p1: 12, p2: 4, p3: 6 },
  { code: "VATLI", name: "Vật lí", minutes: 50, p1: 18, p2: 4, p3: 6 },
  { code: "HOA", name: "Hóa học", minutes: 50, p1: 18, p2: 4, p3: 6 },
  { code: "SINH", name: "Sinh học", minutes: 50, p1: 18, p2: 4, p3: 6 },
  { code: "ANH", name: "Ngoại ngữ (Anh)", minutes: 50, p1: 40, p2: 0, p3: 0 },
];

type Stage =
  | { s: "select" }
  | { s: "room"; session: Session; subject: string; draft: Draft | null }
  | { s: "result"; result: ExamResult };

export default function ExamPage({ Shell }: { Shell: ComponentType<{ route: string; children: ReactNode }> }) {
  const { user, loading } = useAuth();
  const [st, setSt] = useState<Stage>({ s: "select" });

  const [draft, setDraft] = useState<Draft | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
        <Select draft={draft} notice={notice} onResume={resume}
          onStart={(session, subject) => { setNotice(null); setSt({ s: "room", session, subject, draft: null }); }} />
      )}
    </Shell>
  );
}

/* ---------- State 1: selection ---------- */
type SelectProps = {
  draft: Draft | null;
  notice: string | null;
  onResume: (d: Draft) => void;
  onStart: (s: Session, subject: string) => void;
};
function Select({ draft, notice, onResume, onStart }: SelectProps) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [code, setCode] = useState<string>(() => new URLSearchParams(location.hash.split("?")[1] ?? "").get("mon") ?? "TOAN");
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const apiSubject = subjects.find((s) => s.code === code) ?? null;
  const available = apiSubject !== null;
  const official = EXAM_SUBJECTS.find((o) => o.code === code) ?? EXAM_SUBJECTS[0];
  const minutes = official.minutes;
  const questionCount = official.p1 + official.p2 + official.p3;

  useEffect(() => {
    api.questions.subjects().then(setSubjects).catch(() => setError("Không tải được danh sách môn."));
  }, []);

  const start = async () => {
    if (!apiSubject) {
      setError("Môn này chưa có ngân hàng câu hỏi.");
      return;
    }
    if (draft && !window.confirm(`Bạn đang có bài thi ${draft.subject} làm dở. Bắt đầu đề mới sẽ bỏ bài đó, bạn chắc chứ?`)) return;
    setError(null);
    setStarting(true);
    try {
      const session = await api.exams.generate({ subjectId: apiSubject.id });
      onStart(session, official.name);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Không tạo được đề thi.");
    } finally {
      setStarting(false);
    }
  };

  const structure: [string, number][] = [
    ["Phần I · Nhiều lựa chọn", official.p1],
    ["Phần II · Đúng/Sai", official.p2],
    ["Phần III · Trả lời ngắn", official.p3],
  ];

  return (
    <Page title="Thi thử Online theo môn">
      <Crumbs items={[["Trang chủ", "#/"], ["Thi thử Online"]]} />
      <h1 className="text-3xl md:text-5xl">Chọn môn & vào phòng thi thử</h1>
      <p className="mt-2 text-slate-600">Thi thử THPT Quốc gia — đề bốc ngẫu nhiên từ ngân hàng, thời gian theo quy định của Bộ GD&ĐT cho từng môn.</p>

      <a href={"#" + ROUTES.review} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold hover:bg-slate-50"><Icon n="flag" className="size-4 text-coral" />Ôn lại câu sai<Icon n="right" className="size-4" /></a>

      {notice && <p role="status" className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">{notice}</p>}
      {draft && (
        <Card className="mt-5 flex flex-col gap-3 !border-indigo-brand p-5 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="font-bold">Bài thi {draft.subject} đang làm dở</p>
            <p className="mt-0.5 text-sm text-slate-600">Còn khoảng {Math.ceil(secondsLeft(draft, Date.now()) / 60)} phút, đồng hồ vẫn đang chạy. Câu trả lời đã lưu trên máy này.</p>
          </div>
          <button type="button" onClick={() => onResume(draft)} className={btnPrimary}>Làm tiếp</button>
        </Card>
      )}

      <Card className="mt-6 space-y-5 p-5 md:p-6">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Chọn môn thi</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Môn thi">
            {EXAM_SUBJECTS.map((o) => {
              const has = subjects.some((s) => s.code === o.code);
              const active = code === o.code;
              return (
                <button key={o.code} aria-pressed={active} onClick={() => setCode(o.code)}
                  className={`min-h-11 shrink-0 rounded-full border px-5 py-2.5 text-sm font-bold transition ${active ? "border-indigo-brand bg-indigo-brand text-white" : has ? "border-line bg-white hover:border-indigo-300" : "border-dashed border-line bg-slate-50 text-slate-400 hover:border-slate-300"}`}>
                  {o.name}
                  {!has && <span className={`ml-1.5 text-[10px] font-extrabold ${active ? "text-white/80" : "text-slate-400"}`}>• Sắp có</span>}
                </button>
              );
            })}
            {subjects.length === 0 && <span className="text-sm text-slate-400">Đang tải môn…</span>}
          </div>
        </div>

        <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="flex items-center gap-3">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-ink font-mono text-xl font-extrabold text-mint">{minutes}′</span>
            <div>
              <p className="text-sm font-bold">{official.name}</p>
              <p className="text-xs text-slate-500">Thời gian làm bài: {minutes} phút (theo Bộ GD&ĐT)</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            {structure.filter(([, n]) => n > 0).map(([l, n]) => (
              <span key={l} className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-slate-600">{l}: <b className="text-ink">{n}</b> câu</span>
            ))}
          </div>
        </div>
        <p className="-mt-2 text-xs text-slate-400">Cấu trúc tham khảo theo Quyết định 764/QĐ-BGDĐT (THPT 2025); có thể thay đổi theo từng năm.</p>

        {available ? (
          <div className="rounded-2xl border border-line p-5 text-center">
            <p className="text-sm text-slate-500">Đề thi thử sẽ gồm</p>
            <p className="mt-1 text-2xl font-extrabold"><span className="text-indigo-brand">{questionCount}</span> câu · {minutes} phút</p>
            <p className="mt-1 text-xs text-slate-500">Bốc ngẫu nhiên từ ngân hàng câu hỏi môn {official.name}, chấm điểm và có lời giải chi tiết.</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line bg-slate-50 p-6 text-center">
            <p className="text-sm font-bold text-slate-600">Môn {official.name} sắp có ngân hàng câu hỏi</p>
            <p className="mt-1 text-xs text-slate-500">Ngân hàng câu hỏi đang được cập nhật.</p>
          </div>
        )}

        {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">{error}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <Chip tone="indigo">{available ? `${questionCount} câu` : "Sắp có"}</Chip>
          <Chip>{minutes} phút</Chip>
          <button onClick={start} disabled={starting || !available} className={btnPrimary + " ml-auto"}>
            <Icon n="play" className="size-4" fill />{starting ? "Đang tạo đề…" : "Bắt đầu thi"}
          </button>
        </div>
      </Card>
    </Page>
  );
}
