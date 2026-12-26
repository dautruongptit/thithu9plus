import { useState } from "react";
import { Icon } from "@/components/common";
import Modal from "@/features/community/components/Modal";
import type { Member } from "@/features/community/types";
import { social } from "../api";
import type { Relation, RelationState } from "../types";
import { plain, solid, type Run } from "./buttons";

type Props = { member: Member; state: RelationState; problem?: string | null; run: Run; onChange: (relation: Relation) => void };

/** The one button (or pair) that fits where the two members stand. */
export default function FriendButton({ member, state, problem, run, onChange }: Props) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const act = async (call: (id: number) => Promise<Relation>, done: string) => {
    setBusy(true);
    await run(async () => onChange(await call(member.id)), done);
    setBusy(false);
  };
  if (state === "self" || state === "blocked") return null;

  if (state === "friends") {
    return (
      <>
        <button type="button" disabled={busy} onClick={() => setAsking(true)} className={plain} aria-label={`Bạn bè với ${member.name}, bấm để hủy kết bạn`}><Icon n="users" className="size-3.5" />Bạn bè</button>
        {asking && (
          <Modal title={`Hủy kết bạn với ${member.name}?`} confirm="Hủy kết bạn" danger onClose={() => setAsking(false)}
            onConfirm={() => { setAsking(false); void act(social.unfriend, "Đã hủy kết bạn."); }}>
            Hai bạn vẫn nhắn tin được cho nhau.
          </Modal>
        )}
      </>
    );
  }
  if (state === "received") {
    return (
      <>
        <button type="button" disabled={busy} onClick={() => void act(social.accept, "Hai bạn đã là bạn bè.")} className={solid}>Chấp nhận kết bạn</button>
        <button type="button" disabled={busy} onClick={() => void act(social.decline, "Đã từ chối lời mời.")} className={plain}>Từ chối</button>
      </>
    );
  }
  if (state === "sent") {
    return <button type="button" disabled={busy} onClick={() => void act(social.cancel, "Đã hủy lời mời.")} className={plain}>Hủy lời mời</button>;
  }
  return (
    <button type="button" disabled={busy || !!problem} title={problem ?? undefined} onClick={() => void act(social.request, "Đã gửi lời mời kết bạn.")} className={plain}>
      <Icon n="users" className="size-3.5" />Kết bạn
    </button>
  );
}
