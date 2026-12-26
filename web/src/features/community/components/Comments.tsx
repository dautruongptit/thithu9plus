import { useState } from "react";
import { Icon } from "@/components/common";
import { ago } from "@/lib/notifications";
import { community } from "../api";
import { CONFIG } from "../config";
import { paths, type Run } from "../hooks";
import type { Answer, Comment, Member } from "../types";
import CommentBox from "./CommentBox";
import { Avatar } from "./MemberLine";
import MoreMenu, { menuItem } from "./MoreMenu";

type Props = {
  answer: Answer; me: Member; locked: boolean; run: Run; onReport: (commentId: number) => void;
  /** Runs a change and shows the thread it answers with. */
  act: (change: () => Promise<Answer[]>, done?: string) => Promise<boolean>;
  /** The member pressed "Trả lời" on the answer itself. */
  writing: boolean; onWritten: () => void;
};
export const textAction = "flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs font-bold text-slate-500 hover:bg-slate-100 lg:min-h-7";

/** The replies under one answer, and the box to add to them. */
export default function Comments({ answer, me, locked, onReport, act, writing, onWritten }: Props) {
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const all = answer.comments;

  const row = (c: Comment) => (
    <div className="flex gap-2">
      <Avatar user={c.author} className="size-6 text-[10px]" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500"><a href={"#" + paths.user(c.author.id)} className="font-bold text-ink">{c.author.name}</a> · {ago(c.createdAt)}</p>
        {editing === c.id ? (
          <div className="mt-1">
            <CommentBox me={me} small initial={c.content} label="Sửa phản hồi" max={CONFIG.comment.max} autoFocus onCancel={() => setEditing(null)}
              onSend={async (t) => { if (await act(() => community.editComment(c.id, t), "Đã sửa phản hồi.")) setEditing(null); return false; }} />
          </div>
        ) : <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{c.content}</p>}
        <div className="-ml-2 flex flex-wrap items-center">
          <button type="button" aria-pressed={c.liked} aria-label={`Thích phản hồi · ${c.likeCount}`} title="Thích" disabled={c.author.id === me.id}
            onClick={() => void act(() => community.likeComment(c.id, !c.liked))} className={textAction + " disabled:opacity-50" + (c.liked ? " !text-indigo-brand" : "")}>
            <Icon n="like" className="size-3.5" fill={c.liked} />{c.likeCount || ""}
          </button>
          {!locked && <button type="button" onClick={() => setReplyTo(c.id)} className={textAction}>Trả lời</button>}
          <span className="ml-auto">
            <MoreMenu quiet label="Tùy chọn phản hồi">
              {me.id === c.author.id ? (
                <>
                  <button type="button" onClick={() => setEditing(c.id)} className={menuItem}>Sửa</button>
                  <button type="button" onClick={() => void act(() => community.removeComment(c.id), "Đã xóa phản hồi.")} className={menuItem + " text-red-600"}>Xóa</button>
                </>
              ) : <button type="button" onClick={() => onReport(c.id)} className={menuItem}>Báo cáo</button>}
            </MoreMenu>
          </span>
        </div>
        {replyTo === c.id && !locked && (
          <CommentBox me={me} small label="Viết phản hồi" max={CONFIG.comment.max} autoFocus onCancel={() => setReplyTo(null)}
            onSend={async (t) => { const ok = await act(() => community.comment(answer.id, t, c.id)); if (ok) setReplyTo(null); return ok; }} />
        )}
      </div>
    </div>
  );

  return (
    <div className="mt-2 space-y-2">
      <ul className="space-y-2">
        {all.filter((c) => !c.parentId).map((c) => (
          <li key={c.id}>
            {row(c)}
            <ul className="ml-8 mt-2 space-y-2">{all.filter((r) => r.parentId === c.id).map((r) => <li key={r.id}>{row(r)}</li>)}</ul>
          </li>
        ))}
      </ul>
      {!locked && writing && (
        <CommentBox me={me} small label="Viết phản hồi" max={CONFIG.comment.max} autoFocus onCancel={onWritten}
          onSend={async (t) => { const ok = await act(() => community.comment(answer.id, t, null)); if (ok) onWritten(); return ok; }} />
      )}
    </div>
  );
}
