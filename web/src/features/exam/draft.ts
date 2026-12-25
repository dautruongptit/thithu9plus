/**
 * The unfinished exam, kept in this browser so a reload or a closed tab loses nothing.
 * Questions and the official clock stay on the server; only the answers live here.
 */
export type Answers = {
  /** Phần I: chosen option. Phần II: ý marked Đúng. */
  chosen: Record<number, number[]>;
  /** Phần II: ý marked Sai. */
  wrong: Record<number, number[]>;
  /** Phần III: typed answer. */
  text: Record<number, string>;
};
export type Draft = Answers & {
  sessionId: number;
  subject: string;
  durationSeconds: number;
  /** Device time when the paper arrived; elapsed time is measured from it, so a wrong device clock does not matter. */
  receivedAt: number;
  flags: number[];
  current: number;
  /** The student left the room on purpose: offer to resume instead of reopening it. */
  paused: boolean;
};

const key = (userId: number) => `exam-draft:${userId}`;

export function loadDraft(userId: number): Draft | null {
  try {
    const raw = localStorage.getItem(key(userId));
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses to store it (private mode, storage full). */
export function saveDraft(userId: number, draft: Draft): boolean {
  try {
    localStorage.setItem(key(userId), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(userId: number) {
  try {
    localStorage.removeItem(key(userId));
  } catch {
    // nothing stored
  }
}

export const secondsLeft = (d: { durationSeconds: number; receivedAt: number }, now: number) =>
  Math.max(0, d.durationSeconds - Math.floor((now - d.receivedAt) / 1000));

export const isAnswered = (q: { questionId: number; type: string }, a: Answers) => {
  if (q.type === "SHORT_ANSWER") return (a.text[q.questionId] ?? "").trim() !== "";
  if (q.type === "TRUE_FALSE") return (a.chosen[q.questionId]?.length ?? 0) + (a.wrong[q.questionId]?.length ?? 0) > 0;
  return (a.chosen[q.questionId]?.length ?? 0) > 0;
};
