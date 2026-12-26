import { useEffect, useRef, useState } from "react";
import { Card, Icon } from "@/components/common";
import { Avatar } from "@/features/community/components/MemberLine";
import Modal from "@/features/community/components/Modal";
import ReportDialog from "@/features/community/components/ReportDialog";
import MoreMenu, { menuItem } from "@/features/community/components/MoreMenu";
import { paths } from "@/features/community/hooks";
import { ago } from "@/lib/notifications";
import { ROUTES } from "@/routes/routeConfig";
import { block } from "../services/blockService";
import { hideConversation, markConversationRead, markUnread, messageProblem, messagesFor, otherOf, setPinned, settingsOf } from "../services/conversationService";
import { MESSAGE } from "../config";
import { deleteForMe, recall, send } from "../services/messageService";
import { isBlocked } from "../services/relations";
import { reportMember } from "../services/report";
import type { CommunityUser, Conversation, Db, Message } from "../types";
import Composer from "./Composer";
import type { Run } from "./buttons";

const RECALLED = "Tin nhắn đã được thu hồi";
/** A message in one line, for quotes and the list of conversations. */
export const preview = (m: Message) => (m.recalled ? RECALLED : m.text || (m.image ? "Ảnh" : "Bài viết được chia sẻ"));

const small = "min-h-11 rounded-full px-3 text-xs font-bold text-slate-500 hover:bg-slate-100 lg:min-h-8";

function Bubble({ db, me, m, quoted, onReply, run, open, onToggle }:
  { db: Db; me: CommunityUser; m: Message; quoted: Message | undefined; onReply: () => void; run: Run; open: boolean; onToggle: () => void }) {
  const mine = m.senderId === me.id;
  return (
    <li className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
      <div className={`flex max-w-[85%] items-center gap-1 ${mine ? "flex-row-reverse" : ""}`}>
        <div className={`min-w-0 rounded-2xl px-3 py-2 text-sm ${m.recalled ? "border border-line italic text-slate-500" : mine ? "bg-indigo-brand text-white" : "bg-slate-100"}`}>
          {!m.recalled && m.replyToId && (
            <p className={`mb-1 line-clamp-2 border-l-2 pl-2 text-xs [overflow-wrap:anywhere] ${mine ? "border-white/60 text-white/80" : "border-slate-400 text-slate-500"}`}>{quoted ? preview(quoted) : "Tin nhắn đã xóa"}</p>
          )}
          {m.recalled ? RECALLED : (
            <>
              {m.image && <img src={m.image.url} alt="Ảnh đã gửi" className="mb-1 max-h-64 max-w-full rounded-lg" />}
              {m.question && <a href={"#" + paths.question(m.question.id)} className="mb-1 block rounded-lg bg-white p-2 text-ink"><span className="block text-xs text-slate-500">Bài viết trong Cộng đồng</span><span className="block font-bold [overflow-wrap:anywhere]">{m.question.title}</span></a>}
              {m.text && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</p>}
            </>
          )}
        </div>
        <button type="button" onClick={onToggle} aria-expanded={open} aria-label="Thao tác với tin nhắn" className="grid size-11 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 lg:size-8">⋯</button>
      </div>
      <p className="px-2 text-[11px] text-slate-400">{ago(m.createdAt)}</p>
      {open && (
        <div className="flex flex-wrap gap-1">
          {!m.recalled && <button type="button" onClick={() => { onReply(); onToggle(); }} className={small}>Trả lời</button>}
          {mine && !m.recalled && <button type="button" onClick={() => { run(() => recall(me, m.id), "Đã thu hồi."); onToggle(); }} className={small}>Thu hồi</button>}
          <button type="button" onClick={() => { run(() => deleteForMe(me, m.id), "Đã xóa ở phía bạn."); onToggle(); }} className={small + " !text-red-600"}>Xóa phía tôi</button>
        </div>
      )}
    </li>
  );
}

