import { request } from "./api";

export type Notice = { id: number; message: string; link: string | null; createdAt: string; unread: boolean };
export type Feed = { unread: number; items: Notice[] };

/** The community, friends and messages keep their own notices; their ids turn negative so they never meet the account server's. */
const communityNotices = async (): Promise<Feed> => {
  try {
    const feed = await request<Feed>("/support/community/notifications");
    return { unread: feed.unread, items: feed.items.map((n) => ({ ...n, id: -n.id })) };
  } catch {
    return { unread: 0, items: [] };
  }
};

export const notifications = {
  /** The account's notices and the community's. */
  feed: async (accountId?: number): Promise<Feed> => {
    const server = await request<Feed>("/auth/notifications");
    if (accountId === undefined) return server;
    const community = await communityNotices();
    const items = [...server.items, ...community.items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { unread: server.unread + community.unread, items };
  },
  markRead: async (accountId?: number) => {
    if (accountId !== undefined) {
      // an older server has no community: that must not stop the rest
      await request<void>("/support/community/notifications/read", { method: "POST" }).catch(() => {});
    }
    await request<void>("/auth/notifications/read", { method: "POST" });
  },
};

/** "10 phút trước", "Hôm qua", or the date after a week. */
export function ago(iso: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} giờ trước`;
  const days = Math.floor(minutes / (24 * 60));
  return days === 1 ? "Hôm qua" : days < 7 ? `${days} ngày trước` : new Date(iso).toLocaleDateString("vi-VN");
}
