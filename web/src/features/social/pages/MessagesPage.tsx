import { useState } from "react";
import { Card, Icon } from "@/components/common";
import { Avatar } from "@/features/community/components/MemberLine";
import Toast from "@/features/community/components/Toast";
import Shell, { Failed, Loading } from "@/features/community/components/ui";
import { paths, useToast } from "@/features/community/hooks";
import { ago } from "@/lib/notifications";
import { ROUTES } from "@/routes/routeConfig";
import { matches } from "@/utils/text";
import { social } from "../api";
import ChatThread, { preview } from "../components/ChatThread";
import { POLL } from "../config";
import { useData } from "../hooks";
import type { Conversation, Person } from "../types";

export default function MessagesPage({ id }: { id: number | null }) {
  const { toast, run } = useToast();
  const [query, setQuery] = useState("");
  const inbox = useData<Conversation[]>("inbox", () => social.conversations(), POLL.inbox);
  const friends = useData<Person[]>("friends", () => social.friends());
  const rows = inbox.data ?? [];
  const found = rows.filter((r) => matches(query, r.other.name));
  const searching = !!query.trim();
  // friends not written to yet turn up when searched for, so the box also starts a conversation
  const unmet = searching ? (friends.data ?? []).filter(({ member }) => matches(query, member.name) && !rows.some((r) => r.other.id === member.id)) : [];
  const start = (userId: number) => void run(async () => {
    const opened = await social.open(userId);
    location.hash = `${ROUTES.messages}/${opened.id}`;
  });

  return (
    <Shell title="Tin nhắn" wide trail={[]}>
      <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-[18rem_minmax(0,1fr)]">
        {/* on a phone the list and the conversation are separate screens */}
        <div className={`min-w-0 space-y-2 ${id ? "hidden md:block" : ""}`}>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Tìm bạn bè hoặc cuộc trò chuyện" placeholder="Tìm theo tên…" className="min-h-11 w-full rounded-full border border-line bg-white px-4 text-sm lg:min-h-9" />
          {!inbox.data ? (inbox.error ? <Failed message={inbox.error} retry={() => void inbox.reload()} /> : <Loading />) : (
            <Card className="overflow-hidden">
              {found.length === 0 && unmet.length === 0 ? (
                <p className="p-4 text-sm text-slate-500">
                  {searching ? "Không tìm thấy trong bạn bè và tin nhắn. " : friends.data?.length ? "Chưa có tin nhắn nào. Gõ tên một người bạn vào ô tìm kiếm để bắt đầu." : "Chưa có tin nhắn nào. "}
                  {(searching || !friends.data?.length) && <a href={"#" + paths.findFriends} className="font-bold text-indigo-brand">Tìm bạn</a>}
                </p>
              ) : (
                <ul aria-label="Cuộc trò chuyện" className="divide-y divide-line">
                  {found.map(({ id: talk, other, last, unread, pinned, markedUnread }) => {
                    const waiting = unread > 0 || markedUnread;
                    return (
                      <li key={talk}>
                        <a href={`#${ROUTES.messages}/${talk}`} aria-current={talk === id ? "page" : undefined} className={`flex min-h-14 items-center gap-2 p-2 ${talk === id ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
                          <Avatar user={other} className="size-10 text-xs" />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1">
                              <span className={`truncate text-sm ${waiting ? "font-extrabold" : "font-semibold"}`}>{other.name}</span>
                              {pinned && <Icon n="pin" className="size-3 shrink-0 text-slate-400" />}
                            </span>
                            <span className={`block truncate text-xs ${waiting ? "font-bold text-ink" : "text-slate-500"}`}>{last.mine ? "Bạn: " : ""}{preview(last)}</span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-[11px] text-slate-400">{ago(last.createdAt)}</span>
                            {waiting && <span className="inline-block min-w-5 rounded-full bg-red-600 px-1 text-center text-[11px] font-bold leading-5 text-white">{unread || "•"}<span className="sr-only"> chưa đọc</span></span>}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                  {unmet.map(({ member }) => (
                    <li key={"friend" + member.id}>
                      <button type="button" onClick={() => start(member.id)} className="flex min-h-14 w-full items-center gap-2 p-2 text-left hover:bg-slate-50">
                        <Avatar user={member} className="size-10 text-xs" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{member.name}</span>
                          <span className="block truncate text-xs text-slate-500">Bạn bè · chưa nhắn tin</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
        <div className={`min-w-0 ${id ? "" : "hidden md:block"}`}>
          {id ? <ChatThread key={id} id={id} run={run} onChanged={() => void inbox.reload()} />
            : <Card className="p-8 text-center text-sm text-slate-500">Chọn một cuộc trò chuyện để xem.</Card>}
        </div>
      </div>
      <Toast toast={toast} />
    </Shell>
  );
}
