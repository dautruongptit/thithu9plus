// Benchmark table and comparison. Saved schools and the admin calls stay in @/lib.
import { api, request, type Major, type SchoolDetail } from "@/lib/api";

export type Row = {
  schoolCode: string; schoolName: string; province: string | null; code: string; name: string; combos: string[];
  method: string; floorScore: number | null; score: number | null; quota: number | null; year: number | null;
};
export type Found = { items: Row[]; total: number; pages: number; options: { combos: string[]; provinces: string[]; groups: string[] } };
export type Filter = { q: string; year: string; method: string; combo: string; area: string; province: string; group: string; band: string };

export const NO_FILTER: Filter = { q: "", year: "", method: "", combo: "", area: "", province: "", group: "", band: "" };
/** Every matching major: the lookup groups them by school, so it needs the whole list, not one page. */
export async function searchAllMajors(f: Filter): Promise<{ items: Row[]; options: Found["options"] }> {
  const at = (page: number) => {
    const qs = new URLSearchParams({ page: String(page), size: "100" });
    Object.entries(f).forEach(([k, v]) => { if (v) qs.set(k, v); });
    return request<Found>(`/schools/majors?${qs}`);
  };
  const first = await at(1);
  const rest = await Promise.all(Array.from({ length: first.pages - 1 }, (_, i) => at(i + 2)));
  return { items: [first, ...rest].flatMap((r) => r.items), options: first.options };
}

/** The extra figures are missing while the server still runs the older API. */
export type FullMajor = Major & { score2023?: number | null; floorScore?: number | null; quota?: number | null; group?: string };
export type FullSchool = Omit<SchoolDetail, "majors"> & { majors: FullMajor[] };
export const schoolDetail = (code: string): Promise<FullSchool> => api.schools.detail(code);

/** Each method has its own scale, so results of different methods are never mixed. */
export const METHODS = [
  { code: "THPT", name: "Thi THPT QG", max: 30 },
  { code: "THPT40", name: "Thi THPT (thang 40)", max: 40 },
  { code: "TSA", name: "Đánh giá tư duy (TSA)", max: 100 },
  { code: "TONGHOP", name: "Xét tuyển tổng hợp", max: 100 },
];
export const methodName = (m: string) => METHODS.find((x) => x.code === m)?.name ?? m;
export const maxOf = (m: string) => METHODS.find((x) => x.code === m)?.max ?? 100;
/** The admission years on file, newest first. */
export const YEARS = [2026, 2025, 2024] as const;
export const points = (n: number | null | undefined) => (n == null ? "—" : n.toFixed(2));
export const COMPARE = "#/tra-cuu/so-sanh";
