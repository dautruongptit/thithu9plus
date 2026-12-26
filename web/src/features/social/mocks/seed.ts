// Sample links between the demo members only. Nothing here is done in the name of a real account.
import type { Follow, Friendship } from "../types";

const ago = (days: number) => new Date(Date.now() - days * 86400000).toISOString();

const FRIENDS: [number, number][] = [
  [1, 2], [1, 4], [1, 10], [1, 24], [2, 4], [2, 14], [3, 7], [3, 23], [4, 6], [4, 10], [4, 24], [6, 17], [7, 20], [7, 16],
  [9, 12], [9, 24], [10, 14], [12, 15], [13, 19], [16, 20], [17, 21], [19, 25], [21, 27], [22, 11], [23, 26], [24, 27], [5, 18], [8, 19],
];
// [follower, followed]: students follow the demo teachers and each other
const FOLLOWS: [number, number][] = [
  [1, 33], [1, 28], [2, 28], [2, 33], [3, 29], [3, 32], [4, 33], [4, 28], [4, 30], [6, 30], [7, 32], [7, 29], [9, 31], [10, 33],
  [12, 31], [14, 28], [16, 32], [17, 30], [20, 32], [23, 29], [24, 28], [24, 31], [27, 33], [1, 24], [2, 1], [5, 1], [8, 4], [33, 28],
];

export default function socialSeed(): { follows: Follow[]; friendships: Friendship[] } {
  return {
    follows: FOLLOWS.map(([a, b], i) => ({ followerId: `m${a}`, followeeId: `m${b}`, createdAt: ago(40 - (i % 30)) })),
    friendships: FRIENDS.map(([a, b], i) => ({ id: `f${i + 1}`, requesterId: `m${a}`, addresseeId: `m${b}`, status: "accepted", createdAt: ago(60 - (i % 40)), updatedAt: ago(50 - (i % 40)) })),
  };
}
