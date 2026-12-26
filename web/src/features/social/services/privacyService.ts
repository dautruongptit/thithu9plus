import { commit, db } from "../mocks/store";
import { areFriends, blockedEither } from "./relations";
import type { Audience, CommunityUser, Db, Privacy } from "../types";

const DEMO: Privacy = { profile: "everyone", followList: "everyone", activity: "everyone", friendList: "everyone", allowFollow: true, friendRequests: "everyone", messages: "friends", suggest: true };
/** A real account starts with a hidden profile, like the default on the account's profile page. */
const ACCOUNT: Privacy = { ...DEMO, profile: "me" };

export const privacyOf = (d: Db, userId: string): Privacy => ({ ...(userId.startsWith("u") ? ACCOUNT : DEMO), ...d.privacy[userId] });

export function canSee(d: Db, viewerId: string | null, ownerId: string, audience: Audience) {
  if (viewerId === ownerId) return true;
  if (viewerId && blockedEither(d, viewerId, ownerId)) return false;
  return audience === "everyone" || (audience === "friends" && !!viewerId && areFriends(d, viewerId, ownerId));
}
export const canViewProfile = (d: Db, viewerId: string | null, ownerId: string) => canSee(d, viewerId, ownerId, privacyOf(d, ownerId).profile);
/** A list is part of the profile: whoever cannot open the profile cannot read the list either. */
export const canViewList = (d: Db, viewerId: string | null, ownerId: string, list: "followList" | "friendList") =>
  canViewProfile(d, viewerId, ownerId) && canSee(d, viewerId, ownerId, privacyOf(d, ownerId)[list]);

export const canViewActivity = (d: Db, viewerId: string | null, ownerId: string) =>
  canViewProfile(d, viewerId, ownerId) && canSee(d, viewerId, ownerId, privacyOf(d, ownerId).activity);

export function updatePrivacy(me: CommunityUser, patch: Partial<Privacy>) {
  const now = privacyOf(db(), me.id);
  if (Object.entries(patch).every(([k, v]) => now[k as keyof Privacy] === v)) return;
  commit((d) => { d.privacy[me.id] = { ...d.privacy[me.id], ...patch }; });
}

/** The account server's words for the same three choices. */
export const VISIBILITY: Record<Audience, string> = { everyone: "PUBLIC", friends: "FRIENDS", me: "PRIVATE" };
export const fromVisibility = (v: string): Audience => (v === "PUBLIC" ? "everyone" : v === "FRIENDS" ? "friends" : "me");
