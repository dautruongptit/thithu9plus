import { commit, db, newId, now } from "../mocks/store";
import { blockedEither, isBlocked } from "./relations";
import type { CommunityUser, Conversation, ConversationSettings, Db, Message } from "../types";

export const otherOf = (c: Conversation, meId: string) => (c.memberIds[0] === meId ? c.memberIds[1] : c.memberIds[0]);
export const between = (d: Db, a: string, b: string) => d.conversations.find((c) => c.memberIds.includes(a) && c.memberIds.includes(b));

/** Why `meId` may not send `otherId` a new message, or null when they may: anyone may, unless one blocked the other. */
export function messageProblem(d: Db, meId: string, otherId: string): string | null {
  if (meId === otherId) return "Bạn không thể nhắn tin cho chính mình.";
  if (!d.users.some((u) => u.id === otherId)) return "Thành viên không còn tồn tại.";
  if (blockedEither(d, meId, otherId)) return "Không thể nhắn tin vì một bên đã chặn bên kia.";
  return null;
}

/** The conversation, if `meId` is one of its two members. */
export function conversationOf(d: Db, meId: string, conversationId: string): Conversation {
  const c = d.conversations.find((x) => x.id === conversationId);
  if (!c || !c.memberIds.includes(meId)) throw new Error("Không tìm thấy cuộc trò chuyện.");
  return c;
}

export const settingsOf = (d: Db, conversationId: string, userId: string): ConversationSettings =>
  d.conversationSettings.find((s) => s.conversationId === conversationId && s.userId === userId)
  ?? { conversationId, userId, pinned: false, hiddenAt: null, markedUnread: false, readAt: "" };

export function changeSettings(d: Db, conversationId: string, userId: string, patch: Partial<ConversationSettings>) {
  const next = { ...settingsOf(d, conversationId, userId), ...patch };
  d.conversationSettings = [...d.conversationSettings.filter((s) => !(s.conversationId === conversationId && s.userId === userId)), next];
}

export const messagesFor = (d: Db, userId: string, conversationId: string): Message[] =>
  d.messages.filter((m) => m.conversationId === conversationId && !m.deletedFor.includes(userId)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

export function unreadIn(d: Db, userId: string, conversationId: string) {
  const { readAt } = settingsOf(d, conversationId, userId);
  return messagesFor(d, userId, conversationId).filter((m) => m.senderId !== userId && !m.recalled && m.createdAt > readAt).length;
}

export type InboxRow = { conversation: Conversation; other: CommunityUser; last: Message; unread: number; settings: ConversationSettings };

/** Pinned first, then the latest. A hidden conversation returns when something new is said in it. */
export function inbox(d: Db, userId: string): InboxRow[] {
  return d.conversations
    .filter((c) => c.memberIds.includes(userId))
    .flatMap((conversation) => {
      const last = messagesFor(d, userId, conversation.id).at(-1);
      const other = d.users.find((u) => u.id === otherOf(conversation, userId));
      const settings = settingsOf(d, conversation.id, userId);
      if (!last || !other || (settings.hiddenAt && last.createdAt <= settings.hiddenAt)) return [];
      return [{ conversation, other, last, unread: unreadIn(d, userId, conversation.id), settings }];
    })
    .sort((a, b) => Number(b.settings.pinned) - Number(a.settings.pinned) || b.last.createdAt.localeCompare(a.last.createdAt));
}

/** Conversations with something not yet read. A blocked member no longer counts. */
export const unreadTotal = (d: Db, userId: string) => inbox(d, userId).filter((r) => (r.unread || r.settings.markedUnread) && !isBlocked(d, userId, r.other.id)).length;

/** The talk with that member, started if they may be messaged. An old one opens even after a block. */
export function openConversation(me: CommunityUser, otherId: string): string {
  const existing = between(db(), me.id, otherId);
  if (existing) return existing.id;
  return commit((d) => {
    const problem = messageProblem(d, me.id, otherId);
    if (problem) throw new Error(problem);
    const id = newId("t");
    d.conversations.push({ id, memberIds: [me.id, otherId], createdAt: now() });
    return id;
  });
}

const mine = (me: CommunityUser, conversationId: string, patch: Partial<ConversationSettings>) =>
  commit((d) => { conversationOf(d, me.id, conversationId); changeSettings(d, conversationId, me.id, patch); });

export const setPinned = (me: CommunityUser, conversationId: string, pinned: boolean) => mine(me, conversationId, { pinned });
export const markUnread = (me: CommunityUser, conversationId: string) => mine(me, conversationId, { markedUnread: true });
export const hideConversation = (me: CommunityUser, conversationId: string) => mine(me, conversationId, { hiddenAt: now(), markedUnread: false, readAt: now() });

/** Opening a conversation reads it, and its bell notices with it. Writes only when something was unread. */
export function markConversationRead(me: CommunityUser, conversationId: string) {
  const d = db();
  const notice = (n: Db["notifications"][number]) => n.userId === me.id && n.type === "message" && n.ref === conversationId && n.unread;
  if (!unreadIn(d, me.id, conversationId) && !settingsOf(d, conversationId, me.id).markedUnread && !d.notifications.some(notice)) return;
  commit((draft) => {
    conversationOf(draft, me.id, conversationId);
    changeSettings(draft, conversationId, me.id, { readAt: now(), markedUnread: false });
    for (const n of draft.notifications) if (notice(n)) n.unread = false;
  });
}
