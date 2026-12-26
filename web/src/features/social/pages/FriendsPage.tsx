import { useEffect, useState, type ReactNode } from "react";
import Toast from "@/features/community/components/Toast";
import Shell, { Empty, Failed, Loading, Paged, Tabs } from "@/features/community/components/ui";
import { paths, useMe, useToast, type Run } from "@/features/community/hooks";
import { ago } from "@/lib/notifications";
import { matches } from "@/utils/text";
import { social } from "../api";
import FriendButton from "../components/FriendButton";
import MemberRow from "../components/MemberRow";
import MessageButton from "../components/MessageButton";
import { POLL } from "../config";
import { useData } from "../hooks";
import { socialPaths } from "../paths";
import type { Person, RelationState, Requests } from "../types";

export type FriendsTab = "friends" | "requests" | "suggestions" | "find";
type Sort = "recent" | "name";

const ADDRESS: Record<FriendsTab, string> = { friends: paths.friends, requests: paths.friendRequests, suggestions: paths.suggestions, find: paths.findFriends };
const box = "min-h-11 min-w-0 rounded-full border border-line bg-white px-4 text-sm lg:min-h-9";
const common = (n: number) => (n ? `${n} bạn chung` : undefined);

/** A server answer, or what stands in its place while there is none. */
function Answer<T>({ from, children }: { from: { data: T | null; error: string | null; reload: () => unknown }; children: (data: T) => ReactNode }) {
  if (from.data) return <>{children(from.data)}</>;
  return from.error ? <Failed message={from.error} retry={() => void from.reload()} /> : <Loading />;
}

function Friends({ ownerId, mine, run }: { ownerId: number; mine: boolean; run: Run }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const list = useData<Person[]>(`friends:${ownerId}`, () => social.friends(ownerId));
  const me = useMe()!;
  return (
    <Answer from={list}>{(all) => {
      const found = all.filter((f) => matches(query, f.member.name)).sort((a, b) =>
        sort === "name" ? a.member.name.localeCompare(b.member.name, "vi") : (b.since ?? "").localeCompare(a.since ?? ""));
      return (
        <>
          <div className="mb-3 flex flex-wrap gap-2">
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Tìm bạn bè" placeholder="Tìm theo tên…" className={box + " flex-1 basis-48"} />
            <label className="flex items-center gap-1 text-xs font-semibold">Sắp xếp
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="min-h-11 rounded-lg border border-line bg-white px-2 text-sm font-normal lg:min-h-9">
                <option value="recent">Mới kết bạn</option><option value="name">Theo tên</option>
              </select>
            </label>
          </div>
          {found.length === 0 ? <Empty>{query ? "Không tìm thấy ai phù hợp." : "Chưa có bạn bè."}</Empty> : (
            <Paged key={query + sort} items={found}>{({ member, mutualCount }) => (
              <MemberRow key={member.id} member={member} note={member.id === me.id ? undefined : common(mutualCount)}>
                {mine && <><MessageButton userId={member.id} run={run} /><FriendButton member={member} state="friends" run={run} onChange={() => void list.reload()} /></>}
              </MemberRow>
            )}</Paged>
          )}
        </>
      );
    }}</Answer>
  );
}

function RequestList({ items, state, verb, run, onChange }: { items: Person[]; state: RelationState; verb: string; run: Run; onChange: () => void }) {
  return (
    <Paged items={items}>{({ member, since, mutualCount }) => (
      <MemberRow key={member.id} member={member} note={[since && `${verb} ${ago(since).toLowerCase()}`, common(mutualCount)].filter(Boolean).join(" · ")}>
        <FriendButton member={member} state={state} run={run} onChange={onChange} />
      </MemberRow>
    )}</Paged>
  );
}

