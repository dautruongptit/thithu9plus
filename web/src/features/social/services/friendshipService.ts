import { commit, newId, now } from "../mocks/store";
import type { CommunityUser, Db } from "../types";
import { push } from "./notices";
import { blockedEither, friendIds, friendshipOf, isFollowing, membersOf, mutualFriends } from "./relations";
import { canViewList, privacyOf } from "./privacyService";

export type Relation = "self" | "none" | "sent" | "received" | "friends" | "blocked";

export function relation(d: Db, meId: string, otherId: string): Relation {
  if (meId === otherId) return "self";
  if (blockedEither(d, meId, otherId)) return "blocked";
  const f = friendshipOf(d, meId, otherId);
  if (!f) return "none";
  if (f.status === "accepted") return "friends";
  return f.requesterId === meId ? "sent" : "received";
}

/** Why `meId` may not send `targetId` a friend request, or null when they may. */
export function requestProblem(d: Db, meId: string, targetId: string): string | null {
  if (meId === targetId) return "Bạn không thể tự kết bạn với mình.";
  if (!d.users.some((u) => u.id === targetId)) return "Thành viên không còn tồn tại.";
  if (blockedEither(d, meId, targetId)) return "Không thể kết bạn với thành viên này.";
  const from = privacyOf(d, targetId).friendRequests;
  if (from === "nobody") return "Thành viên này không nhận lời mời kết bạn.";
  if (from === "friends-of-friends" && !mutualFriends(d, meId, targetId).length) return "Thành viên này chỉ nhận lời mời từ bạn của bạn bè.";
  return null;
}

const forgetRequest = (d: Db, userId: string, actorId: string) => {
  d.notifications = d.notifications.filter((n) => !(n.type === "friend-request" && n.userId === userId && n.actorId === actorId));
};
const pending = (d: Db, requesterId: string, addresseeId: string) => {
  const f = d.friendships.find((x) => x.status === "pending" && x.requesterId === requesterId && x.addresseeId === addresseeId);
  if (!f) throw new Error("Lời mời không còn nữa.");
  return f;
};

export function sendRequest(me: CommunityUser, targetId: string) {
  commit((d) => {
    const f = friendshipOf(d, me.id, targetId);
    if (f) throw new Error(f.status === "accepted" ? "Hai bạn đã là bạn bè." : f.requesterId === me.id ? "Bạn đã gửi lời mời rồi." : "Người này đã gửi lời mời cho bạn, hãy chấp nhận.");
    const problem = requestProblem(d, me.id, targetId);
    if (problem) throw new Error(problem);
    d.friendships.push({ id: newId("f"), requesterId: me.id, addresseeId: targetId, status: "pending", createdAt: now(), updatedAt: now() });
    forgetRequest(d, targetId, me.id);
    push(d, targetId, "friend-request", me.id);
  });
}

export function cancelRequest(me: CommunityUser, targetId: string) {
  commit((d) => {
    const f = pending(d, me.id, targetId);
    d.friendships = d.friendships.filter((x) => x.id !== f.id);
    forgetRequest(d, targetId, me.id);
  });
}

export function acceptRequest(me: CommunityUser, requesterId: string) {
  commit((d) => {
    const f = pending(d, requesterId, me.id);
    f.status = "accepted";
    f.updatedAt = now();
    forgetRequest(d, me.id, requesterId);
    push(d, requesterId, "friend-accept", me.id);
  });
}

export function declineRequest(me: CommunityUser, requesterId: string) {
  commit((d) => {
    const f = pending(d, requesterId, me.id);
    d.friendships = d.friendships.filter((x) => x.id !== f.id);
    forgetRequest(d, me.id, requesterId);
  });
}

export function unfriend(me: CommunityUser, otherId: string) {
  commit((d) => {
    const f = friendshipOf(d, me.id, otherId);
    if (f?.status !== "accepted") throw new Error("Hai bạn không còn là bạn bè.");
    d.friendships = d.friendships.filter((x) => x.id !== f.id);
  });
}

export const friendCount = (d: Db, userId: string) => friendIds(d, userId).length;

/** A member's friends with the day they became friends, or null when the viewer may not read the list. */
export function friendList(d: Db, viewerId: string | null, ownerId: string): { user: CommunityUser; since: string }[] | null {
  if (!canViewList(d, viewerId, ownerId, "friendList")) return null;
  return membersOf(d, friendIds(d, ownerId))
    .filter((u) => !viewerId || !blockedEither(d, viewerId, u.id))
    .map((user) => ({ user, since: friendshipOf(d, ownerId, user.id)!.updatedAt }));
}

export const requestsTo = (d: Db, userId: string) =>
  d.friendships.filter((f) => f.status === "pending" && f.addresseeId === userId).flatMap((f) => membersOf(d, [f.requesterId]).map((user) => ({ user, at: f.createdAt })));
export const requestsFrom = (d: Db, userId: string) =>
  d.friendships.filter((f) => f.status === "pending" && f.requesterId === userId).flatMap((f) => membersOf(d, [f.addresseeId]).map((user) => ({ user, at: f.createdAt })));

/** People to befriend: friends of friends first, then the same grade. Hidden profiles are not offered. */
export function suggestions(d: Db, me: CommunityUser, limit = 30): { user: CommunityUser; why: string }[] {
  return d.users
    .filter((u) => {
      const p = privacyOf(d, u.id);
      return u.id !== me.id && p.suggest && p.profile !== "me" && !friendshipOf(d, me.id, u.id) && !requestProblem(d, me.id, u.id);
    })
    .map((user) => {
      const mutual = mutualFriends(d, me.id, user.id).length;
      const sameGrade = !!me.grade && user.grade === me.grade;
      const why = mutual ? `${mutual} bạn chung` : sameGrade ? `Cùng lớp ${user.grade}` : "Thành viên trong cộng đồng";
      return { user, why, score: mutual * 10 + (sameGrade ? 3 : 0) + (isFollowing(d, me.id, user.id) ? 2 : 0) };
    })
    .sort((a, b) => b.score - a.score || a.user.name.localeCompare(b.user.name, "vi"))
    .slice(0, limit)
    .map(({ user, why }) => ({ user, why }));
}
