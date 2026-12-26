// Same-origin API client for the thithu9plus gateway (/api/*).
// Cookies (auth_token, refresh_token) are sent automatically; on a 401 we try
// /api/auth/refresh once, then replay the original request.

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type Options = {
  method?: string;
  body?: unknown;
  // internal: prevents infinite refresh loops
  _retried?: boolean;
};

// One refresh at a time, across calls and across tabs: the server accepts each refresh token once.
let refreshing: Promise<boolean> | null = null;
const callRefresh = () =>
  fetch("/api/auth/refresh", { method: "POST", credentials: "include" }).then((r) => r.ok, () => false);

function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    const run = async () => (navigator.locks ? await navigator.locks.request("st9-refresh", callRefresh) : callRefresh());
    refreshing = run().finally(() => { refreshing = null; });
  }
  return refreshing;
}

/** Used while signed out, so a 401 here is the answer and not an expired session. */
const NO_RENEW = new Set(["/auth/login", "/auth/register", "/auth/logout", "/auth/forgot-password", "/auth/reset-password"]);

export async function request<T>(path: string, opts: Options = {}): Promise<T> {
  const init: RequestInit = {
    method: opts.method ?? "GET",
    credentials: "include",
    headers: {},
  };
  if (opts.body !== undefined) {
    (init.headers as Record<string, string>)["Content-Type"] = "application/json";
    init.body = JSON.stringify(opts.body);
  }

  const res = await fetch(`/api${path}`, init);

  // The access token lasts 15 minutes: renew it once and replay. This includes /auth/me,
  // or reloading the page during an exam looks like being signed out.
  if (res.status === 401 && !opts._retried && !NO_RENEW.has(path)) {
    if (await refreshSession()) {
      return request<T>(path, { ...opts, _retried: true });
    }
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  const data = text ? JSON.parse(text) : undefined;

  if (!res.ok) {
    const code = (data && data.code) || "ERROR";
    const message = (data && data.message) || res.statusText;
    throw new ApiError(res.status, code, message);
  }
  return data as T;
}

/**
 * Sends a multipart form. The browser sets the Content-Type (with its boundary) itself.
 * Renews the session once on 401, like request(). The answer may not be JSON: the gateway
 * replies with an HTML page when a file is over its own limit.
 */
async function requestForm<T>(path: string, form: FormData): Promise<T> {
  const send = () => fetch(`/api${path}`, { method: "POST", credentials: "include", body: form });
  let res = await send();
  if (res.status === 401 && (await refreshSession())) res = await send();
  const data = await res.json().catch(() => undefined);
  if (!res.ok) {
    const fallback = res.status === 413 ? "Tệp quá lớn." : "Máy chủ đang gặp sự cố. Hãy thử lại sau.";
    throw new ApiError(res.status, data?.code ?? "ERROR", data?.message ?? fallback);
  }
  return data as T;
}

/* ---------- Types (mirror backend DTOs) ---------- */
// username and usernameChangeableAt are missing while the server runs the older API.
// usernameChangeableAt: null when the username may be changed now.
export type User = { id: number; email: string; name: string; role: string; username?: string | null; usernameChangeableAt?: string | null };
export type UserStatus = "ACTIVE" | "SUSPENDED" | "LOCKED";
export type AdminUser = { id: number; email: string; username: string | null; name: string; role: string; status: UserStatus; suspendedUntil: string | null; statusReason: string | null; statusChangedAt: string | null; createdAt: string };
export type Subject = { id: number; code: string; name: string };
export type Topic = { id: number; subjectId: number; code: string; name: string };
export type DocumentItem = {
  id: number; title: string; subject: string | null; topic: string | null;
  description: string | null; fileSize: number; contentType: string; downloads: number; createdAt: string;
};
export type School = {
  id: number; code: string; name: string; type: string | null; region: string | null;
  address: string | null; website: string | null; scores: number[];
  tuition: string | null; employmentRate: number | null; rating: number | null;
  review: string | null; description: string | null;
  // derived from majors (null/empty when the school has no majors yet)
  highlightMajor: string | null; highlightScore: number | null; highlightMethod: string | null;
  highlightCombos: string[]; highestScore: number | null; topCombos: string[]; majorsCount: number;
};
export type Major = {
  code: string; name: string; combos: string[]; method: string; // method: "THPT" | "TSA"
  score2024: number | null; score2025: number | null; delta: number | null;
  score2026?: number | null; // missing while the server runs the older API
};
export type SchoolDetail = {
  id: number; code: string; name: string; type: string | null; region: string | null;
  address: string | null; website: string | null; scores: number[];
  tuition: string | null; employmentRate: number | null; rating: number | null;
  review: string | null; description: string | null;
  highestScore2025: number | null; popularMin: number | null; popularMax: number | null;
  topCombos: string[]; majors: Major[];
};
/** Admin create/replace. PUT replaces every field, so send back the ones the form does not show. */
export type MajorInput = Omit<Major, "delta">;
export type SchoolInput = Pick<SchoolDetail, "code" | "name" | "type" | "region" | "address" | "website"
  | "scores" | "tuition" | "employmentRate" | "rating" | "review" | "description"> & { majors: MajorInput[] };
export type QuestionType = "MULTIPLE_CHOICE" | "TRUE_FALSE" | "SHORT_ANSWER";
export type RoomOption = { id: number; content: string; position: number };
// TRUE_FALSE: each option is one ý (statement). SHORT_ANSWER: options is empty (show a text box).
export type RoomQuestion = { questionId: number; topicId: number; type: QuestionType; content: string; difficulty: number; position: number; options: RoomOption[] };
export type Session = { id: number; startTime: string; durationSeconds: number; totalQuestions: number; status: string; questions: RoomQuestion[] };
export type ResultOption = { id: number; content: string; correct: boolean; position: number };
// TF: selectedOptionIds = ý marked Đúng, falseOptionIds = ý marked Sai; an option.correct=true means that ý's answer is "Đúng".
// SA: acceptedAnswers = accepted answers, textAnswer = the student's text. pointsRatio in [0,1] = fraction of the question's points earned.
export type ResultQuestion = { questionId: number; type: QuestionType; content: string; explanation: string | null; position: number; options: ResultOption[]; acceptedAnswers: string[]; selectedOptionIds: number[]; falseOptionIds: number[]; textAnswer: string | null; pointsRatio: number; points: number; correct: boolean; topicId?: number | null; difficulty?: number };
export type ExamResult = { id: number; score: number; correctCount: number; totalQuestions: number; durationSeconds: number; startTime: string; submittedAt: string | null; status: string; questions: ResultQuestion[]; title?: string | null; paperId?: number | null; subjectId?: number | null };
export type HistoryItem = { id: number; subject: Subject | null; score: number; correctCount: number; totalQuestions: number; status: string; startTime: string; submittedAt: string | null; title?: string | null; paperId?: number | null };

/** Bookmarks: document ids and school codes, newest first. */
export type SavedItems = { documents: number[]; schools: string[] };
export type TopicProgress = { id: number; name: string; correct: number; total: number };
/** scores: oldest first, at most the last ten. topics: weakest first. */
export type SubjectProgress = { subject: Subject; papers: number; average: number | null; best: number | null; scores: { id: number; score: number; submittedAt: string | null }[]; toReview: number; topics: TopicProgress[] };
/** Papers handed in blank are left out. */
export type Progress = { papers: number; subjects: SubjectProgress[] };
/** Without the solution: it comes back from answerReview. */
export type ReviewQuestion = { questionId: number; topic: string; type: QuestionType; content: string; wrongCount: number; options: RoomOption[] };
export type AnswerInput = { selectedOptionIds?: number[]; falseOptionIds?: number[]; textAnswer?: string };

/* ---------- Endpoints ---------- */
export const api = {
  auth: {
    register: (b: { email: string; password: string; name: string; acceptedTerms?: boolean }) => request<User>("/auth/register", { method: "POST", body: b }),
    /** `email` carries an email address or a username. */
    login: (b: { email: string; password: string }) => request<User>("/auth/login", { method: "POST", body: b }),
    logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),
    me: () => request<User>("/auth/me"),
    rename: (b: { name: string }) => request<User>("/auth/me", { method: "PUT", body: b }),
    changeEmail: (b: { email: string; currentPassword: string }) => request<User>("/auth/me/email", { method: "PUT", body: b }),
    changeUsername: (b: { username: string; currentPassword: string }) => request<User>("/auth/me/username", { method: "PUT", body: b }),
    changePassword: (b: { currentPassword: string; newPassword: string }) => request<User>("/auth/change-password", { method: "POST", body: b }),
    forgotPassword: (b: { email: string }) => request<{ message: string }>("/auth/forgot-password", { method: "POST", body: b }),
    resetPassword: (b: { token: string; password: string }) => request<{ message: string }>("/auth/reset-password", { method: "POST", body: b }),
    /** Administrators only: a one-time link to pass on to a student. Returns a path starting with "/#/". */
    resetLink: (b: { email: string }) => request<{ path: string }>("/auth/admin/reset-link", { method: "POST", body: b }),
    /** Administrators only. q matches part of the email, username or name; status is the one in force now. */
    users: (p: { q?: string; status?: UserStatus | ""; page?: number; size?: number }) => {
      const qs = new URLSearchParams();
      Object.entries(p).forEach(([k, v]) => { if (v !== undefined && v !== "") qs.set(k, String(v)); });
      const s = qs.toString();
      return request<{ items: AdminUser[]; total: number; page: number; size: number }>(`/auth/admin/users${s ? `?${s}` : ""}`);
    },
    /** Administrators only. reason is required unless ACTIVE; until (ISO time) is required for SUSPENDED. */
    setUserStatus: (id: number, b: { status: UserStatus; until?: string; reason?: string }) =>
      request<AdminUser>(`/auth/admin/users/${id}/status`, { method: "PUT", body: b }),
  },
  saved: {
    list: () => request<SavedItems>("/auth/saved"),
    set: (kind: keyof SavedItems, key: number | string, on: boolean) =>
      request<void>(`/auth/saved/${kind}/${encodeURIComponent(key)}`, { method: on ? "PUT" : "DELETE" }),
  },
  questions: {
    subjects: () => request<Subject[]>("/questions/subjects"),
    topics: (subjectId?: number) => request<Topic[]>(`/questions/topics${subjectId != null ? `?subjectId=${subjectId}` : ""}`),
  },
  exams: {
    generate: (b: { subjectId?: number; topics?: { topicId: number; count: number }[]; level?: number; levels?: number[]; count?: number; durationSeconds?: number }) =>
      request<Session>("/exams/generate", { method: "POST", body: b }),
    session: (id: number) => request<Session>(`/exams/sessions/${id}`),
    submit: (id: number, b: { answers: ({ questionId: number } & AnswerInput)[] }) =>
      request<ExamResult>(`/exams/sessions/${id}/submit`, { method: "POST", body: b }),
    result: (id: number) => request<ExamResult>(`/exams/sessions/${id}/result`),
    history: () => request<HistoryItem[]>("/exams/sessions"),
    progress: () => request<Progress>("/exams/progress"),
    review: (subjectId: number) => request<{ total: number; questions: ReviewQuestion[] }>(`/exams/review?subjectId=${subjectId}`),
    answerReview: (questionId: number, b: AnswerInput) => request<ResultQuestion>(`/exams/review/${questionId}`, { method: "POST", body: b }),
  },
  documents: {
    list: (params?: { subject?: string; q?: string }) => {
      const qs = new URLSearchParams();
      if (params?.subject) qs.set("subject", params.subject);
      if (params?.q) qs.set("q", params.q);
      const s = qs.toString();
      return request<DocumentItem[]>(`/documents${s ? `?${s}` : ""}`);
    },
    downloadUrl: (id: number) => `/api/documents/${id}/download`,
    /** Opens in the browser and is not counted as a download. */
    previewUrl: (id: number) => `/api/documents/${id}/download?inline=1`,
    /** Admin only. */
    upload: (b: { file: File; title: string; subject: string; topic: string; description: string }) => {
      const form = new FormData();
      Object.entries(b).forEach(([k, v]) => form.append(k, v));
      return requestForm<DocumentItem>("/documents", form);
    },
    remove: (id: number) => request<void>(`/documents/${id}`, { method: "DELETE" }),
  },
  schools: {
    list: (params?: { region?: string; q?: string }) => {
      const qs = new URLSearchParams();
      if (params?.region) qs.set("region", params.region);
      if (params?.q) qs.set("q", params.q);
      const s = qs.toString();
      return request<School[]>(`/schools${s ? `?${s}` : ""}`);
    },
    compare: (ids: number[]) => request<School[]>(`/schools/compare?ids=${ids.join(",")}`),
    detail: (code: string) => request<SchoolDetail>(`/schools/code/${encodeURIComponent(code)}`),
    /** Admin only. */
    create: (b: SchoolInput) => request<School>("/schools", { method: "POST", body: b }),
    update: (id: number, b: SchoolInput) => request<School>(`/schools/${id}`, { method: "PUT", body: b }),
    remove: (id: number) => request<void>(`/schools/${id}`, { method: "DELETE" }),
  },
};
