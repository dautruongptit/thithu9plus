import { useState } from "react";
import { messageOf } from "@/features/community/api";
import { Avatar } from "@/features/community/components/MemberLine";
import Modal from "@/features/community/components/Modal";
import type { Member, Post } from "@/features/community/types";
import { social } from "../api";
import { useData } from "../hooks";
import type { Run } from "./buttons";

/** Friends, and whoever has been talked with already. */
async function known(): Promise<Member[]> {
  const [talks, friends] = await Promise.all([social.conversations(), social.friends()]);
  const all = [...talks.map((c) => c.other), ...friends.map((f) => f.member)];
  return all.filter((m, i) => all.findIndex((x) => x.id === m.id) === i);
}

/** Sends a post in a message. */
export default function SendQuestion({ post, run, onClose }: { post: Post; run: Run; onClose: () => void }) {
  const { data: people, error: failed } = useData<Member[]>("send-to", known);
  const [to, setTo] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (busy) return;
    if (to === null) { setError("Hãy chọn người nhận."); return; }
    setBusy(true);
    try {
      const { id } = await social.open(to);
      await social.send(id, { text: note, postId: post.id });
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
      return;
    }
    run(() => {}, "Đã gửi bài viết.");
    onClose();
  };

  return (
    <Modal title="Gửi bài viết qua tin nhắn" confirm="Gửi" onClose={onClose} onConfirm={() => void confirm()}>
      <p className="font-semibold [overflow-wrap:anywhere]">{post.title}</p>
      {(error ?? failed) && <p role="alert" className="mt-1 text-xs font-semibold text-red-600">{error ?? failed}</p>}
      {!people ? !failed && <p role="status" className="mt-2 text-slate-500">Đang tải…</p>
        : people.length === 0 ? <p className="mt-2 text-slate-500">Bạn chưa có ai để gửi. Hãy kết bạn hoặc nhắn tin cho một người trước.</p> : (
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
