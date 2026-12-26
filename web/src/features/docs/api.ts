// Library and detail calls. Downloads, previews and the admin calls stay in @/lib/api.
import { ApiError, request, type DocumentItem } from "@/lib/api";

/** grade, type, views and tags are missing when the server still runs the older API. */
export type LibraryDoc = DocumentItem & { grade?: number | null; type?: string | null; views?: number; tags?: string[] };
export type Sort = "newest" | "downloads" | "views" | "title";
export type Query = { subject: string | null; grade: number | null; type: string | null; sort: Sort; page: number; size: number };

export const GRADES = [10, 11, 12];
export const TYPES = ["Lý thuyết", "Bài tập", "Đề cương", "Đề thi", "Tài liệu ôn tập", "Tài liệu tham khảo"];

export async function listDocs(query: Query): Promise<{ items: LibraryDoc[]; total: number }> {
  const qs = new URLSearchParams({ sort: query.sort, page: String(query.page), size: String(query.size) });
  if (query.subject) qs.set("subject", query.subject);
  if (query.grade) qs.set("grade", String(query.grade));
  if (query.type) qs.set("type", query.type);
  const res = await fetch(`/api/documents?${qs}`);
  if (!res.ok) throw new ApiError(res.status, "ERROR", "Không tải được danh sách tài liệu.");
  const items: LibraryDoc[] = await res.json();
  const total = res.headers.get("X-Total-Count");
  if (total !== null) return { items, total: Number(total) };
  // Older server: it answered with the whole list, so cut the page here.
  const first = (query.page - 1) * query.size;
  return { items: items.slice(first, first + query.size), total: items.length };
}

/** The whole library in the chosen order: the filters allow several values, so they work in the browser. */
export async function listAllDocs(sort: Sort): Promise<LibraryDoc[]> {
  const all: LibraryDoc[] = [];
  for (let page = 1; ; page++) {
    const r = await listDocs({ subject: null, grade: null, type: null, sort, page, size: 100 });
    all.push(...r.items);
    if (!r.items.length || all.length >= r.total) return all;
  }
}

export const getDoc = (id: number) => request<LibraryDoc>(`/documents/${id}`);
export const relatedDocs = (id: number) => request<LibraryDoc[]>(`/documents/${id}/related`);
export const countView = (id: number) => request<void>(`/documents/${id}/view`, { method: "POST" });

export const fmtCount = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1) + "K" : String(n));

export function fmtSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}
