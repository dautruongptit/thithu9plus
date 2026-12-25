/** Lower case without Vietnamese accents, so "toan" finds "Toán" and "dai hoc" finds "Đại học". */
export const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").trim();

/** True when every word of the query appears somewhere in the given texts. */
export function matches(query: string, ...texts: (string | null | undefined)[]): boolean {
  const all = fold(texts.filter(Boolean).join(" "));
  return fold(query).split(/\s+/).every((w) => all.includes(w));
}
