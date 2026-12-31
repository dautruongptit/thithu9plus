// Benchmark table and comparison. Saved schools and the admin calls stay in @/lib.
import { request } from "@/lib/api";

/** One line of a school in the lookup: a major at a campus, under a method, for an audience. */
export type Row = {
  campus: string; code: string; name: string; method: string; scale: number; audience: string; combos: string[];
  year: number | null; score: number | null; previous: number | null; quota: number | null; floorScore: number | null;
  others: number; // other lines of the same major, left for the detail page
};
export type Block = { code: string; name: string; province: string | null; count: number; more: boolean; quota: number | null; floorScore: number | null; rows: Row[] };
export type Found = { items: Block[]; total: number; pages: number; options: { combos: string[]; provinces: string[]; groups: string[]; methods: string[]; scales: number[] } };
export type Filter = { q: string; year: string; method: string; combo: string; area: string; province: string; group: string; from: string; to: string };

export const NO_FILTER: Filter = { q: "", year: "", method: "", combo: "", area: "", province: "", group: "", from: "", to: "" };

/** The first {@code size} matching schools. */
export function searchSchools(f: Filter, sort: string, size: number): Promise<Found> {
  const qs = new URLSearchParams({ size: String(size), sort });
  Object.entries(f).forEach(([k, v]) => { if (v) qs.set(k, v); });
  return request<Found>(`/schools/majors?${qs}`);
}

export type Cell = { score: number | null; quota: number | null; floorScore: number | null; combos: string[]; source: number | null; note: string | null };
export type Major = {
  campus: string; code: string; name: string; group: string; method: string; scale: number; audience: string; combos: string[];
  years: Partial<Record<string, Cell>>;
};
export type FullSchool = {
  id: number; code: string; name: string; type: string | null; region: string | null; address: string | null; website: string | null;
  tuition: string | null; description: string | null; topCombos: string[]; sources: string[]; majors: Major[];
};
export const schoolAdmissions = (code: string) => request<FullSchool>(`/schools/code/${encodeURIComponent(code)}/admissions`);

/** Methods are never mixed: their scores are not on the same footing. */
export const METHODS = [
  { code: "THPT", name: "Thi THPT QG" },
  { code: "THPT40", name: "Thi THPT (thang 40)" },
  { code: "HOCBA", name: "Học bạ" },
  { code: "VACT", name: "ĐGNL TP.HCM (V-ACT)" },
  { code: "HSA", name: "ĐGNL Hà Nội (HSA)" },
  { code: "TSA", name: "Đánh giá tư duy (TSA)" },
  { code: "SPT", name: "ĐGNL Sư phạm (SPT)" },
  { code: "VSAT", name: "V-SAT" },
  { code: "TONGHOP", name: "Xét tuyển tổng hợp" },
  { code: "KHAC", name: "Phương thức khác" },
];
export const methodName = (m: string) => METHODS.find((x) => x.code === m)?.name ?? m;
/** The admission years on file, newest first. */
export const YEARS = [2026, 2025, 2024] as const;
/** Two decimals, or as many as the school published (up to four): a cut-off is never rounded. */
export const points = (n: number | null | undefined) =>
  n == null ? "—" : n.toFixed([2, 3].find((d) => Math.abs(n * 10 ** d - Math.round(n * 10 ** d)) < 1e-6) ?? 4);
/** The campus, when it is not the main one. */
export const branch = (campus: string) => (campus === "Trụ sở chính" ? "" : campus);
export const lineKey = (m: { campus: string; code: string; name: string; method: string; scale: number; audience: string; combos: string[] }) =>
  [m.campus, m.code || m.name, m.method, m.scale, m.audience, m.combos.join()].join("|");
export const COMPARE = "#/tra-cuu/so-sanh";