/** One conversation: who it is with, what was said, and the box to answer. */
export default function ChatThread({ db, me, conversation, run }: { db: Db; me: CommunityUser; conversation: Conversation; run: Run }) {
  const [shown, setShown] = useState(MESSAGE.page);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [ask, setAsk] = useState<"block" | "hide" | "report" | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const otherId = otherOf(conversation, me.id);
  const other = db.users.find((u) => u.id === otherId);
  const messages = messagesFor(db, me.id, conversation.id);
  const last = messages.at(-1)?.id;
  const problem = messageProblem(db, me.id, otherId);
  const pinned = settingsOf(db, conversation.id, me.id).pinned;
  const back = () => { location.hash = ROUTES.messages; };

  useEffect(() => { markConversationRead(me, conversation.id); }, [conversation.id, last]);
  // newest at the bottom; only the list moves, never the page
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [conversation.id, last]);

  return (
    <Card className="flex h-[calc(100dvh-11rem)] min-h-96 flex-col overflow-hidden">
      <header className="flex items-center gap-2 border-b border-line p-2">
        <a href={"#" + ROUTES.messages} aria-label="Về danh sách tin nhắn" className="grid size-11 place-items-center rounded-full hover:bg-slate-100 md:hidden"><Icon n="left" className="size-4" /></a>
        <Avatar user={other} />
        <p className="min-w-0 flex-1">
          {other ? <a href={"#" + paths.user(other.id)} className="block truncate text-sm font-bold hover:text-indigo-brand">{other.name}</a> : <b className="text-sm">Thành viên</b>}
          {pinned && <span className="text-xs text-slate-500">Đã ghim</span>}
        </p>
        <MoreMenu label="Tùy chọn cuộc trò chuyện">
          <button type="button" onClick={() => run(() => setPinned(me, conversation.id, !pinned), pinned ? "Đã bỏ ghim." : "Đã ghim.")} className={menuItem}>{pinned ? "Bỏ ghim" : "Ghim"}</button>
          <button type="button" onClick={() => { if (run(() => markUnread(me, conversation.id))) back(); }} className={menuItem}>Đánh dấu chưa đọc</button>
          <button type="button" onClick={() => setAsk("hide")} className={menuItem}>Ẩn cuộc trò chuyện</button>
          {!isBlocked(db, me.id, otherId) && <button type="button" onClick={() => setAsk("block")} className={menuItem}>Chặn</button>}
          <button type="button" onClick={() => setAsk("report")} className={menuItem + " text-red-600"}><Icon n="flag" className="size-4" />Báo cáo</button>
        </MoreMenu>
      </header>

      <ul ref={list} aria-label="Tin nhắn" className="flex-1 space-y-2 overflow-y-auto p-3">
        {messages.length > shown && <li className="text-center"><button type="button" onClick={() => setShown(shown + MESSAGE.page)} className={small}>Xem tin nhắn cũ hơn</button></li>}
        {messages.length === 0 && <li className="py-8 text-center text-sm text-slate-500">Chưa có tin nhắn. Hãy bắt đầu bằng một lời chào.</li>}
        {messages.slice(-shown).map((m) => (
          <Bubble key={m.id} db={db} me={me} m={m} run={run} quoted={messages.find((x) => x.id === m.replyToId)} onReply={() => setReplyTo(m)}
            open={openId === m.id} onToggle={() => setOpenId(openId === m.id ? null : m.id)} />
        ))}
      </ul>

      {problem ? <p role="status" className="border-t border-line p-4 text-center text-sm text-slate-500">{problem}</p> : (
        <>
          <Composer replyTo={replyTo && { id: replyTo.id, text: preview(replyTo) }} onCancelReply={() => setReplyTo(null)}
            onSend={(out) => { const ok = run(() => send(me, conversation.id, out)); if (ok) setReplyTo(null); return ok; }} />
          <p className="px-3 pb-2 text-[11px] text-slate-400">Bản xem thử: tin nhắn chỉ nằm trong trình duyệt này. Đừng gửi mật khẩu, số điện thoại hay địa chỉ nhà.</p>
        </>
      )}

      {ask === "hide" && (
        <Modal title="Ẩn cuộc trò chuyện?" confirm="Ẩn" onClose={() => setAsk(null)} onConfirm={() => { setAsk(null); if (run(() => hideConversation(me, conversation.id))) back(); }}>
          Cuộc trò chuyện sẽ hiện lại khi có tin nhắn mới.
        </Modal>
      )}
      {ask === "block" && other && (
        <Modal title={`Chặn ${other.name}?`} confirm="Chặn" danger onClose={() => setAsk(null)} onConfirm={() => { setAsk(null); run(() => block(me, other.id), "Đã chặn."); }}>
          Hai bên sẽ không nhắn tin hay kết bạn được nữa. Tin nhắn cũ vẫn còn.
        </Modal>
      )}
      {ask === "report" && other && (
        <ReportDialog onClose={() => setAsk(null)} onSend={(reason, description) => { void run(() => reportMember(other.id, reason, description), "Đã gửi báo cáo."); setAsk(null); }} />
      )}
    </Card>
  );
}
