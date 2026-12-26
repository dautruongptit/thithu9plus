// What /api/support/community answers.

export type Role = "student" | "teacher" | "admin";
export type Member = { id: number; name: string; role: Role; hasAvatar: boolean };
/** A picture or document. Before it is sent, url is a data address; afterwards the server's. */
export type Attachment = { id: string; name: string; type: string; size: number; url: string };

export type Post = {
  id: number; author: Member; title: string; content: string; files: Attachment[]; createdAt: string; updatedAt: string;
  likeCount: number; answerCount: number; liked: boolean; saved: boolean; acceptedAnswerId: number | null; locked: boolean;
};
export type Comment = { id: number; author: Member; content: string; parentId: number | null; createdAt: string; likeCount: number; liked: boolean };
export type Answer = {
  id: number; postId: number; author: Member; content: string; files: Attachment[]; createdAt: string; updatedAt: string;
  likeCount: number; liked: boolean; accepted: boolean; verified: boolean; verifiedBy: Member | null; comments: Comment[];
};
export type OwnAnswer = {
  id: number; postId: number; postTitle: string; content: string; files: Attachment[]; createdAt: string;
  likeCount: number; accepted: boolean; verified: boolean;
};

export type Listing<T> = { items: T[]; total: number; page: number; size: number };
export type Overview = { top: { member: Member; points: number }[]; featured: { id: number; title: string }[] };
export type Profile = {
  member: Member; joinedAt: string; points: number; badges: string[];
  /** Filled only when the member shows their profile to everyone. */
  about: { bio: string | null; facebook: string | null; instagram: string | null; tiktok: string | null; threads: string | null; birthDate: string | null };
};
export type CommunityNotice = { id: number; message: string; link: string; createdAt: string; unread: boolean };

export type TargetType = "post" | "answer" | "comment" | "user";
export type ModStep = "accept" | "reject" | "hide" | "restore" | "lock" | "unlock";
export type Report = {
  id: number; targetType: TargetType; targetId: number; reason: string; description: string; status: "open" | "accepted" | "rejected";
  createdAt: string; reporter: Member; moderator: Member | null;
  target: { text: string; author: Member | null; postId: number | null; hidden: boolean; locked: boolean; exists: boolean };
};
export type LogEntry = { id: number; action: ModStep; targetType: TargetType; moderator: Member; createdAt: string; text: string };
