import { commit, now } from "../mocks/store";
import type { CommunityUser, Db } from "../types";
import { isBlocked } from "./relations";

/** Blocking also ends following and friendship in both directions. */
export function block(me: CommunityUser, targetId: string) {
  if (me.id === targetId) throw new Error("Bạn không thể chặn chính mình.");
  commit((d) => {
    if (!d.users.some((u) => u.id === targetId)) throw new Error("Thành viên không còn tồn tại.");
    if (isBlocked(d, me.id, targetId)) return;
    d.blocks.push({ blockerId: me.id, blockedId: targetId, createdAt: now() });
    const pair = (a: string, b: string) => (a === me.id && b === targetId) || (a === targetId && b === me.id);
    d.follows = d.follows.filter((f) => !pair(f.followerId, f.followeeId));
    d.friendships = d.friendships.filter((f) => !pair(f.requesterId, f.addresseeId));
  });
}

export function unblock(me: CommunityUser, targetId: string) {
  commit((d) => { d.blocks = d.blocks.filter((b) => !(b.blockerId === me.id && b.blockedId === targetId)); });
}

export const blockedMembers = (d: Db, userId: string) =>
  d.blocks.filter((b) => b.blockerId === userId).flatMap((b) => d.users.filter((u) => u.id === b.blockedId).map((user) => ({ user, at: b.createdAt })));
