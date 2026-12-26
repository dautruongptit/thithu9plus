import { useEffect, useState } from "react";
import { btnPrimary } from "@/components/common";
import { community, messageOf, uploadAll } from "../api";
import { CONFIG } from "../config";
import { useMe, type Run } from "../hooks";
import type { Answer, Attachment, Post, TargetType } from "../types";
import AnswerItem from "./AnswerItem";
import CommentBox from "./CommentBox";
import Editor from "./Editor";
import ReportDialog from "./ReportDialog";

type Sort = "best" | "new" | "liked";
const SORTS: [Sort, string][] = [["best", "Phù hợp nhất"], ["new", "Mới nhất"], ["liked", "Nhiều lượt thích"]];

function sorted(answers: Answer[], sort: Sort) {
  const newer = (a: Answer, b: Answer) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id;
  const score = (a: Answer) => (a.accepted ? 1000000 : 0) + (a.verified ? 500000 : 0) + a.likeCount;
  return [...answers].sort(sort === "new" ? newer : sort === "liked" ? (a, b) => b.likeCount - a.likeCount || newer(a, b) : (a, b) => score(b) - score(a) || newer(a, b));
}

type Props = {
  post: Post; run: Run; onShare: () => void;
  /** The number of answers changed, or the accepted one did. */
  onChange: (values: Partial<Post>) => void;
  /** Under a post in a list: fewer answers at first, and no full editor. */
  inline?: boolean;
};

/** What opens under a post: the answers as comments, and the box to add one. */
export default function Thread({ post, run, onShare, onChange, inline = false }: Props) {
  const me = useMe()!;
  const step = inline ? 3 : CONFIG.pageSize;
  const [answers, setAnswers] = useState<Answer[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("best");
  const [shown, setShown] = useState(step);
  const [full, setFull] = useState(false);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Attachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [reporting, setReporting] = useState<{ type: TargetType; id: number } | null>(null);
  const id = inline ? `traloi-${post.id}` : "traloi";
  const Heading = inline ? "h3" : "h2";

  const show = (list: Answer[]) => {
    setAnswers(list);
    setFailed(null);
    onChange({ answerCount: list.length, acceptedAnswerId: list.find((a) => a.accepted)?.id ?? null });
  };
  const load = () => community.answers(post.id).then(show).catch((e) => setFailed(messageOf(e)));
  useEffect(() => { void load(); }, [post.id]);
  /** Runs a change that answers with the new thread. */
  const act = (change: () => Promise<Answer[]>, done?: string) => run(async () => show(await change()), done);

  const send = async (content: string, attachments: Attachment[]) => {
    const ok = await act(async () => {
      const sent = await uploadAll(content, attachments);
      return community.answer(post.id, sent.content, sent.fileIds);
    }, "Đã gửi câu trả lời.");
    if (ok) setSort("new");
    return ok;
  };

  const list = answers ? sorted(answers, sort) : [];
  return (
    <section aria-label="Trao đổi" className="border-t border-line pt-2">
      <Heading className="sr-only">Câu trả lời ({list.length})</Heading>
      {!answers && (failed
        ? <p role="alert" className="py-2 text-sm text-red-700">{failed} <button type="button" onClick={() => void load()} className="min-h-11 font-bold text-indigo-brand">Thử lại</button></p>
        : <p role="status" className="py-2 text-sm text-slate-500">Đang tải…</p>)}
      {list.length > 1 && (
        <select value={sort} onChange={(e) => { setSort(e.target.value as Sort); setShown(step); }} aria-label="Sắp xếp câu trả lời" className="-ml-1 min-h-11 rounded-lg bg-transparent text-sm font-bold text-slate-600 [field-sizing:content] lg:min-h-8">
          {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      )}
      {list.length > 0 && (
        <ul aria-label="Câu trả lời" className="mt-1 space-y-3">
          {list.slice(0, shown).map((a) => <AnswerItem key={a.id} post={post} answer={a} me={me} run={run} act={act} onShare={onShare} onReport={(type, target) => setReporting({ type, id: target })} />)}
        </ul>
      )}
      {list.length > shown && (
        <button type="button" onClick={() => setShown(shown + step)} className="min-h-11 text-sm font-bold text-slate-600 hover:underline">Xem thêm câu trả lời ({list.length - shown})</button>
      )}

      <div className="mt-3">
        {post.locked ? <p className="text-sm text-slate-500">Thảo luận đã bị quản trị viên khóa.</p>
          : full ? (
            <div>
              <label htmlFor={id} className="sr-only">Nội dung trả lời</label>
              <Editor id={id} value={text} onChange={setText} files={files} onFiles={setFiles} rows={6} placeholder="Giải thích từng bước để bạn ấy hiểu…" />
              <div className="mt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setFull(false)} className="min-h-11 px-3 text-sm font-bold text-slate-500">Thu gọn</button>
                <button type="button" disabled={busy} onClick={async () => { setBusy(true); if (await send(text, files)) { setText(""); setFiles([]); setFull(false); } setBusy(false); }} className={btnPrimary + " disabled:opacity-50"}>Gửi câu trả lời</button>
              </div>
            </div>
          ) : (
            <CommentBox me={me} id={id} label="Viết câu trả lời công khai" max={CONFIG.answer.max} images onSend={send}>
              {!inline && <button type="button" onClick={() => setFull(true)} className="min-h-11 px-2 text-xs font-bold text-indigo-brand lg:min-h-8">Soạn đầy đủ</button>}
            </CommentBox>
          )}
      </div>
      {reporting && <ReportDialog onClose={() => setReporting(null)} onSend={(reason, description) => { void run(() => community.report(reporting.type, reporting.id, reason, description), "Đã gửi báo cáo."); setReporting(null); }} />}
    </section>
  );
}
