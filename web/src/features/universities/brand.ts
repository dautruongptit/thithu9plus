// How students know each school, by admission code. A school added later has neither
// a short name nor a logo file until it is listed here and in public/logos.
export const SHORT_NAMES: Record<string, string> = { BKA: "HUST", KHA: "NEU", NTH: "FTU", QHI: "UET", QSB: "HCMUT", DDK: "DUT" };

/** "Đại học Bách khoa Hà Nội (HUST)"; a name that already carries it is left alone. */
export function fullName(code: string, name: string): string {
  const short = SHORT_NAMES[code];
  return short && !name.includes(`(${short})`) ? `${name} (${short})` : name;
}
