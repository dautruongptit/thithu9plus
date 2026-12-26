import Toast from "@/features/community/components/Toast";
import { Empty } from "@/features/community/components/ui";
import { useToast } from "@/features/community/hooks";
import Gate from "../components/Gate";
import MemberRow from "../components/MemberRow";
import ProfileActions from "../components/ProfileActions";
import { member } from "../services/members";
import type { CommunityUser, Db } from "../types";

function Body({ db, me, id }: { db: Db; me: CommunityUser | null; id: string }) {
  const { toast, run } = useToast();
  const user = member(db, id);
  if (!user) return <Empty>Không tìm thấy thành viên này.</Empty>;
  return (
    <>
      <MemberRow user={user} note={user.communityBio || undefined} />
      <ProfileActions db={db} me={me} user={user} run={run} />
      <p className="mt-4 text-xs text-slate-500">Bản xem thử: đây là thành viên mẫu, chỉ có trong trình duyệt này.</p>
      <Toast toast={toast} />
    </>
  );
}

/** A sample member of the preview; real members have their page in the community. */
export default function MockMemberPage({ id }: { id: string }) {
  return <Gate title="Trang thành viên" open>{(db, me) => <Body key={id} db={db} me={me} id={id} />}</Gate>;
}
