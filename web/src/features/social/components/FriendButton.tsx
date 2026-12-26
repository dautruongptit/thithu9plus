import { useState } from "react";
import { Icon } from "@/components/common";
import Modal from "@/features/community/components/Modal";
import { signInThenReturn } from "@/features/community/hooks";
import { acceptRequest, cancelRequest, declineRequest, relation, requestProblem, sendRequest, unfriend } from "../services/friendshipService";
import type { CommunityUser, Db } from "../types";
import { plain, solid, type Run } from "./buttons";

/** The one button (or pair) that fits where the two members stand. */
export default function FriendButton({ db, me, user, run }: { db: Db; me: CommunityUser | null; user: CommunityUser; run: Run }) {
  const [asking, setAsking] = useState(false);
  const state = me ? relation(db, me.id, user.id) : "none";
  if (state === "self" || state === "blocked") return null;

  if (state === "friends") {
    return (
      <>
        <button type="button" onClick={() => setAsking(true)} className={plain} aria-label={`Bạn bè với ${user.name}, bấm để hủy kết bạn`}><Icon n="users" className="size-3.5" />Bạn bè</button>
        {asking && (
          <Modal title={`Hủy kết bạn với ${user.name}?`} confirm="Hủy kết bạn" danger onClose={() => setAsking(false)}
            onConfirm={() => { run(() => unfriend(me!, user.id), "Đã hủy kết bạn."); setAsking(false); }}>
            Hai bạn vẫn nhắn tin được cho nhau.
          </Modal>
        )}
      </>
    );
  }
  if (state === "received") {
    return (
      <>
        <button type="button" onClick={() => run(() => acceptRequest(me!, user.id), "Hai bạn đã là bạn bè.")} className={solid}>Chấp nhận kết bạn</button>
        <button type="button" onClick={() => run(() => declineRequest(me!, user.id), "Đã từ chối lời mời.")} className={plain}>Từ chối</button>
      </>
    );
  }
  if (state === "sent") {
    return <button type="button" onClick={() => run(() => cancelRequest(me!, user.id), "Đã hủy lời mời.")} className={plain}>Hủy lời mời</button>;
  }
  const problem = me ? requestProblem(db, me.id, user.id) : null;
  return (
    <button type="button" disabled={!!problem} title={problem ?? undefined}
      onClick={() => (me ? run(() => sendRequest(me, user.id), "Đã gửi lời mời kết bạn.") : signInThenReturn())} className={plain}>
      <Icon n="users" className="size-3.5" />Kết bạn
    </button>
  );
}
