import { useState } from "react";
import Toast from "@/features/community/components/Toast";
import { Empty, Paged, Tabs } from "@/features/community/components/ui";
import { paths, useToast } from "@/features/community/hooks";
import { matches } from "@/utils/text";
import Gate from "../components/Gate";
import MemberRow from "../components/MemberRow";
import { plain, solid } from "../components/buttons";
import { follow, followList, followProblem, unfollow } from "../services/followService";
import { member } from "../services/members";
import { isFollowing, usernameOf } from "../services/relations";
import type { CommunityUser, Db } from "../types";

type Kind = "followers" | "following";

function List({ db, me, kind, ownerId }: { db: Db; me: CommunityUser | null; kind: Kind; ownerId: string | null }) {
  const { toast, run } = useToast();
  const [query, setQuery] = useState("");
  const owner = member(db, ownerId ?? me!.id);
  if (!owner) return <Empty>Không tìm thấy thành viên này.</Empty>;
  const own = owner.id === me?.id;
  const people = followList(db, me?.id ?? null, owner.id, kind);
  const found = (people ?? []).filter((u) => matches(query, u.name, usernameOf(u)));
  const to = (k: Kind) => (k === "followers" ? paths.followers : paths.followingMembers) + (own ? "" : `?u=${owner.id}`);

  return (
    <>
      {!own && <p className="mb-2 text-sm text-slate-500">Của <a href={"#" + paths.user(owner.id)} className="font-bold text-indigo-brand">{owner.name}</a></p>}
      <Tabs<Kind> value={kind} onChange={(k) => { location.hash = to(k); }} tabs={[["followers", "Người theo dõi"], ["following", "Đang theo dõi"]]} />
      {people === null ? <Empty>Danh sách này ở chế độ riêng tư.</Empty> : (
        <>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Tìm trong danh sách" placeholder="Tìm theo tên…" className="mb-3 min-h-11 w-full rounded-full border border-line bg-white px-4 text-sm lg:min-h-9" />
          {found.length === 0 ? <Empty>{query ? "Không tìm thấy ai phù hợp." : kind === "followers" ? "Chưa có người theo dõi." : "Chưa theo dõi ai."}</Empty> : (
            <Paged key={kind + query} items={found}>{(u) => {
              const on = !!me && isFollowing(db, me.id, u.id);
              const blocked = me && !on ? followProblem(db, me.id, u.id) : null;
              return (
                <MemberRow key={u.id} user={u}>
                  {me && u.id !== me.id && !blocked && (
                    <button type="button" aria-pressed={on} onClick={() => run(() => (on ? unfollow : follow)(me, u.id), on ? "Đã bỏ theo dõi." : "Đã theo dõi.")} className={on ? plain : solid}>{on ? "Bỏ theo dõi" : "Theo dõi"}</button>
                  )}
                </MemberRow>
              );
            }}</Paged>
          )}
        </>
      )}
      <Toast toast={toast} />
    </>
  );
}

/** Followers and followed members: the signed-in member's own, or another's when the address says whose. */
export default function FollowListPage({ kind, ownerId }: { kind: Kind; ownerId: string | null }) {
  return (
    <Gate title={kind === "followers" ? "Người theo dõi" : "Thành viên đang theo dõi"} open={!!ownerId}>
      {(db, me) => <List key={kind + (ownerId ?? "")} db={db} me={me} kind={kind} ownerId={ownerId} />}
    </Gate>
  );
}
