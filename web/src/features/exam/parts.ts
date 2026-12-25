/** The three parts of a THPT paper (from 2025), keyed by question type, in paper order. */
export const PARTS = ["MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER"] as const;
export type Part = (typeof PARTS)[number];

export const PART_NAME: Record<string, string> = { MULTIPLE_CHOICE: "Phần I", TRUE_FALSE: "Phần II", SHORT_ANSWER: "Phần III" };
export const PART_KIND: Record<string, string> = { MULTIPLE_CHOICE: "Nhiều lựa chọn", TRUE_FALSE: "Đúng/Sai", SHORT_ANSWER: "Trả lời ngắn" };
export const PART_HINT: Record<string, string> = {
  MULTIPLE_CHOICE: "Chọn một đáp án đúng.",
  TRUE_FALSE: "Chọn Đúng hoặc Sai cho từng ý a, b, c, d.",
  SHORT_ANSWER: "Tối đa 4 ký tự như trên phiếu: chữ số, dấu - và dấu phẩy.",
};
/** One colour per part so it is always clear which part you are in. */
export const PART_FILL: Record<string, string> = {
  MULTIPLE_CHOICE: "border-indigo-brand bg-indigo-brand text-white",
  TRUE_FALSE: "border-fuchsia-700 bg-fuchsia-700 text-white",
  SHORT_ANSWER: "border-sky-600 bg-sky-600 text-white",
};

export const partsOf = (qs: { type: string }[]) => PARTS.filter((p) => qs.some((q) => q.type === p));

/** 1-based number of question i inside its part, as printed on the paper. */
export const partNo = (qs: { type: string }[], i: number) => qs.slice(0, i + 1).filter((x) => x.type === qs[i].type).length;

/** Ý of a Đúng/Sai question already gets an a/b/c/d badge, so drop a typed "a)" prefix. */
export const stripLabel = (s: string) => s.replace(/^[a-d]\)\s*/, "");
