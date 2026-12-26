import { Icon } from "@/components/common";
import { signInThenReturn } from "@/features/community/hooks";
import { ROUTES } from "@/routes/routeConfig";
import { between, messageProblem, openConversation } from "../services/conversationService";
import type { CommunityUser, Db } from "../types";
import { plain, type Run } from "./buttons";

export default function MessageButton({ db, me, user, run }: { db: Db; me: CommunityUser | null; user: CommunityUser; run: Run }) {
  if (me?.id === user.id) return null;
  // an old conversation stays readable even when nothing new may be sent
  const problem = me && !between(db, me.id, user.id) ? messageProblem(db, me.id, user.id) : null;
  const open = () => {
    if (!me) return signInThenReturn();
    let id = "";
    if (run(() => { id = openConversation(me, user.id); })) location.hash = `${ROUTES.messages}/${id}`;
  };
  return (
    <button type="button" disabled={!!problem} title={problem ?? undefined} onClick={open} className={plain}>
      <Icon n="chat" className="size-3.5" />Nhắn tin
    </button>
  );
}
