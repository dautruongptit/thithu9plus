// What /api/support/social answers.
import type { Attachment, Member } from "@/features/community/types";

export type RelationState = "self" | "none" | "sent" | "received" | "friends" | "blocked";
export type Relation = { state: RelationState; blockedByMe: boolean; mutualCount: number; mutualNames: string[]; problem: string | null };
/** A member in a list; `since` is when what the list is about happened. */
export type Person = { member: Member; since: string | null; mutualCount: number; state: RelationState | null };
export type Requests = { received: Person[]; sent: Person[] };

export type Audience = "everyone" | "friends" | "me";
export type RequestFrom = "everyone" | "friends-of-friends" | "nobody";
export type Settings = { friendList: Audience; friendRequests: RequestFrom; suggest: boolean };
export type Counts = { requests: number; messages: number };

export type Message = {
  id: number; mine: boolean; text: string; image: Attachment | null; post: { id: number; title: string } | null;
  /** A post was shared that this reader cannot open. */
  postGone: boolean;
  replyTo: { id: number; text: string } | null; recalled: boolean; createdAt: string;
};
export type Conversation = { id: number; other: Member; last: Message; unread: number; pinned: boolean; markedUnread: boolean };
export type Chat = {
  id: number; other: Member; pinned: boolean; problem: string | null; blockedByMe: boolean;
  /** The newest message the other member has read. */
  seenId: number;
  messages: Message[]; hasMore: boolean;
};
