import { useEffect, useMemo, useState } from "react";
import { Card, Chip, Icon, Page } from "@/components/common";
import { api, ApiError, type Major, type SchoolDetail } from "@/lib/api";
import { useSaved } from "@/lib/saved";

/** Reads the school code from the hash: #/tra-cuu/BKA -> "BKA". */
function useCodeFromHash(): string {
  const parse = () => decodeURIComponent((location.hash.replace(/^#/, "").split("/")[2] ?? "").trim());
  const [code, setCode] = useState(parse);
  useEffect(() => {
    const f = () => setCode(parse());
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return code;
}

const SampleBadge = () => (
  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-700">DỮ LIỆU MẪU</span>
);

const fmt = (n: number | null) => (n == null ? "—" : n.toFixed(1).replace(".", ","));

function Delta({ d }: { d: number | null }) {
  if (d == null || d === 0) return <span className="font-semibold text-slate-400">Ổn định</span>;
  const up = d > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 font-mono font-bold ${up ? "text-emerald-600" : "text-coral"}`}>
      {up ? "+" : "−"}{Math.abs(d).toFixed(1).replace(".", ",")}
    </span>
  );
}

function Stat({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <Card className="flex items-center justify-between gap-3 p-5">
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <p className="text-sm text-slate-500">{label}</p>
        <p className={`mt-1 font-mono font-bold ${value.length > 14 ? "text-xl" : "text-3xl"}`}>{value}</p>
      </div>
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n={icon} /></span>
    </Card>
  );
}

function webHref(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export default function UniversityDetailPage() {
  const code = useCodeFromHash();
  const [school, setSchool] = useState<SchoolDetail | null | undefined>(undefined); // undefined=loading, null=not found
  const [error, setError] = useState<string | null>(null);
  const { isSaved, toggle } = useSaved();
  const [tab, setTab] = useState<"THPT" | "TSA">("THPT");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    setSchool(undefined);
    setError(null);
    api.schools.detail(code)
      .then((d) => { if (active) setSchool(d); })
      .catch((e) => {
        if (!active) return;
        if (e instanceof ApiError && e.status === 404) setSchool(null);
        else { setSchool(null); setError(e instanceof ApiError ? e.message : "Không tải được dữ liệu trường."); }
      });
    return () => { active = false; };
  }, [code]);

  const majors = useMemo(() => {
    const list = school?.majors ?? [];
    const q = query.trim().toLowerCase();
    return list
      .filter((m) => m.method === tab)
      .filter((m) => !q || m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q));
  }, [school, tab, query]);

  const fav = !!school && isSaved("schools", school.code);

  return (
    <Page title={school ? `Chi tiết ${school.name}` : "Chi tiết trường"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <a href="#/tra-cuu" className="inline-flex items-center gap-2 min-h-11 rounded-xl border border-line bg-white px-4 py-2 text-sm font-bold hover:bg-slate-50">
          <Icon n="left" className="size-4" />Danh sách trường
        </a>
        <SampleBadge />
      </div>

      {school === undefined ? (
        <Card className="mt-6 p-10 text-center text-slate-500">Đang tải dữ liệu trường…</Card>
      ) : school === null ? (
        <Card className="mt-6 flex flex-col items-center gap-3 p-12 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="cap" /></span>
          <h1 className="text-xl">Chưa có dữ liệu cho trường {code ? `"${code}"` : "này"}</h1>
          <p className="max-w-md text-sm text-slate-500">{error ?? "Không tìm thấy trường. Quay lại danh sách để xem các trường khác."}</p>
        </Card>
      ) : (
        <>
          {/* Header */}
          <Card className="mt-6 p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row">
                <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="cap" /></span>
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip tone="indigo">{school.code}</Chip>
                    {school.type && <Chip>{school.type}</Chip>}
                  </div>
                  <h1 className="mt-2 text-2xl md:text-3xl">{school.name}</h1>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                    {school.address && <span className="flex items-center gap-1.5"><Icon n="pin" className="size-4" />{school.address}</span>}
                    {!school.address && school.region && <span className="flex items-center gap-1.5"><Icon n="pin" className="size-4" />{school.region}</span>}
                    {school.website && <a href={webHref(school.website)} target="_blank" rel="noopener noreferrer" className="flex min-h-11 min-w-0 items-center gap-1.5 break-all font-semibold text-indigo-brand hover:underline"><Icon n="trend" className="size-4" />{school.website}</a>}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void toggle("schools", school.code)} aria-pressed={fav}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold ${fav ? "border-coral bg-red-50 text-coral" : "border-line bg-white hover:bg-slate-50"}`}>
                  <Icon n="bookmark" className="size-4" fill={fav} />Yêu thích
                </button>
                <a href="#/tra-cuu" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-brand px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
                  <Icon n="trend" className="size-4" />So sánh trường
                </a>
              </div>
            </div>
            {school.description && <p className="mt-4 text-sm text-slate-600">{school.description}</p>}
          </Card>

          {/* Headline stats (THPT only, from the API) */}
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Stat icon="trend" label="Điểm chuẩn cao nhất (2025)" value={fmt(school.highestScore2025)} />
            <Stat icon="cal" label="Mức điểm phổ biến"
              value={school.popularMin != null && school.popularMax != null ? `${fmt(school.popularMin)} – ${fmt(school.popularMax)}` : "—"} />
            <Stat icon="filter" label="Tổ hợp xét tuyển chính" value={school.topCombos.length ? school.topCombos.join(", ") : "—"} />
          </div>

          {/* Per-major benchmark table */}
          <Card className="mt-6 p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-xl">Bảng điểm chuẩn các ngành</h2>
                <p className="mt-1 text-sm text-slate-500">Tra cứu theo tên ngành, mã ngành hoặc phương thức xét tuyển.</p>
              </div>
              <div className="inline-flex flex-wrap self-start rounded-xl border border-line bg-slate-50 p-1">
                <button type="button" aria-pressed={tab === "THPT"} onClick={() => setTab("THPT")} className={`min-h-11 rounded-lg px-3 py-1.5 text-sm font-bold ${tab === "THPT" ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>Điểm thi THPT</button>
                <button type="button" aria-pressed={tab === "TSA"} onClick={() => setTab("TSA")} className={`min-h-11 rounded-lg px-3 py-1.5 text-sm font-bold ${tab === "TSA" ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>Đánh giá tư duy (TSA)</button>
              </div>
            </div>
            <label className="relative mt-4 block max-w-sm">
              <span className="sr-only">Tìm ngành</span>
              <Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm tên ngành hoặc mã ngành (IT1, EE2...)"
                className="h-11 w-full rounded-xl border border-line bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-indigo-brand focus:bg-white" />
            </label>

            {majors.length === 0 ? (
              <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line py-12 text-center">
                <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="file" /></span>
                <p className="text-base font-bold">Không có ngành phù hợp</p>
                <p className="max-w-sm text-sm text-slate-500">{query.trim() ? "Thử từ khóa khác." : `Chưa có ngành xét tuyển theo ${tab === "THPT" ? "điểm thi THPT" : "đánh giá tư duy"}.`}</p>
              </div>
            ) : (
              <div className="relative mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <caption className="sr-only">Bảng điểm chuẩn các ngành</caption>
                  <thead>
                    <tr className="border-b border-line text-sm text-slate-500">
                      <th scope="col" className="p-3">Mã ngành</th>
                      <th scope="col" className="p-3">Tên ngành đào tạo</th>
                      <th scope="col" className="p-3">Tổ hợp</th>
                      <th scope="col" className="p-3 text-right">Điểm 2024</th>
                      <th scope="col" className="p-3 text-right">Điểm 2025</th>
                      <th scope="col" className="p-3 text-right">So với 2024</th>
                    </tr>
                  </thead>
                  <tbody>
                    {majors.map((m: Major) => (
                      <tr key={m.code} className="border-b border-line last:border-0">
                        <td className="p-3 font-mono text-sm font-bold text-indigo-brand">{m.code}</td>
                        <td className="p-3 font-semibold">{m.name}</td>
                        <td className="p-3"><div className="flex flex-wrap gap-1">{m.combos.map((c) => <Chip key={c}>{c}</Chip>)}</div></td>
                        <td className="p-3 text-right font-mono">{fmt(m.score2024)}</td>
                        <td className="p-3 text-right font-mono font-bold">{fmt(m.score2025)}</td>
                        <td className="p-3 text-right"><Delta d={m.delta} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </Page>
  );
}
