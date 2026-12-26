import { load } from "../mocks/store";
import { idFor } from "./members";
import { unreadTotal } from "./conversationService";
import { requestsTo } from "./friendshipService";

/** What is waiting for this account, for the menus outside the community. */
export async function socialCounts(accountId: number) {
  const d = await load();
  return { requests: requestsTo(d, idFor(accountId)).length, messages: unreadTotal(d, idFor(accountId)) };
}