/** Members not yet friends: what the buttons say follows what was just done. */
function People({ items, run }: { items: Person[]; run: Run }) {
  const [changed, setChanged] = useState<Record<number, RelationState>>({});
  return (
    <Paged items={items}>{({ member, mutualCount, state }) => (
      <MemberRow key={member.id} member={member} note={common(mutualCount)}>
        <FriendButton member={member} state={changed[member.id] ?? state ?? "none"} run={run} onChange={(r) => setChanged((all) => ({ ...all, [member.id]: r.state }))} />
        <MessageButton userId={member.id} run={run} />
      </MemberRow>
    )}</Paged>
  );
}

function Suggestions({ run }: { run: Run }) {
  const list = useData<Person[]>("suggestions", () => social.suggestions());
  return <Answer from={list}>{(people) => (people.length === 0 ? <Empty>Chưa có gợi ý nào.</Empty> : <People items={people} run={run} />)}</Answer>;
}

function Find({ run }: { run: Run }) {
  const [typed, setTyped] = useState("");
  const [words, setWords] = useState("");
  useEffect(() => { const t = setTimeout(() => setWords(typed.trim()), 300); return () => clearTimeout(t); }, [typed]);
  const list = useData<Person[]>(`find:${words}`, () => (words.length < 2 ? Promise.resolve([]) : social.search(words)));
  return (
    <>
      <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={50} aria-label="Tìm thành viên" placeholder="Nhập tên thành viên, ít nhất 2 chữ…" className={box + " mb-3 w-full"} />
      {words.length >= 2 && <Answer from={list}>{(people) => (people.length === 0 ? <Empty>Không tìm thấy ai phù hợp.</Empty> : <People key={words} items={people} run={run} />)}</Answer>}
    </>
  );
}

export default function FriendsPage({ tab, ownerId }: { tab: FriendsTab; ownerId: number | null }) {
  const me = useMe()!;
  const { toast, run } = useToast();
  const requests = useData<Requests>("requests", () => social.requests(), POLL.inbox);
  const waiting = requests.data?.received.length ?? 0;

  // someone else's page shows their friends only: requests and suggestions are private
  if (ownerId && ownerId !== me.id) {
    return (
      <Shell title="Bạn bè">
        <p className="mb-2 text-sm"><a href={"#" + paths.user(ownerId)} className="font-bold text-indigo-brand">Về trang thành viên</a></p>
        <Friends ownerId={ownerId} mine={false} run={run} />
        <Toast toast={toast} />
      </Shell>
    );
  }
  return (
    <Shell title="Bạn bè">
      <Tabs<FriendsTab> value={tab} onChange={(k) => { location.hash = ADDRESS[k]; }}
        tabs={[["friends", "Bạn bè"], ["requests", waiting ? `Lời mời (${waiting})` : "Lời mời"], ["suggestions", "Gợi ý"], ["find", "Tìm bạn"]]} />
      {tab === "friends" && <Friends ownerId={me.id} mine run={run} />}
      {tab === "requests" && (
        <Answer from={requests}>{({ received, sent }) => (
          <>
            <h2 className="mb-2 text-sm">Lời mời đã nhận ({received.length})</h2>
            {received.length ? <RequestList items={received} state="received" verb="Gửi" run={run} onChange={() => void requests.reload()} /> : <Empty>Không có lời mời nào đang chờ.</Empty>}
            <h2 className="mb-2 mt-5 text-sm">Lời mời đã gửi ({sent.length})</h2>
            {sent.length ? <RequestList items={sent} state="sent" verb="Đã gửi" run={run} onChange={() => void requests.reload()} /> : <Empty>Bạn chưa gửi lời mời nào.</Empty>}
          </>
        )}</Answer>
      )}
      {tab === "suggestions" && <Suggestions run={run} />}
      {tab === "find" && <Find run={run} />}
      <a href={"#" + socialPaths.blocked} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-indigo-brand hover:underline">Danh sách đã chặn</a>
      <Toast toast={toast} />
    </Shell>
  );
}
