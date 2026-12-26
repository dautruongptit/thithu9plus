import Toast from "@/features/community/components/Toast";
import { useToast } from "@/features/community/hooks";
import type { Member } from "@/features/community/types";
import { social } from "../api";
import { useData } from "../hooks";
import type { Relation } from "../types";
import ProfileActions from "./ProfileActions";
import { plain } from "./buttons";

/** Friendship, messages and blocking on a member's page. `onBlockChange` reloads what the page shows of them. */
export default function ProfileSection({ member, onBlockChange }: { member: Member; onBlockChange: () => void }) {
  const { toast, run } = useToast();
  const { data: relation, error, reload } = useData<Relation>(`relation:${member.id}`, () => social.relation(member.id));
  const changed = (next: Relation) => {
    const blockChanged = (next.state === "blocked") !== (relation?.state === "blocked");
    void reload();
    if (blockChanged) onBlockChange();
  };

  if (!relation) return error ? <p role="alert" className="mt-3 text-xs text-red-700">{error}</p> : null;
  return (
    <>
      {relation.state === "blocked" ? (
        <div className="mt-3 text-sm">
          <p>Bạn đã chặn <b>{member.name}</b>.</p>
          {relation.blockedByMe && <button type="button" onClick={() => void run(async () => changed(await social.unblock(member.id)), "Đã bỏ chặn.")} className={plain + " mt-2"}>Bỏ chặn</button>}
        </div>
      ) : (
        <>
          {relation.mutualCount > 0 && <p className="mt-2 text-xs text-slate-500">{relation.mutualCount} bạn chung: {relation.mutualNames.join(", ")}{relation.mutualCount > relation.mutualNames.length ? "…" : ""}</p>}
          <ProfileActions member={member} relation={relation} run={run} onChange={changed} />
        </>
      )}
      <Toast toast={toast} />
    </>
  );
}
