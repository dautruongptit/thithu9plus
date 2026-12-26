import { addNoticeSource } from "@/lib/notifications";
import { ROUTES } from "@/routes/routeConfig";
import { commit, db, load, newId, now } from "../mocks/store";
import type { Db, NoticeType, SocialNotice } from "../types";
import { blockedEither } from "./relations";

/** Called inside another change. Nobody is told about their own action, and a block silences the other member. */
export function push(d: Db, userId: string, type: NoticeType, actorId: string, ref?: string) {
  if (userId === actorId || blockedEither(d, userId, actorId)) return;
  d.notifications.unshift({ id: newId("n"), userId, type, actorId, createdAt: now(), unread: true, ...(ref ? { ref } : {}) });
}

const TEXT: Record<NoticeType, string> = {
  follow: "đã theo dõi bạn", "friend-request": "đã gửi cho bạn lời mời kết bạn", "friend-accept": "đã chấp nhận lời mời kết bạn của bạn",
  message: "đã nhắn tin cho bạn",
};

function linkOf(n: SocialNotice) {
  if (n.type === "friend-request") return `${ROUTES.qa}/ban-be/loi-moi`;
  if (n.type === "message") return `${ROUTES.messages}/${n.ref ?? ""}`;
  return `${ROUTES.qa}/thanh-vien/${n.actorId}`;
}

export function describe(d: Db, n: SocialNotice): { message: string; link: string } {
  const actor = d.users.find((u) => u.id === n.actorId)?.name ?? "Một thành viên";
  return { message: `${actor} ${TEXT[n.type]}`, link: linkOf(n) };
}

export const listFor = (userId: string) => {
  const d = db();
  return d.notifications
    .filter((n) => n.userId === userId && n.type !== "follow" && !blockedEither(d, userId, n.actorId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

export function markRead(userId: string) {
  commit((d) => { for (const n of d.notifications) if (n.userId === userId) n.unread = false; });
}

// Shows these in the header bell too. Their ids are far below zero so they never meet the servers'.
addNoticeSource({
  list: async (accountId) => {
    const d = await load();
    return listFor(`u${accountId}`).map((n, i) => ({ id: -1_000_000_000 - i, ...describe(d, n), createdAt: n.createdAt, unread: n.unread }));
  },
  markRead: async (accountId) => { await load(); markRead(`u${accountId}`); },
});
