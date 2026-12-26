import { remembersPreferences } from "@/lib/consent";

/** Exam-room background, remembered on this browser. Dark ("Focus Dark Mode", design 2b) unless chosen otherwise. */
export type ExamTheme = "dark" | "light";
const KEY = "st9_exam_theme";

export const examTheme = (): ExamTheme => {
  try { return localStorage.getItem(KEY) === "light" ? "light" : "dark"; } catch { return "dark"; }
};
export const saveExamTheme = (t: ExamTheme) => {
  if (!remembersPreferences()) return;
  try { localStorage.setItem(KEY, t); } catch { /* private mode: the choice lasts for this visit */ }
};
