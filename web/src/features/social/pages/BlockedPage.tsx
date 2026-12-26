import Toast from "@/features/community/components/Toast";
import { Empty, Paged } from "@/features/community/components/ui";
import { useToast } from "@/features/community/hooks";
import { ago } from "@/lib/notifications";
import { ROUTES } from "@/routes/routeConfig";
import Gate from "../components/Gate";
import MemberRow from "../components/MemberRow";
import { plain } from "../components/buttons";
import { blockedMembers, unblock } from "../services/blockService";
import type { CommunityUser, Db } from "../types";

function List({ db, me }: { db: Db; me: CommunityUser }) {
  const { toast, run } = useToast();
  const items = blockedMembers(db, me.id);
  return (
    <>
      {items.length === 0 ? <Empty>Bạn chưa chặn ai.</Empty> : (
        <Paged items={items}>{({ user, at }) => (
          <MemberRow key={user.id} user={user} note={`Đã chặn ${ago(at).toLowerCase()}`}>
            <button type="button" onClick={() => run(() => unblock(me, user.id), "Đã bỏ chặn.")} className={plain}>Bỏ chặn</button>
          </MemberRow>
        )}</Paged>
      )}
      <Toast toast={toast} />
    </>
  );
}

export default function BlockedPage() {
  return <Gate title="Đã chặn" trail={[["Cài đặt chung", "#" + ROUTES.settings]]}>{(db, me) => <List db={db} me={me!} />}</Gate>;
}
