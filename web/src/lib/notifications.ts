import { request } from "./api";

export type Notice = { id: number; message: string; link: string | null; createdAt: string; unread: boolean };
export type Feed = { unread: number; items: Notice[] };

type Source = { list: (accountId: number) => Promise<Notice[]>; markRead: (accountId: number) => Promise<void> };
let source: Source | null = null;
/** The friends preview registers itself when it loads, so this file does not import it. */
export const addNoticeSource = (s: Source) => { source = s; };
const previewNotices = async (accountId: number): Promise<Notice[]> => {
  try {
    // spelled out so a build without the flag emits no chunk for it; fetched only in a browser that has used it
    if ((import.meta.env.DEV || import.meta.env.VITE_SOCIAL === "1") && !source && localStorage.getItem("st9_social")) await import("@/features/social/services/notices");
    return (await source?.list(accountId)) ?? [];
  } catch {
    return [];
  }
};

/** The community keeps its own notices; their ids turn negative so they never meet the account server's. */
const communityNotices = async (): Promise<Feed> => {
  try {
    const feed = await request<Feed>("/support/community/notifications");
    return { unread: feed.unread, items: feed.items.map((n) => ({ ...n, id: -n.id })) };
  } catch {
    return { unread: 0, items: [] };
  }
};

export const notifications = {
  /** The account's notices, the community's, and those of the preview while it is on. */
  feed: async (accountId?: number): Promise<Feed> => {
    const server = await request<Feed>("/auth/notifications");
    if (accountId === undefined) return server;
    const [community, preview] = await Promise.all([communityNotices(), previewNotices(accountId)]);
    const items = [...server.items, ...community.items, ...preview].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { unread: server.unread + community.unread + preview.filter((n) => n.unread).length, items };
  },
  markRead: async (accountId?: number) => {
    if (accountId !== undefined) {
      await source?.markRead(accountId);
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
