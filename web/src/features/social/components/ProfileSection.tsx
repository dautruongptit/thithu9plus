import { useEffect } from "react";
import Toast from "@/features/community/components/Toast";
import { useToast } from "@/features/community/hooks";
import type { Member } from "@/features/community/types";
import { useAuth } from "@/lib/auth";
import { useDb } from "../mocks/store";
import { unblock } from "../services/blockService";
import { ensureMember, ensureOther, idFor, member } from "../services/members";
import { isBlocked, membersOf, mutualFriends } from "../services/relations";
import ProfileActions from "./ProfileActions";
import { plain } from "./buttons";

/** Friendship, messages and blocking on a real member's page, while they are still a preview. */
export default function ProfileSection({ member: person }: { member: Member }) {
  const { user } = useAuth();
  const db = useDb();
  const { toast, run } = useToast();
  useEffect(() => { if (db && user) { ensureMember(user); ensureOther(person); } }, [!!db, user?.id, person.id]);
  const me = db && user ? member(db, idFor(user.id)) : undefined;
  const other = db ? member(db, idFor(person.id)) : undefined;
  if (!db || !me || !other) return null;

  const mutual = membersOf(db, mutualFriends(db, me.id, other.id));
  return (
    <>
      {isBlocked(db, me.id, other.id) ? (
        <div className="mt-3 text-sm">
          <p>Bạn đã chặn <b>{other.name}</b>.</p>
          <button type="button" onClick={() => run(() => unblock(me, other.id), "Đã bỏ chặn.")} className={plain + " mt-2"}>Bỏ chặn</button>
        </div>
      ) : (
        <>
          {mutual.length > 0 && <p className="mt-2 text-xs text-slate-500">{mutual.length} bạn chung: {mutual.slice(0, 3).map((u) => u.name).join(", ")}{mutual.length > 3 ? "…" : ""}</p>}
          <ProfileActions db={db} me={me} user={other} run={run} />
        </>
      )}
      <Toast toast={toast} />
    </>
  );
}
