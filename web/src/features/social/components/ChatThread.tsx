import { useEffect, useRef, useState } from "react";
import { Card, Icon } from "@/components/common";
import { community, retryImage } from "@/features/community/api";
import { Avatar } from "@/features/community/components/MemberLine";
import Modal from "@/features/community/components/Modal";
import MoreMenu, { menuItem } from "@/features/community/components/MoreMenu";
import ReportDialog from "@/features/community/components/ReportDialog";
import { paths } from "@/features/community/hooks";
import { ago } from "@/lib/notifications";
import { ROUTES } from "@/routes/routeConfig";
import { social } from "../api";
import { MESSAGE, POLL } from "../config";
import { useData } from "../hooks";
import type { Chat, Message } from "../types";
import Composer, { type Outgoing } from "./Composer";
import { plain, type Run } from "./buttons";

const RECALLED = "Tin nhắn đã được thu hồi";
/** A message in one line, for quotes and the list of conversations. */
export const preview = (m: Message) => (m.recalled ? RECALLED : m.text || (m.image ? "Ảnh" : "Bài viết được chia sẻ"));

const small = "min-h-11 rounded-full px-3 text-xs font-bold text-slate-500 hover:bg-slate-100 lg:min-h-8";

function Bubble({ m, seen, onReply, onRecall, onDelete, open, onToggle }:
  { m: Message; seen: boolean; onReply: () => void; onRecall: () => void; onDelete: () => void; open: boolean; onToggle: () => void }) {
  return (
    <li className={`flex flex-col ${m.mine ? "items-end" : "items-start"}`}>
      <div className={`flex max-w-[85%] items-center gap-1 ${m.mine ? "flex-row-reverse" : ""}`}>
        <div className={`min-w-0 rounded-2xl px-3 py-2 text-sm ${m.recalled ? "border border-line italic text-slate-500" : m.mine ? "bg-indigo-brand text-white" : "bg-slate-100"}`}>
          {!m.recalled && m.replyTo && (
            <p className={`mb-1 line-clamp-2 border-l-2 pl-2 text-xs [overflow-wrap:anywhere] ${m.mine ? "border-white/60 text-white/80" : "border-slate-400 text-slate-500"}`}>{m.replyTo.text}</p>
          )}
          {m.recalled ? RECALLED : (
            <>
              {m.image && <img src={m.image.url} alt="Ảnh đã gửi" onError={retryImage} className="mb-1 max-h-64 max-w-full rounded-lg" />}
              {m.post && <a href={"#" + paths.question(m.post.id)} className="mb-1 block rounded-lg bg-white p-2 text-ink"><span className="block text-xs text-slate-500">Bài viết trong Cộng đồng</span><span className="block font-bold [overflow-wrap:anywhere]">{m.post.title}</span></a>}
              {m.postGone && <p className="mb-1 rounded-lg bg-white p-2 text-xs text-slate-500">Bài viết không còn xem được.</p>}
              {m.text && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</p>}
            </>
          )}
        </div>
        <button type="button" onClick={onToggle} aria-expanded={open} aria-label="Thao tác với tin nhắn" className="grid size-11 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 lg:size-8">⋯</button>
      </div>
      <p className="px-2 text-[11px] text-slate-400">{ago(m.createdAt)}{seen ? " · Đã xem" : ""}</p>
      {open && (
        <div className="flex flex-wrap gap-1">
          {!m.recalled && <button type="button" onClick={onReply} className={small}>Trả lời</button>}
          {m.mine && !m.recalled && <button type="button" onClick={onRecall} className={small}>Thu hồi</button>}
          <button type="button" onClick={onDelete} className={small + " !text-red-600"}>Xóa phía tôi</button>
        </div>
      )}
    </li>
  );
}

