import { useState } from "react";
import { Card, Icon } from "@/components/common";
import { Avatar } from "@/features/community/components/MemberLine";
import Toast from "@/features/community/components/Toast";
import { paths, useToast } from "@/features/community/hooks";
import { ago } from "@/lib/notifications";
import { ROUTES } from "@/routes/routeConfig";
import { matches } from "@/utils/text";
import ChatThread, { preview } from "../components/ChatThread";
import Gate from "../components/Gate";
import { inbox, messageProblem, openConversation } from "../services/conversationService";
import { friendList } from "../services/friendshipService";
import type { CommunityUser, Db } from "../types";

function Body({ db, me, id }: { db: Db; me: CommunityUser; id: string | null }) {
  const { toast, run } = useToast();
  const [query, setQuery] = useState("");
  const rows = inbox(db, me.id);
  const found = rows.filter((r) => matches(query, r.other.name));
  const conversation = db.conversations.find((c) => c.id === id && c.memberIds.includes(me.id));
  const friends = (friendList(db, me.id, me.id) ?? []).map((f) => f.user).filter((u) => !messageProblem(db, me.id, u.id));
  const start = (otherId: string) => {
    let next = "";
    if (run(() => { next = openConversation(me, otherId); })) location.hash = `${ROUTES.messages}/${next}`;
  };

  return (
    <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-[18rem_minmax(0,1fr)]">
      {/* on a phone the list and the conversation are separate screens */}
      <div className={`min-w-0 space-y-2 ${id ? "hidden md:block" : ""}`}>
        <label className="block text-xs font-semibold">Nhắn tin cho bạn bè
          <select value="" onChange={(e) => e.target.value && start(e.target.value)} disabled={!friends.length} className="mt-1 min-h-11 w-full rounded-lg border border-line bg-white px-2 text-sm font-normal lg:min-h-9">
            <option value="">{friends.length ? "Chọn một người bạn…" : "Chưa có bạn bè: nhắn từ hồ sơ thành viên"}</option>
            {friends.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </label>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Tìm cuộc trò chuyện" placeholder="Tìm theo tên…" className="min-h-11 w-full rounded-full border border-line bg-white px-4 text-sm lg:min-h-9" />
        <Card className="overflow-hidden">
          {found.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">{rows.length ? "Không tìm thấy cuộc trò chuyện." : <>Chưa có tin nhắn nào. <a href={"#" + paths.friends} className="font-bold text-indigo-brand">Xem bạn bè</a></>}</p>
          ) : (
            <ul aria-label="Cuộc trò chuyện" className="divide-y divide-line">
              {found.map(({ conversation: c, other, last, unread, settings }) => {
                const waiting = unread > 0 || settings.markedUnread;
                return (
                  <li key={c.id}>
                    <a href={`#${ROUTES.messages}/${c.id}`} aria-current={c.id === id ? "page" : undefined} className={`flex min-h-14 items-center gap-2 p-2 ${c.id === id ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
                      <Avatar user={other} className="size-10 text-xs" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1">
                          <span className={`truncate text-sm ${waiting ? "font-extrabold" : "font-semibold"}`}>{other.name}</span>
                          {settings.pinned && <Icon n="pin" className="size-3 shrink-0 text-slate-400" />}
                        </span>
                        <span className={`block truncate text-xs ${waiting ? "font-bold text-ink" : "text-slate-500"}`}>{last.senderId === me.id ? "Bạn: " : ""}{preview(last)}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[11px] text-slate-400">{ago(last.createdAt)}</span>
                        {waiting && <span className="inline-block min-w-5 rounded-full bg-red-600 px-1 text-center text-[11px] font-bold leading-5 text-white">{unread || "•"}<span className="sr-only"> chưa đọc</span></span>}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
      <div className={`min-w-0 ${id ? "" : "hidden md:block"}`}>
        {conversation ? <ChatThread key={conversation.id} db={db} me={me} conversation={conversation} run={run} />
          : <Card className="p-8 text-center text-sm text-slate-500">{id ? <>Không tìm thấy cuộc trò chuyện. <a href={"#" + ROUTES.messages} className="font-bold text-indigo-brand">Về danh sách</a></> : "Chọn một cuộc trò chuyện để xem."}</Card>}
      </div>
      <Toast toast={toast} />
    </div>
  );
}

export default function MessagesPage({ id }: { id: string | null }) {
  return <Gate title="Tin nhắn" wide trail={[]}>{(db, me) => <Body db={db} me={me!} id={id} />}</Gate>;
}
