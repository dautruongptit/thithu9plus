import { request } from "./api";

export type Notice = { id: number; message: string; link: string | null; createdAt: string; unread: boolean };
export type Feed = { unread: number; items: Notice[] };

export const notifications = {
  feed: () => request<Feed>("/auth/notifications"),
  markRead: () => request<void>("/auth/notifications/read", { method: "POST" }),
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
