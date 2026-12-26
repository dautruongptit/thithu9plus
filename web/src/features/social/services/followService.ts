import { commit, now } from "../mocks/store";
import type { CommunityUser, Db } from "../types";
import { push } from "./notices";
import { blockedEither, isFollowing, membersOf } from "./relations";
import { canViewList, privacyOf } from "./privacyService";

/** Why `meId` may not follow `targetId`, or null when they may. */
export function followProblem(d: Db, meId: string, targetId: string): string | null {
  if (meId === targetId) return "Bạn không thể theo dõi chính mình.";
  if (!d.users.some((u) => u.id === targetId)) return "Thành viên không còn tồn tại.";
  if (blockedEither(d, meId, targetId)) return "Không thể theo dõi thành viên này.";
  if (!privacyOf(d, targetId).allowFollow) return "Thành viên này không nhận người theo dõi mới.";
  return null;
}

export function follow(me: CommunityUser, targetId: string) {
  commit((d) => {
    if (isFollowing(d, me.id, targetId)) return;
    const problem = followProblem(d, me.id, targetId);
    if (problem) throw new Error(problem);
    d.follows.push({ followerId: me.id, followeeId: targetId, createdAt: now() });
    // following, unfollowing and following again tells them once
    if (!d.notifications.some((n) => n.userId === targetId && n.type === "follow" && n.actorId === me.id)) push(d, targetId, "follow", me.id);
  });
}

export function unfollow(me: CommunityUser, targetId: string) {
  commit((d) => { d.follows = d.follows.filter((f) => !(f.followerId === me.id && f.followeeId === targetId)); });
}

export const followerCount = (d: Db, userId: string) => d.follows.filter((f) => f.followeeId === userId).length;
export const followingCount = (d: Db, userId: string) => d.follows.filter((f) => f.followerId === userId).length;

/** The people on one of a member's two lists, or null when the viewer may not read it. */
export function followList(d: Db, viewerId: string | null, ownerId: string, kind: "followers" | "following"): CommunityUser[] | null {
  if (!canViewList(d, viewerId, ownerId, "followList")) return null;
  const ids = kind === "followers"
    ? d.follows.filter((f) => f.followeeId === ownerId).map((f) => f.followerId)
    : d.follows.filter((f) => f.followerId === ownerId).map((f) => f.followeeId);
  return membersOf(d, ids).filter((u) => !viewerId || !blockedEither(d, viewerId, u.id));
}
