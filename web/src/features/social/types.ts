import type { Attachment } from "@/features/community/types";

// Everything here belongs to the preview: it lives in this browser and never reaches a server.
export type Role = "student" | "teacher" | "expert" | "admin";
export type Grade = 10 | 11 | 12;
/** What the account page says about its owner. */
export type PersonalInfo = { bio: string; birthDay: string; facebook: string; instagram: string; tiktok: string; threads: string };
/** A member as the preview knows them: "u12" for a real account, "m3" for a sample one. */
export type CommunityUser = { id: string; name: string; role: Role; grade: Grade | null; communityBio: string; joinedAt: string; info?: PersonalInfo };
export type NoticeType = "follow" | "friend-request" | "friend-accept" | "message";
export type SocialNotice = { id: string; userId: string; type: NoticeType; actorId: string; createdAt: string; unread: boolean; ref?: string };

export type Audience = "everyone" | "friends" | "me";
export type RequestFrom = "everyone" | "friends-of-friends" | "nobody";
export type MessageFrom = "friends" | "everyone" | "nobody";

export type Privacy = {
  /** Also the account's "who sees my information" on the profile page: one setting, two places. */
  profile: Audience;
  followList: Audience;
  /** The activity tab and the recent activity on the profile. */
  activity: Audience;
  friendList: Audience;
  allowFollow: boolean;
  friendRequests: RequestFrom;
  messages: MessageFrom;
  /** May appear in other members' friend suggestions. */
  suggest: boolean;
};

export type Follow = { followerId: string; followeeId: string; createdAt: string };
export type Block = { blockerId: string; blockedId: string; createdAt: string };
/** One record for each pair of members, whoever asked. */
export type Friendship = { id: string; requesterId: string; addresseeId: string; status: "pending" | "accepted"; createdAt: string; updatedAt: string };

export type Conversation = { id: string; memberIds: [string, string]; createdAt: string };
/** What one member did with a conversation; the other member sees none of it. */
export type ConversationSettings = { conversationId: string; userId: string; pinned: boolean; hiddenAt: string | null; markedUnread: boolean; readAt: string };
/** A post sent in a message: its number and the title it had then. */
export type SharedPost = { id: number; title: string };
export type Message = {
  id: string; conversationId: string; senderId: string; text: string; image: Attachment | null; question: SharedPost | null;
  replyToId: string | null; createdAt: string; recalled: boolean; deletedFor: string[];
};

export type Db = {
  version: number;
  users: CommunityUser[];
  notifications: SocialNotice[];
  follows: Follow[];
  blocks: Block[];
  privacy: Record<string, Partial<Privacy>>;
  friendships: Friendship[];
  conversations: Conversation[];
  conversationSettings: ConversationSettings[];
  messages: Message[];
};
