import { useEffect, useState } from "react";
import { Avatar } from "@/features/community/components/MemberLine";
import Modal from "@/features/community/components/Modal";
import type { Post } from "@/features/community/types";
import { useAuth } from "@/lib/auth";
import { useDb } from "../mocks/store";
import { inbox, messageProblem, openConversation } from "../services/conversationService";
import { friendList } from "../services/friendshipService";
import { ensureMember, idFor, member } from "../services/members";
import { send } from "../services/messageService";
import type { Run } from "./buttons";

/** Sends a post to a friend or to someone already talked with. */
export default function SendQuestion({ post, run, onClose }: { post: Post; run: Run; onClose: () => void }) {
  const { user } = useAuth();
  const db = useDb();
  const [to, setTo] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (db && user) ensureMember(user); }, [!!db, user?.id]);
  const me = db && user ? member(db, idFor(user.id)) : undefined;
  if (!db || !me) return null;

  const known = [...inbox(db, me.id).map((r) => r.other), ...(friendList(db, me.id, me.id) ?? []).map((f) => f.user)];
  const people = known.filter((u, i) => known.findIndex((x) => x.id === u.id) === i && !messageProblem(db, me.id, u.id));
  const confirm = () => {
    if (!to) { setError("Hãy chọn người nhận."); return; }
    try { send(me, openConversation(me, to), { text: note, question: { id: post.id, title: post.title } }); }
    catch (e) { setError((e as Error).message); return; }
    run(() => {}, "Đã gửi bài viết.");
    onClose();
  };
  return (
    <Modal title="Gửi bài viết qua tin nhắn" confirm="Gửi" onClose={onClose} onConfirm={confirm}>
      <p className="font-semibold [overflow-wrap:anywhere]">{post.title}</p>
      {error && <p role="alert" className="mt-1 text-xs font-semibold text-red-600">{error}</p>}
      {people.length === 0 ? <p className="mt-2 text-slate-500">Bạn chưa có ai để gửi. Hãy kết bạn hoặc nhắn tin cho một người trước.</p> : (
        <>
          <fieldset className="mt-2 max-h-56 overflow-y-auto">
            <legend className="sr-only">Người nhận</legend>
            {people.map((u) => (
              <label key={u.id} className="flex min-h-11 items-center gap-2">
                <input type="radio" name="nguoi-nhan" checked={to === u.id} onChange={() => setTo(u.id)} />
                <Avatar user={u} /><span className="min-w-0 [overflow-wrap:anywhere]">{u.name}</span>
              </label>
            ))}
          </fieldset>
          <label className="mt-2 block text-xs font-semibold">Lời nhắn (không bắt buộc)
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className="mt-1 min-h-11 w-full rounded-lg border border-line px-3 text-sm font-normal" />
          </label>
        </>
      )}
    </Modal>
  );
}
