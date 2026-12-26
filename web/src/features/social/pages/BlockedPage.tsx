import Toast from "@/features/community/components/Toast";
import Shell, { Empty, Failed, Loading, Paged } from "@/features/community/components/ui";
import { paths, useToast } from "@/features/community/hooks";
import { ago } from "@/lib/notifications";
import { social } from "../api";
import MemberRow from "../components/MemberRow";
import { plain } from "../components/buttons";
import { useData } from "../hooks";
import { socialPaths } from "../paths";
import type { Person } from "../types";

export default function BlockedPage() {
  const { toast, run } = useToast();
  const list = useData<Person[]>("blocks", () => social.blocks());
  return (
    <Shell title="Đã chặn" trail={[["Cộng đồng", "#" + paths.home], ["Bạn bè", "#" + socialPaths.friends]]}>
      {!list.data ? (list.error ? <Failed message={list.error} retry={() => void list.reload()} /> : <Loading />)
        : list.data.length === 0 ? <Empty>Bạn chưa chặn ai.</Empty> : (
          <Paged items={list.data}>{({ member, since }) => (
            <MemberRow key={member.id} member={member} note={since ? `Đã chặn ${ago(since).toLowerCase()}` : undefined}>
              <button type="button" onClick={() => void run(async () => { await social.unblock(member.id); await list.reload(); }, "Đã bỏ chặn.")} className={plain}>Bỏ chặn</button>
            </MemberRow>
          )}</Paged>
        )}
      <Toast toast={toast} />
    </Shell>
  );
}
