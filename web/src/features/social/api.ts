import { request } from "@/lib/api";
import type { Chat, Conversation, Counts, Message, Person, Relation, Requests, Settings } from "./types";

const BASE = "/support/social";
const get = <T>(path: string) => request<T>(BASE + path);
const send = <T>(method: string, path: string, body?: unknown) => request<T>(BASE + path, { method, body });

export const social = {
  counts: () => get<Counts>("/counts"),
  search: (words: string) => get<Person[]>(`/members?q=${encodeURIComponent(words)}`),
  relation: (userId: number) => get<Relation>(`/members/${userId}`),
  friends: (userId?: number) => get<Person[]>(userId ? `/friends?user=${userId}` : "/friends"),
  requests: () => get<Requests>("/requests"),
  suggestions: () => get<Person[]>("/suggestions"),

  // each answers with where the two members now stand
  request: (userId: number) => send<Relation>("PUT", `/requests/${userId}`),
  cancel: (userId: number) => send<Relation>("DELETE", `/requests/${userId}`),
  accept: (userId: number) => send<Relation>("POST", `/requests/${userId}/accept`),
  decline: (userId: number) => send<Relation>("POST", `/requests/${userId}/decline`),
  unfriend: (userId: number) => send<Relation>("DELETE", `/friends/${userId}`),
  block: (userId: number) => send<Relation>("PUT", `/blocks/${userId}`),
  unblock: (userId: number) => send<Relation>("DELETE", `/blocks/${userId}`),
  blocks: () => get<Person[]>("/blocks"),

  settings: () => get<Settings>("/settings"),
  saveSettings: (settings: Settings) => send<Settings>("PUT", "/settings", settings),

  conversations: () => get<Conversation[]>("/conversations"),
  open: (userId: number) => send<{ id: number }>("PUT", `/conversations/with/${userId}`),
  chat: (id: number, size: number) => get<Chat>(`/conversations/${id}?size=${size}`),
  send: (id: number, message: { text: string; fileId?: number; postId?: number; replyToId?: number | null }) =>
    send<Message>("POST", `/conversations/${id}/messages`, message),
  read: (id: number) => send<void>("POST", `/conversations/${id}/read`),
  change: (id: number, state: { pinned?: boolean; unread?: boolean; hidden?: boolean }) => send<void>("PUT", `/conversations/${id}/state`, state),
  recall: (messageId: number) => send<void>("POST", `/messages/${messageId}/recall`),
  remove: (messageId: number) => send<void>("DELETE", `/messages/${messageId}`),
};
