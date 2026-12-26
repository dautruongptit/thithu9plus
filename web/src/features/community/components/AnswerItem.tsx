import { useState } from "react";
import { Chip, Icon, btnPrimary, btnGhost } from "@/components/common";
import { ago } from "@/lib/notifications";
import { community, uploadAll } from "../api";
import { ROLE_NAME } from "../config";
import { paths, type Run } from "../hooks";
import type { Answer, Member, Post } from "../types";
import Attachments from "./Attachments";
import Comments, { textAction } from "./Comments";
import Editor from "./Editor";
import { Avatar } from "./MemberLine";
import Modal from "./Modal";
import MoreMenu, { menuItem } from "./MoreMenu";
import RichContent from "./RichContent";

type Props = {
  post: Post; answer: Answer; me: Member; run: Run; onShare: () => void; onReport: (type: "answer" | "comment", id: number) => void;
  act: (change: () => Promise<Answer[]>, done?: string) => Promise<boolean>;
};

/** One answer, laid out like a comment under a post. */
export default function AnswerItem({ post, answer: a, me, run, onShare, onReport, act }: Props) {
  const [showReplies, setShowReplies] = useState(false);
  const [writing, setWriting] = useState(false);
  const [edit, setEdit] = useState<{ content: string; files: Answer["files"] } | null>(null);
  const [ask, setAsk] = useState<"delete" | "accept" | null>(null);
  const own = me.id === a.author.id;
  const replies = a.comments.length;
  const doAccept = () => { void act(() => community.accept(a.id, !a.accepted), a.accepted ? "Đã bỏ chấp nhận." : "Đã chấp nhận câu trả lời."); setAsk(null); };
  const save = async () => {
    const ok = await act(async () => {
      const sent = await uploadAll(edit!.content, edit!.files);
      return community.editAnswer(a.id, sent.content, sent.fileIds);
    }, "Đã sửa câu trả lời.");
    if (ok) setEdit(null);
  };

  return (
    <li data-answer className="flex gap-2">
      <Avatar user={a.author} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
            <a href={"#" + paths.user(a.author.id)} className="text-sm font-bold text-ink hover:text-indigo-brand">{a.author.name}</a>
            {a.author.role !== "student" && <span className="rounded-full bg-indigo-50 px-1.5 text-[11px] font-bold text-indigo-700">{ROLE_NAME[a.author.role]}</span>}
            <span>· {ago(a.createdAt)}{a.updatedAt !== a.createdAt ? " · đã sửa" : ""}</span>
          </p>
          <MoreMenu quiet label="Tùy chọn câu trả lời">
            {own && !post.locked && (
              <>
                <button type="button" onClick={() => setEdit({ content: a.content, files: a.files })} className={menuItem}>Sửa</button>
                <button type="button" onClick={() => setAsk("delete")} className={menuItem + " text-red-600"}>Xóa</button>
              </>
            )}
            {own ? post.locked && <p className="px-3 py-2 text-sm text-slate-500">Thảo luận đã khóa.</p>
              : <button type="button" onClick={() => onReport("answer", a.id)} className={menuItem}><Icon n="flag" className="size-4" />Báo cáo</button>}
          </MoreMenu>
        </div>
        {(a.accepted || a.verified) && (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {a.accepted && <Chip tone="mint"><Icon n="check" className="size-3" />Câu trả lời được chấp nhận</Chip>}
            {a.verified && <Chip tone="indigo"><Icon n="check" className="size-3" />Đã xác minh{a.verifiedBy ? ` bởi ${a.verifiedBy.name}` : ""}</Chip>}
          </div>
        )}
        {edit ? (
          <div className="mt-2">
            <Editor id={"sua-" + a.id} value={edit.content} onChange={(content) => setEdit((e) => e && { ...e, content })} files={edit.files} onFiles={(files) => setEdit((e) => e && { ...e, files })} />
            <div className="mt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setEdit(null)} className={btnGhost + " !py-2"}>Hủy</button>
              <button type="button" onClick={() => void save()} className={btnPrimary + " !py-2"}>Lưu</button>
            </div>
          </div>
        ) : (
          <div className="mt-1"><RichContent text={a.content} files={a.files} /><Attachments files={a.files} content={a.content} /></div>
        )}
        <div className="-ml-2 flex flex-wrap items-center">
          <button type="button" aria-pressed={a.liked} aria-label={`Thích câu trả lời · ${a.likeCount}`} disabled={own} title={own ? "Không thể tự thích" : "Thích"} onClick={() => void act(() => community.likeAnswer(a.id, !a.liked))} className={textAction + " disabled:opacity-50" + (a.liked ? " !text-indigo-brand" : "")}>
            <Icon n="like" className="size-4" fill={a.liked} />{a.likeCount || ""}
          </button>
          {!post.locked && <button type="button" onClick={() => { setShowReplies(true); setWriting(true); }} className={textAction}>Trả lời</button>}
          <button type="button" onClick={onShare} className={textAction}>Chia sẻ</button>
          {me.id === post.author.id && !post.locked && (
            <button type="button" onClick={() => (post.acceptedAnswerId && !a.accepted ? setAsk("accept") : doAccept())} className={textAction + " !text-emerald-700"}>{a.accepted ? "Bỏ chấp nhận" : "Chấp nhận"}</button>
          )}
          {me.role !== "student" && !own && <button type="button" onClick={() => void act(() => community.verify(a.id, !a.verified), a.verified ? "Đã bỏ xác minh." : "Đã xác minh câu trả lời.")} className={textAction + " !text-indigo-brand"}>{a.verified ? "Bỏ xác minh" : "Xác minh"}</button>}
        </div>
        {replies > 0 && (
          <button type="button" aria-expanded={showReplies} onClick={() => setShowReplies(!showReplies)} className={textAction + " -ml-2"}>
            <Icon n="chevron" className={"size-3.5" + (showReplies ? " rotate-180" : "")} />{showReplies ? "Ẩn phản hồi" : `Xem ${replies} phản hồi`}
          </button>
        )}
        {(showReplies || writing) && <Comments answer={a} me={me} locked={post.locked} run={run} act={act} onReport={(id) => onReport("comment", id)} writing={writing} onWritten={() => { setWriting(false); setShowReplies(true); }} />}
        {ask === "accept" && <Modal title="Đổi câu trả lời được chấp nhận?" onClose={() => setAsk(null)} onConfirm={doAccept}><p>Câu trả lời đang được chấp nhận sẽ được thay bằng câu này.</p></Modal>}
        {ask === "delete" && <Modal title="Xóa câu trả lời?" confirm="Xóa" danger onClose={() => setAsk(null)} onConfirm={() => { void act(() => community.removeAnswer(a.id), "Đã xóa câu trả lời."); setAsk(null); }}><p>Không thể hoàn tác.</p></Modal>}
      </div>
    </li>
  );
}
