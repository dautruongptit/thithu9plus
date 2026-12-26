// Plain questions about members, with no service behind them, so any service may use these.
import type { CommunityUser, Db } from "../types";
import { fold } from "@/utils/text";

export const isBlocked = (d: Db, by: string, target: string) => d.blocks.some((b) => b.blockerId === by && b.blockedId === target);
export const blockedEither = (d: Db, a: string, b: string) => isBlocked(d, a, b) || isBlocked(d, b, a);
export const friendshipOf = (d: Db, a: string, b: string) =>
  d.friendships.find((f) => (f.requesterId === a && f.addresseeId === b) || (f.requesterId === b && f.addresseeId === a));
export const areFriends = (d: Db, a: string, b: string) => friendshipOf(d, a, b)?.status === "accepted";
export const isFollowing = (d: Db, followerId: string, followeeId: string) => d.follows.some((f) => f.followerId === followerId && f.followeeId === followeeId);
export const friendIds = (d: Db, userId: string) =>
  d.friendships.filter((f) => f.status === "accepted" && (f.requesterId === userId || f.addresseeId === userId)).map((f) => (f.requesterId === userId ? f.addresseeId : f.requesterId));
export const mutualFriends = (d: Db, a: string, b: string) => {
  const mine = new Set(friendIds(d, a));
  return friendIds(d, b).filter((id) => mine.has(id));
};
export const membersOf = (d: Db, ids: string[]): CommunityUser[] => ids.flatMap((id) => d.users.filter((u) => u.id === id));

/** A handle made from the name and member number, never from an email address. */
export const usernameOf = (u: CommunityUser) => fold(u.name.replace(/^(Thầy|Cô)\s+/, "")).replace(/ /g, "") + u.id.slice(1);
