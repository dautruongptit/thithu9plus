import type { MouseEvent, SyntheticEvent } from "react";
import { ApiError, request } from "@/lib/api";
import type { Answer, Attachment, CommunityNotice, Listing, LogEntry, ModStep, OwnAnswer, Overview, Post, Profile, Report, TargetType } from "./types";

const BASE = "/support/community";
const get = <T>(path: string) => request<T>(BASE + path);
const send = <T>(method: string, path: string, body?: unknown) => request<T>(BASE + path, { method, body });
const toggle = <T>(path: string, on: boolean) => send<T>(on ? "PUT" : "DELETE", path);

export type PostQuery = { author?: number; saved?: boolean; state?: string; days?: number; page?: number; size?: number };

export const community = {
  posts: (q: PostQuery) => {
    const qs = new URLSearchParams();
    Object.entries(q).forEach(([k, v]) => { if (v) qs.set(k, String(v)); });
    return get<Listing<Post>>(`/posts?${qs}`);
  },
  post: (id: number) => get<Post>(`/posts/${id}`),
  create: (content: string, fileIds: number[]) => send<Post>("POST", "/posts", { content, fileIds }),
  update: (id: number, content: string, fileIds: number[]) => send<Post>("PUT", `/posts/${id}`, { content, fileIds }),
  remove: (id: number) => send<void>("DELETE", `/posts/${id}`),
  like: (id: number, on: boolean) => toggle<Post>(`/posts/${id}/like`, on),
  save: (id: number, on: boolean) => toggle<Post>(`/posts/${id}/save`, on),

  // every change under a post answers with its whole thread
  answers: (postId: number) => get<Answer[]>(`/posts/${postId}/answers`),
  answer: (postId: number, content: string, fileIds: number[]) => send<Answer[]>("POST", `/posts/${postId}/answers`, { content, fileIds }),
  editAnswer: (id: number, content: string, fileIds: number[]) => send<Answer[]>("PUT", `/answers/${id}`, { content, fileIds }),
  removeAnswer: (id: number) => send<Answer[]>("DELETE", `/answers/${id}`),
  likeAnswer: (id: number, on: boolean) => toggle<Answer[]>(`/answers/${id}/like`, on),
  accept: (id: number, on: boolean) => toggle<Answer[]>(`/answers/${id}/accept`, on),
  verify: (id: number, on: boolean) => toggle<Answer[]>(`/answers/${id}/verify`, on),
  comment: (answerId: number, content: string, parentId: number | null) => send<Answer[]>("POST", `/answers/${answerId}/comments`, { content, parentId }),
  editComment: (id: number, content: string) => send<Answer[]>("PUT", `/comments/${id}`, { content }),
  removeComment: (id: number) => send<Answer[]>("DELETE", `/comments/${id}`),
  likeComment: (id: number, on: boolean) => toggle<Answer[]>(`/comments/${id}/like`, on),

  myAnswers: (page: number, size: number) => get<Listing<OwnAnswer>>(`/me/answers?page=${page}&size=${size}`),
  overview: () => get<Overview>("/overview"),
  member: (id: number) => get<Profile>(`/members/${id}`),
  upload: (name: string, data: string) => send<Attachment>("POST", "/files", { name, data }),

  notices: () => get<{ unread: number; items: CommunityNotice[] }>("/notifications"),
  readNotices: (id?: number) => send<void>("POST", "/notifications/read", id === undefined ? undefined : { id }),

  report: (targetType: TargetType, targetId: number, reason: string, description: string) =>
    send<void>("POST", "/reports", { targetType, targetId, reason, description }),
  reports: (open: boolean) => get<Report[]>(`/moderation/reports?open=${open}`),
  moderate: (id: number, step: ModStep) => send<void>("POST", `/moderation/reports/${id}`, { step }),
  log: () => get<LogEntry[]>("/moderation/log"),
};

export const avatarUrl = (id: number) => `/api${BASE}/members/${id}/avatar`;

/** Sends the files still only in the browser and points the text's references at the server's ids. */
export async function uploadAll(content: string, files: Attachment[]) {
  const fileIds: number[] = [];
  for (const f of files) {
    if (!f.url.startsWith("data:")) { fileIds.push(Number(f.id)); continue; }
    const kept = await community.upload(f.name, f.url);
    content = content.split(`(att:${f.id})`).join(`(att:${kept.id})`);
    fileIds.push(Number(kept.id));
  }
  return { content, fileIds };
}

/** Pictures and downloads do not renew an expired session by themselves; any request through request() does. */
const renewSession = () => request("/auth/me").then(() => {}, () => {});

export function retryImage(e: SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (img.dataset.retried || img.src.startsWith("data:")) return;
  img.dataset.retried = "1";
  void renewSession().then(() => { img.src = img.getAttribute("src")!; });
}

export function download(e: MouseEvent<HTMLAnchorElement>, file: Attachment) {
  if (file.url.startsWith("data:")) return;
  e.preventDefault();
  void renewSession().then(() => {
    const link = document.createElement("a");
    link.href = file.url;
    link.download = file.name;
    link.click();
  });
}

export function messageOf(e: unknown) {
  if (e instanceof ApiError) {
    // an older server has no such address at all
    if (e.status === 404 && e.code === "BAD_REQUEST") return "Máy chủ chưa hỗ trợ Cộng đồng.";
    return e.message;
  }
  if (e instanceof TypeError || e instanceof SyntaxError) return "Không kết nối được máy chủ. Hãy thử lại.";
  return e instanceof Error ? e.message : "Không thực hiện được.";
}
