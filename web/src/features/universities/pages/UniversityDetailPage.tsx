import { useEffect, useMemo, useState } from "react";
import { Card, Crumbs, Chip, Icon, Page } from "@/components/common";
import { ApiError } from "@/lib/api";
import { useSaved } from "@/lib/saved";
import { METHODS, YEARS, maxOf, methodName, schoolDetail, type FullMajor, type FullSchool } from "../api";
import SourceNote from "../components/SourceNote";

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

const fmt = (n: number | null | undefined) => (n == null ? "—" : n.toFixed(2).replace(".", ","));

/** The newest year with a score among these majors, and the lowest and highest score of that year. */
function headline(rows: FullMajor[]) {
  for (const year of YEARS) {
    const scores = rows.map((m) => m[`score${year}`]).filter((x): x is number => x != null);
    if (scores.length) return { year, low: Math.min(...scores), high: Math.max(...scores) };
  }
  return null;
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
  const [school, setSchool] = useState<FullSchool | null | undefined>(undefined); // undefined=loading, null=not found
  const [error, setError] = useState<string | null>(null);
  const { isSaved, toggle } = useSaved();
  const [picked, setTab] = useState("THPT");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    setSchool(undefined);
    setError(null);
    schoolDetail(code)
      .then((d) => { if (active) setSchool(d); })
      .catch((e) => {
        if (!active) return;
        if (e instanceof ApiError && e.status === 404) setSchool(null);
        else { setSchool(null); setError(e instanceof ApiError ? e.message : "Không tải được dữ liệu trường."); }
      });
    return () => { active = false; };
  }, [code]);

  const methods = METHODS.filter((x) => school?.majors.some((m) => m.method === x.code));
  const tab = methods.some((x) => x.code === picked) ? picked : methods[0]?.code ?? "THPT";
  const ofTab = useMemo(() => (school?.majors ?? []).filter((m) => m.method === tab), [school, tab]);
  const majors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ofTab.filter((m) => !q || m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q));
  }, [ofTab, query]);
  const top = headline(ofTab);

  const fav = !!school && isSaved("schools", school.code);

  return (
    <Page title={school ? `Chi tiết ${school.name}` : "Chi tiết trường"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Crumbs items={[["Trang chủ", "#/"], ["Tra cứu điểm chuẩn", "#/tra-cuu"], [school?.name ?? "Chi tiết trường"]]} />
      </div>
      <div className="mt-1"><SourceNote /></div>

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

          {/* Headline stats of the chosen method: scales differ, so they are never mixed */}
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Stat icon="trend" label={`Điểm chuẩn cao nhất (${top?.year ?? "—"}, thang ${maxOf(tab)})`} value={fmt(top?.high)} />
            <Stat icon="cal" label="Khoảng điểm chuẩn" value={top ? `${fmt(top.low)} – ${fmt(top.high)}` : "—"} />
            <Stat icon="filter" label="Khối thi chính" value={school.topCombos.length ? school.topCombos.join(", ") : "—"} />
          </div>

          {/* Per-major benchmark table */}
          <Card className="mt-6 p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-xl">Bảng điểm chuẩn các ngành</h2>
                <p className="mt-1 text-sm text-slate-500">Tra cứu theo tên ngành, mã ngành hoặc phương thức xét tuyển.</p>
              </div>
              <div className="inline-flex flex-wrap self-start rounded-xl border border-line bg-slate-50 p-1">
                {methods.map((x) => (
                  <button key={x.code} type="button" aria-pressed={tab === x.code} onClick={() => setTab(x.code)}
                    className={`min-h-11 rounded-lg px-3 py-1.5 text-sm font-bold ${tab === x.code ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>{x.name}</button>
                ))}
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
                <p className="max-w-sm text-sm text-slate-500">{query.trim() ? "Thử từ khóa khác." : `Chưa có ngành xét tuyển theo phương thức ${methodName(tab)}.`}</p>
              </div>
            ) : (
              <div className="relative mt-4 overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left">
                  <caption className="sr-only">Bảng điểm chuẩn các ngành</caption>
                  <thead>
                    <tr className="border-b border-line text-sm text-slate-500">
                      <th scope="col" className="p-3">Mã ngành</th>
                      <th scope="col" className="p-3">Tên ngành đào tạo</th>
                      <th scope="col" className="p-3">Khối thi</th>
                      <th scope="col" className="p-3 text-right">Chỉ tiêu 2026</th>
                      <th scope="col" className="p-3 text-right">Điểm 2024</th>
                      <th scope="col" className="p-3 text-right">Điểm 2025</th>
                      <th scope="col" className="p-3 text-right">Điểm 2026</th>
                    </tr>
                  </thead>
                  <tbody>
                    {majors.map((m: FullMajor) => (
                      <tr key={m.code} className="border-b border-line last:border-0">
                        <td className="p-3 font-mono text-sm font-bold text-indigo-brand">{m.code}</td>
                        <td className="p-3 font-semibold">{m.name}</td>
                        <td className="p-3"><div className="flex flex-wrap gap-1">{m.combos.map((c) => <Chip key={c}>{c}</Chip>)}</div></td>
                        <td className="p-3 text-right font-mono">{m.quota ?? "—"}</td>
                        <td className="p-3 text-right font-mono">{fmt(m.score2024)}</td>
                        <td className="p-3 text-right font-mono font-bold">{fmt(m.score2025)}</td>
                        <td className="p-3 text-right font-mono font-bold">{fmt(m.score2026)}</td>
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
