import { useState } from "react";
import { Icon } from "@/components/common";
import Modal from "@/features/community/components/Modal";
import ReportDialog from "@/features/community/components/ReportDialog";
import MoreMenu, { menuItem } from "@/features/community/components/MoreMenu";
import { paths, signInThenReturn } from "@/features/community/hooks";
import { block } from "../services/blockService";
import { reportMember } from "../services/report";
import type { CommunityUser, Db } from "../types";
import FriendButton from "./FriendButton";
import MessageButton from "./MessageButton";
import type { Run } from "./buttons";

/** What a visitor or member can do on someone else's profile. */
export default function ProfileActions({ db, me, user, run }: { db: Db; me: CommunityUser | null; user: CommunityUser; run: Run }) {
  const [blocking, setBlocking] = useState(false);
  const [reporting, setReporting] = useState(false);
  const signed = (act: (m: CommunityUser) => void) => (me ? act(me) : signInThenReturn());

  const share = async () => {
    const url = location.origin + location.pathname + "#" + paths.user(user.id);
    try {
      if (navigator.share) await navigator.share({ title: user.name, url });
      else { await navigator.clipboard.writeText(url); run(() => {}, "Đã sao chép liên kết hồ sơ."); }
    } catch (e) {
      if ((e as Error).name !== "AbortError") run(() => { throw new Error("Không sao chép được liên kết."); });
    }
  };

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <FriendButton db={db} me={me} user={user} run={run} />
        <MessageButton db={db} me={me} user={user} run={run} />
        <MoreMenu label="Thêm thao tác">
          <button type="button" onClick={() => void share()} className={menuItem}>Chia sẻ hồ sơ</button>
          <button type="button" onClick={() => signed(() => setBlocking(true))} className={menuItem}>Chặn</button>
          <button type="button" onClick={() => signed(() => setReporting(true))} className={menuItem + " text-red-600"}><Icon n="flag" className="size-4" />Báo cáo tài khoản</button>
        </MoreMenu>
      </div>
      {blocking && me && (
        <Modal title={`Chặn ${user.name}?`} confirm="Chặn" danger onClose={() => setBlocking(false)}
          onConfirm={() => { run(() => block(me, user.id), "Đã chặn."); setBlocking(false); }}>
          Hai bên sẽ không kết bạn hay nhắn tin cho nhau được và bạn không nhận thông báo từ người này. Bài viết công khai trong Cộng đồng vẫn hiển thị.
        </Modal>
      )}
      {reporting && me && (
        <ReportDialog onClose={() => setReporting(false)}
          onSend={(reason, description) => { void run(() => reportMember(user.id, reason, description), "Đã gửi báo cáo."); setReporting(false); }} />
      )}
    </div>
  );
}
