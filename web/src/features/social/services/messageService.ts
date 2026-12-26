import { commit, newId, now } from "../mocks/store";
import type { Attachment } from "@/features/community/types";
import { MESSAGE } from "../config";
import type { CommunityUser, Db, SharedPost } from "../types";
import { changeSettings, conversationOf, messageProblem, otherOf } from "./conversationService";
import { push } from "./notices";

export type Outgoing = { text: string; image?: Attachment | null; question?: SharedPost | null; replyToId?: string | null };

export function send(me: CommunityUser, conversationId: string, out: Outgoing) {
  const text = out.text.trim();
  if (!text && !out.image && !out.question) throw new Error("Hãy nhập tin nhắn.");
  if (text.length > MESSAGE.max) throw new Error(`Tin nhắn tối đa ${MESSAGE.max} ký tự.`);
  if (out.image && !out.image.type.startsWith("image/")) throw new Error("Chỉ gửi được ảnh.");
  commit((d) => {
    const c = conversationOf(d, me.id, conversationId);
    const other = otherOf(c, me.id);
    const problem = messageProblem(d, me.id, other);
    if (problem) throw new Error(problem);
    const replyToId = d.messages.some((m) => m.id === out.replyToId && m.conversationId === c.id) ? out.replyToId! : null;
    const at = now();
    d.messages.push({ id: newId("g"), conversationId: c.id, senderId: me.id, text, image: out.image ?? null, question: out.question ?? null, replyToId, createdAt: at, recalled: false, deletedFor: [] });
    changeSettings(d, c.id, me.id, { readAt: at, markedUnread: false, hiddenAt: null });
    // one waiting notice per conversation, however many messages
    d.notifications = d.notifications.filter((n) => !(n.type === "message" && n.userId === other && n.ref === c.id && n.unread));
    push(d, other, "message", me.id, c.id);
  });
}

const find = (d: Db, meId: string, messageId: string) => {
  const m = d.messages.find((x) => x.id === messageId);
  if (!m) throw new Error("Tin nhắn không còn tồn tại.");
  conversationOf(d, meId, m.conversationId);
  return m;
};

/** Takes the words back for both members; only the sender may. */
export function recall(me: CommunityUser, messageId: string) {
  commit((d) => {
    const m = find(d, me.id, messageId);
    if (m.senderId !== me.id) throw new Error("Bạn chỉ thu hồi được tin nhắn của mình.");
    Object.assign(m, { recalled: true, text: "", image: null, question: null });
  });
}

export function deleteForMe(me: CommunityUser, messageId: string) {
  commit((d) => {
    const m = find(d, me.id, messageId);
    if (!m.deletedFor.includes(me.id)) m.deletedFor.push(me.id);
  });
}
