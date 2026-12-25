/** Lower case words without Vietnamese accents or punctuation: "Đại học (Toán)" -> "dai hoc toan". */
export const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();

/** True when every word of the query starts some word of the texts ("hoa" finds "Hóa học", not "Bách khoa"). */
export function matches(query: string, ...texts: (string | null | undefined)[]): boolean {
  const all = " " + fold(texts.filter(Boolean).join(" "));
  const words = fold(query).split(" ").filter(Boolean);
  return words.length > 0 && words.every((w) => all.includes(" " + w));
}
