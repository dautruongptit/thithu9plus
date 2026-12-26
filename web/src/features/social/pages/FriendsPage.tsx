import { useState } from "react";
import Toast from "@/features/community/components/Toast";
import { Empty, Paged, Tabs } from "@/features/community/components/ui";
import { paths, useToast } from "@/features/community/hooks";
import { ago } from "@/lib/notifications";
import { matches } from "@/utils/text";
import FriendButton from "../components/FriendButton";
import Gate from "../components/Gate";
import MemberRow from "../components/MemberRow";
import MessageButton from "../components/MessageButton";
import type { Run } from "../components/buttons";
import { friendList, requestsFrom, requestsTo, suggestions } from "../services/friendshipService";
import { member } from "../services/members";
import { mutualFriends, usernameOf } from "../services/relations";
import type { CommunityUser, Db } from "../types";

export type FriendsTab = "friends" | "requests" | "suggestions";
type Sort = "recent" | "name";

const ADDRESS: Record<FriendsTab, string> = { friends: paths.friends, requests: paths.friendRequests, suggestions: paths.suggestions };

function Friends({ db, me, owner, run }: { db: Db; me: CommunityUser | null; owner: CommunityUser; run: Run }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const all = friendList(db, me?.id ?? null, owner.id);
  if (all === null) return <Empty>Danh sách bạn bè này ở chế độ riêng tư.</Empty>;
  const found = all.filter((f) => matches(query, f.user.name, usernameOf(f.user))).sort((a, b) =>
    sort === "name" ? a.user.name.localeCompare(b.user.name, "vi") : b.since.localeCompare(a.since));
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Tìm bạn bè" placeholder="Tìm theo tên…" className="min-h-11 min-w-0 flex-1 basis-48 rounded-full border border-line bg-white px-4 text-sm lg:min-h-9" />
        <label className="flex items-center gap-1 text-xs font-semibold">Sắp xếp
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="min-h-11 rounded-lg border border-line bg-white px-2 text-sm font-normal lg:min-h-9">
            <option value="recent">Mới kết bạn</option><option value="name">Theo tên</option>
          </select>
        </label>
      </div>
      {found.length === 0 ? <Empty>{query ? "Không tìm thấy ai phù hợp." : "Chưa có bạn bè."}</Empty> : (
        <Paged key={query + sort} items={found}>{({ user }) => (
          <MemberRow key={user.id} user={user} note={me && user.id !== me.id && mutualFriends(db, me.id, user.id).length ? `${mutualFriends(db, me.id, user.id).length} bạn chung` : undefined}>
            {me?.id === owner.id && <MessageButton db={db} me={me} user={user} run={run} />}
            <FriendButton db={db} me={me} user={user} run={run} />
          </MemberRow>
        )}</Paged>
      )}
    </>
  );
}

function Requests({ db, me, run }: { db: Db; me: CommunityUser; run: Run }) {
  const received = requestsTo(db, me.id), sent = requestsFrom(db, me.id);
  const list = (items: typeof received, verb: string) => (
    <Paged items={items}>{({ user, at }) => (
      <MemberRow key={user.id} user={user} note={`${verb} ${ago(at).toLowerCase()}`}><FriendButton db={db} me={me} user={user} run={run} /></MemberRow>
    )}</Paged>
  );
  return (
    <>
      <h2 className="mb-2 text-sm">Lời mời đã nhận ({received.length})</h2>
      {received.length ? list(received, "Gửi") : <Empty>Không có lời mời nào đang chờ.</Empty>}
      <h2 className="mb-2 mt-5 text-sm">Lời mời đã gửi ({sent.length})</h2>
      {sent.length ? list(sent, "Đã gửi") : <Empty>Bạn chưa gửi lời mời nào.</Empty>}
    </>
  );
}

function Body({ db, me, tab, ownerId }: { db: Db; me: CommunityUser | null; tab: FriendsTab; ownerId: string | null }) {
  const { toast, run } = useToast();
  const owner = member(db, ownerId ?? me!.id);
  if (!owner) return <Empty>Không tìm thấy thành viên này.</Empty>;
  // someone else's page shows their friends only: requests and suggestions are private
  if (ownerId && ownerId !== me?.id) {
    return (
      <>
        <p className="mb-2 text-sm text-slate-500">Bạn bè của <a href={"#" + paths.user(owner.id)} className="font-bold text-indigo-brand">{owner.name}</a></p>
        <Friends db={db} me={me} owner={owner} run={run} />
        <Toast toast={toast} />
      </>
    );
  }
  const waiting = requestsTo(db, owner.id).length;
  const offered = tab === "suggestions" ? suggestions(db, owner) : [];
  return (
    <>
      <Tabs<FriendsTab> value={tab} onChange={(k) => { location.hash = ADDRESS[k]; }}
        tabs={[["friends", "Bạn bè"], ["requests", waiting ? `Lời mời (${waiting})` : "Lời mời"], ["suggestions", "Gợi ý"]]} />
      {tab === "friends" && <Friends db={db} me={owner} owner={owner} run={run} />}
      {tab === "requests" && <Requests db={db} me={owner} run={run} />}
      {tab === "suggestions" && (offered.length === 0 ? <Empty>Chưa có gợi ý nào.</Empty> : (
        <Paged items={offered}>{({ user, why }) => (
          <MemberRow key={user.id} user={user} note={why}><FriendButton db={db} me={owner} user={user} run={run} /></MemberRow>
        )}</Paged>
      ))}
      <p className="mt-4 text-xs text-slate-500">Bản xem thử: bạn bè và lời mời chỉ nằm trong trình duyệt này.</p>
      <Toast toast={toast} />
    </>
  );
}

export default function FriendsPage({ tab, ownerId }: { tab: FriendsTab; ownerId: string | null }) {
  return (
    <Gate title="Bạn bè" open={!!ownerId}>
      {(db, me) => <Body db={db} me={me} tab={tab} ownerId={ownerId} />}
    </Gate>
  );
}
