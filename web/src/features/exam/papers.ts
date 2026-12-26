import { request, type Session } from "@/lib/api";

export const EXAM_TYPES = {
  mock: "Đề thi thử",
  official: "Đề thi chính thức các năm trước",
  reference: "Đề tham khảo Bộ GD&ĐT",
  school: "Đề thi từ các trường THPT",
} as const;
export type ExamType = keyof typeof EXAM_TYPES;
export const LEVELS = ["Cơ bản", "Trung bình", "Nâng cao"] as const;
export type Level = (typeof LEVELS)[number];

/** Structure per Quyết định 764/QĐ-BGDĐT (THPT from 2025). */
export const EXAM_SUBJECTS = [
  { code: "TOAN", name: "Toán", minutes: 90, p1: 12, p2: 4, p3: 6, shortPoints: 0.5 },
  { code: "VATLI", name: "Vật lí", minutes: 50, p1: 18, p2: 4, p3: 6, shortPoints: 0.25 },
  { code: "HOA", name: "Hóa học", minutes: 50, p1: 18, p2: 4, p3: 6, shortPoints: 0.25 },
  { code: "SINH", name: "Sinh học", minutes: 50, p1: 18, p2: 4, p3: 6, shortPoints: 0.25 },
  { code: "ANH", name: "Tiếng Anh", minutes: 50, p1: 40, p2: 0, p3: 0, shortPoints: 0 },
  { code: "SU", name: "Lịch sử", minutes: 50, p1: 24, p2: 4, p3: 0, shortPoints: 0 },
] as const;
export type ExamSubject = (typeof EXAM_SUBJECTS)[number];

export type Paper = {
  id: number; title: string; subject: ExamSubject; year: number; type: ExamType;
  /** Empty for real exam papers, which carry no difficulty rating. */
  level: Level | ""; source: string; attempts: number; questionCount: number; minutes: number;
};

type PaperSummary = Omit<Paper, "subject"> & { subjectCode: string };

export const paperApi = {
  list: async (): Promise<Paper[]> =>
    (await request<PaperSummary[]>("/exams/papers")).flatMap((p) => {
      const subject = EXAM_SUBJECTS.find((s) => s.code === p.subjectCode);
      return subject ? [{ ...p, subject }] : [];
    }),
  start: (id: number) => request<Session>(`/exams/papers/${id}/start`, { method: "POST" }),
};