/** One conversation: who it is with, what was said, and the box to answer. */
export default function ChatThread({ id, run, onChanged }: { id: number; run: Run; onChanged: () => void }) {
  const [shown, setShown] = useState(MESSAGE.page);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [ask, setAsk] = useState<"block" | "hide" | "report" | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const atEnd = useRef(true);
  const { data: chat, error, reload } = useData<Chat>(`chat:${id}`, () => social.chat(id, shown), POLL.chat);
  const last = chat?.messages.at(-1)?.id;
  const incoming = chat?.messages.filter((m) => !m.mine).at(-1)?.id;
  const back = () => { location.hash = ROUTES.messages; };
  const toEnd = () => { if (list.current && atEnd.current) list.current.scrollTop = list.current.scrollHeight; };

  useEffect(() => { if (shown > MESSAGE.page) void reload(); }, [shown]);
  // newest at the bottom; only the list moves, never the page
  useEffect(toEnd, [last]);
  // what is on screen counts as read
  useEffect(() => {
    if (!chat) return;
    const read = () => { if (!document.hidden) social.read(id).then(onChanged).catch(() => {}); };
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [id, !!chat, incoming]);

  /** A change followed by a fresh look. */
  const act = (change: () => Promise<unknown>, done?: string) =>
    run(async () => { await change(); await reload(); onChanged(); }, done);

  const send = (out: Outgoing) => act(async () => {
    const image = out.image ? await community.upload(out.image.name, out.image.url) : null;
    await social.send(id, { text: out.text, fileId: image ? Number(image.id) : undefined, replyToId: out.replyToId });
    setReplyTo(null);
    atEnd.current = true;
  });

  if (!chat) {
    return (
      <Card className="p-8 text-center text-sm text-slate-500">
        {error ? <>{error}. <a href={"#" + ROUTES.messages} className="font-bold text-indigo-brand">Về danh sách</a></> : <span role="status">Đang tải…</span>}
      </Card>
    );
  }
  const other = chat.other;
  const lastSeen = chat.messages.filter((m) => m.mine && !m.recalled && m.id <= chat.seenId).at(-1)?.id;

  return (
    <Card className="flex h-[calc(100dvh-11rem)] min-h-96 flex-col overflow-hidden">
      <header className="flex items-center gap-2 border-b border-line p-2">
        <a href={"#" + ROUTES.messages} aria-label="Về danh sách tin nhắn" className="grid size-11 place-items-center rounded-full hover:bg-slate-100 md:hidden"><Icon n="left" className="size-4" /></a>
        <Avatar user={other} />
        <p className="min-w-0 flex-1">
          <a href={"#" + paths.user(other.id)} className="block truncate text-sm font-bold hover:text-indigo-brand">{other.name}</a>
          {chat.pinned && <span className="text-xs text-slate-500">Đã ghim</span>}
        </p>
        <MoreMenu label="Tùy chọn cuộc trò chuyện">
          <button type="button" onClick={() => void act(() => social.change(id, { pinned: !chat.pinned }), chat.pinned ? "Đã bỏ ghim." : "Đã ghim.")} className={menuItem}>{chat.pinned ? "Bỏ ghim" : "Ghim"}</button>
          <button type="button" onClick={() => void run(async () => { await social.change(id, { unread: true }); onChanged(); back(); })} className={menuItem}>Đánh dấu chưa đọc</button>
          <button type="button" onClick={() => setAsk("hide")} className={menuItem}>Ẩn cuộc trò chuyện</button>
          {!chat.blockedByMe && <button type="button" onClick={() => setAsk("block")} className={menuItem}>Chặn</button>}
          <button type="button" onClick={() => setAsk("report")} className={menuItem + " text-red-600"}><Icon n="flag" className="size-4" />Báo cáo</button>
        </MoreMenu>
      </header>

      {error && <p role="alert" className="border-b border-line px-3 py-1 text-xs text-red-700">{error}</p>}
      <ul ref={list} aria-label="Tin nhắn" onLoadCapture={toEnd} onScroll={(e) => { const el = e.currentTarget; atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}
        className="flex-1 space-y-2 overflow-y-auto p-3">
        {chat.hasMore && shown < MESSAGE.maxShown && <li className="text-center"><button type="button" onClick={() => { atEnd.current = false; setShown(shown + MESSAGE.page); }} className={small}>Xem tin nhắn cũ hơn</button></li>}
        {chat.messages.length === 0 && <li className="py-8 text-center text-sm text-slate-500">Chưa có tin nhắn. Hãy bắt đầu bằng một lời chào.</li>}
        {chat.messages.map((m) => (
          <Bubble key={m.id} m={m} seen={m.id === lastSeen} open={openId === m.id} onToggle={() => setOpenId(openId === m.id ? null : m.id)}
            onReply={() => { setReplyTo(m); setOpenId(null); }}
            onRecall={() => { setOpenId(null); void act(() => social.recall(m.id), "Đã thu hồi."); }}
            onDelete={() => { setOpenId(null); void act(() => social.remove(m.id), "Đã xóa ở phía bạn."); }} />
        ))}
      </ul>

      {chat.problem ? (
        <div role="status" className="border-t border-line p-4 text-center text-sm text-slate-500">
          <p>{chat.problem}</p>
          {chat.blockedByMe && <button type="button" onClick={() => void act(() => social.unblock(other.id), "Đã bỏ chặn.")} className={plain + " mt-2"}>Bỏ chặn</button>}
        </div>
      ) : (
        <>
          <Composer replyTo={replyTo && { id: replyTo.id, text: preview(replyTo) }} onCancelReply={() => setReplyTo(null)} onSend={send} />
          <p className="px-3 pb-2 text-[11px] text-slate-400">Đừng gửi mật khẩu, số điện thoại hay địa chỉ nhà cho người lạ.</p>
        </>
      )}

      {ask === "hide" && (
        <Modal title="Ẩn cuộc trò chuyện?" confirm="Ẩn" onClose={() => setAsk(null)} onConfirm={() => { setAsk(null); void run(async () => { await social.change(id, { hidden: true }); onChanged(); back(); }); }}>
          Cuộc trò chuyện sẽ hiện lại khi có tin nhắn mới.
        </Modal>
      )}
      {ask === "block" && (
        <Modal title={`Chặn ${other.name}?`} confirm="Chặn" danger onClose={() => setAsk(null)} onConfirm={() => { setAsk(null); void act(() => social.block(other.id), "Đã chặn."); }}>
          Hai bên sẽ không thấy bài viết và bình luận của nhau, không kết bạn hay nhắn tin được nữa. Tin nhắn cũ vẫn còn.
        </Modal>
      )}
      {ask === "report" && (
        <ReportDialog onClose={() => setAsk(null)} onSend={(reason, description) => { setAsk(null); void run(() => community.report("user", other.id, reason, description), "Đã gửi báo cáo."); }} />
      )}
    </Card>
  );
}
