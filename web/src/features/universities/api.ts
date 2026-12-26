// Benchmark table and comparison. Saved schools and the admin calls stay in @/lib.
import { api, request, type Major, type SchoolDetail } from "@/lib/api";

export type Row = {
  schoolCode: string; schoolName: string; province: string | null; code: string; name: string; combos: string[];
  method: string; floorScore: number | null; score: number | null; quota: number | null; year: number | null;
};
export type Found = { items: Row[]; total: number; pages: number; options: { combos: string[]; provinces: string[]; groups: string[] } };
export type Filter = { q: string; year: string; method: string; combo: string; area: string; province: string; group: string; band: string };

export const NO_FILTER: Filter = { q: "", year: "", method: "", combo: "", area: "", province: "", group: "", band: "" };
export const PAGE_SIZE = 8;

export function searchMajors(f: Filter, sort: string, page: number, schools: string[] | null) {
  const qs = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE) });
  Object.entries(f).forEach(([k, v]) => { if (v) qs.set(k, v); });
  if (sort) qs.set("sort", sort);
  if (schools) qs.set("schools", schools.join(","));
  return request<Found>(`/schools/majors?${qs}`);
}

/** The extra figures are missing while the server still runs the older API. */
export type FullMajor = Major & { score2023?: number | null; floorScore?: number | null; quota?: number | null; group?: string };
export type FullSchool = Omit<SchoolDetail, "majors"> & { majors: FullMajor[] };
export const schoolDetail = (code: string): Promise<FullSchool> => api.schools.detail(code);

export const methodName = (m: string) => (m === "THPT" ? "Thi THPT QG" : m === "TSA" ? "Đánh giá tư duy (TSA)" : m);
export const points = (n: number | null | undefined) => (n == null ? "—" : n.toFixed(2));
export const COMPARE = "#/tra-cuu/so-sanh";
