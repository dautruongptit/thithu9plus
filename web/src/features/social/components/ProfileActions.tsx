import { useState } from "react";
import { Icon } from "@/components/common";
import { community } from "@/features/community/api";
import Modal from "@/features/community/components/Modal";
import MoreMenu, { menuItem } from "@/features/community/components/MoreMenu";
import ReportDialog from "@/features/community/components/ReportDialog";
import { paths } from "@/features/community/hooks";
import type { Member } from "@/features/community/types";
import { social } from "../api";
import type { Relation } from "../types";
import FriendButton from "./FriendButton";
import MessageButton from "./MessageButton";
import type { Run } from "./buttons";

/** What a member can do on someone else's page. */
export default function ProfileActions({ member, relation, run, onChange }:
  { member: Member; relation: Relation; run: Run; onChange: (relation: Relation) => void }) {
  const [blocking, setBlocking] = useState(false);
  const [reporting, setReporting] = useState(false);

  const share = async () => {
    const url = location.href.split("#")[0] + "#" + paths.user(member.id);
    try {
      if (navigator.share) await navigator.share({ title: member.name, url });
      else { await navigator.clipboard.writeText(url); run(() => {}, "Đã sao chép liên kết hồ sơ."); }
    } catch (e) {
      if ((e as Error).name !== "AbortError") run(() => { throw new Error("Không sao chép được liên kết."); });
    }
  };

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <FriendButton member={member} state={relation.state} problem={relation.problem} run={run} onChange={onChange} />
        <MessageButton userId={member.id} run={run} />
        <MoreMenu label="Thêm thao tác">
          <a href={`#${paths.friends}?u=${member.id}`} className={menuItem}>Xem bạn bè</a>
          <button type="button" onClick={() => void share()} className={menuItem}>Chia sẻ hồ sơ</button>
          <button type="button" onClick={() => setBlocking(true)} className={menuItem}>Chặn</button>
          <button type="button" onClick={() => setReporting(true)} className={menuItem + " text-red-600"}><Icon n="flag" className="size-4" />Báo cáo tài khoản</button>
        </MoreMenu>
      </div>
      {relation.problem && <p className="mt-2 text-xs text-slate-500">{relation.problem}</p>}
      {blocking && (
        <Modal title={`Chặn ${member.name}?`} confirm="Chặn" danger onClose={() => setBlocking(false)}
          onConfirm={() => { setBlocking(false); void run(async () => onChange(await social.block(member.id)), "Đã chặn."); }}>
          Hai bên sẽ không thấy bài viết, câu trả lời và bình luận của nhau, không kết bạn hay nhắn tin được nữa.
        </Modal>
      )}
      {reporting && (
        <ReportDialog onClose={() => setReporting(false)}
          onSend={(reason, description) => { setReporting(false); void run(() => community.report("user", member.id, reason, description), "Đã gửi báo cáo."); }} />
      )}
    </div>
  );
}
