import type { User } from "@/lib/api";
import { commit, load } from "../mocks/store";
import type { PersonalInfo } from "../types";
import { ensureMember, idFor } from "./members";
import { VISIBILITY, fromVisibility, privacyOf, updatePrivacy } from "./privacyService";

export type Shared = PersonalInfo & { visibility: string };

/**
 * Copies what the account page says into the preview: who may see it, and what there is to see.
 * A phone number, an email address and a birth year are never handed over.
 */
export async function mirrorProfile(account: User, { visibility, ...info }: Shared) {
  await load();
  const me = ensureMember(account);
  updatePrivacy(me, { profile: fromVisibility(visibility) });
  commit((d) => { const u = d.users.find((x) => x.id === me.id); if (u) u.info = info; });
}

/** What this browser kept, for a server that does not store these fields yet. */
export async function keptProfile(accountId: number): Promise<Partial<Shared>> {
  const d = await load();
  const u = d.users.find((x) => x.id === idFor(accountId));
  return u?.info ? { ...u.info, visibility: VISIBILITY[privacyOf(d, u.id).profile] } : {};
}
