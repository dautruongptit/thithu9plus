import { useEffect, useMemo, useState } from "react";
import { Card, Crumbs, Chip, Icon, Page } from "@/components/common";
import { ApiError } from "@/lib/api";
import { useSaved } from "@/lib/saved";
import { METHODS, YEARS, branch, lineKey, methodName, points, schoolAdmissions, type Cell, type FullSchool, type Major } from "../api";
import { fullName } from "../brand";
import SchoolLogo from "../components/SchoolLogo";
import SourceNote from "../components/SourceNote";

/** Reads the school code from the hash: #/tra-cuu/BKA?pt=TSA -> "BKA". */
function useCodeFromHash(): string {
  const parse = () => decodeURIComponent((location.hash.replace(/^#/, "").split("?")[0].split("/")[2] ?? "").trim());
  const [code, setCode] = useState(parse);
  useEffect(() => {
    const f = () => setCode(parse());
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return code;
}

const fmt = (n: number | null | undefined) => points(n).replace(".", ",");

/** The scale most of these lines use: one method can be scored out of several totals. */
function mainScale(rows: Major[]): number {
  const uses = new Map<number, number>();
  rows.forEach((m) => uses.set(m.scale, (uses.get(m.scale) ?? 0) + 1));
  return [...uses].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 30;
}

/** The newest year with a score among these lines, and the lowest and highest score of that year. */
function headline(rows: Major[]) {
  for (const year of YEARS) {
    const scores = rows.map((m) => m.years[year]?.score).filter((x): x is number => x != null);
    if (scores.length) return { year, low: Math.min(...scores), high: Math.max(...scores) };
  }
  return null;
}

/** The newest quota on file, with its year. */
function quotaOf(m: Major) {
  const year = YEARS.find((y) => m.years[y]?.quota != null);
  return year ? { year, quota: m.years[year]!.quota! } : null;
}

/** The notes about the scores, with the year unless one note holds for every year on the line. */
function notesOf(m: Major): string[] {
  const all = YEARS.flatMap((y) => (m.years[y]?.note ? [[y, m.years[y]!.note!] as const] : []));
  const distinct = [...new Set(all.map(([, note]) => note))];
  const everyYear = distinct.length === 1 && all.length === YEARS.filter((y) => m.years[y]).length;
  return everyYear ? distinct : all.map(([y, note]) => `${y}: ${note}`);
}

/** Notes run long, so a line keeps them folded away. */
function Notes({ major }: { major: Major }) {
  const notes = notesOf(major);
  if (!notes.length) return null;
  return (
    <details className="max-w-md text-xs text-slate-500">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold hover:text-ink lg:min-h-6">Ghi chú</summary>
      {notes.map((n) => <p key={n}>{n}</p>)}
    </details>
  );
}

/** A score, with its blocks when they are not the ones the line shows. */
function Score({ cell, combos }: { cell: Cell | undefined; combos: string[] }) {
  const other = cell && cell.combos.length > 0 && cell.combos.join() !== combos.join();
  return (
    <>
      {fmt(cell?.score)}
      {other && <span className="block font-sans text-xs font-normal text-slate-500">{cell.combos.join(", ")}</span>}
    </>
  );
}

/** The pages the school published the scores on, year by year. */
function Sources({ school, rows }: { school: FullSchool; rows: Major[] }) {
  const byYear = YEARS.map((year) => {
    const used = new Set(rows.flatMap((m) => m.years[year]?.source ?? []));
    return { year, urls: [...used].map((i) => school.sources[i]) };
  }).filter((x) => x.urls.length > 0);
  if (!byYear.length) return null;
  return (
    <div className="mt-4 border-t border-line pt-3 text-xs text-slate-500">
      <p className="font-bold text-slate-600">Nguồn số liệu</p>
      <ul className="mt-1 space-y-1">
        {byYear.map(({ year, urls }) => (
          <li key={year} className="flex flex-wrap items-center gap-x-3">
            <span>Năm {year}:</span>
            {urls.map((url, i) => (
              <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-indigo-brand hover:underline lg:min-h-6">
                {new URL(url).hostname}{urls.length > 1 ? ` (${i + 1})` : ""}
              </a>
            ))}
          </li>
        ))}
      </ul>
    </div>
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
/** What to open when the link names no method: the one with the newest scores, the exam based ones first. */
function newestMethod(majors: Major[]) {
  const order = ["THPT", "THPT40", "TONGHOP", ...METHODS.map((x) => x.code as string)];
  for (const year of YEARS) {
    const found = order.find((code) => majors.some((m) => m.method === code && m.years[year]?.score != null));
    if (found) return found;
  }
}

/** Keyed by the code: the tab, the search and the campus picked for one school do not follow to the next. */
export default function UniversityDetailPage() {
  const code = useCodeFromHash();
  return <SchoolDetail key={code} code={code} />;
}

function SchoolDetail({ code }: { code: string }) {
  const [school, setSchool] = useState<FullSchool | null | undefined>(undefined); // undefined=loading, null=not found
  const [error, setError] = useState<string | null>(null);
  const { isSaved, toggle } = useSaved();
  // the lookup links here with the method it was showing
  const [picked, setTab] = useState(() => new URLSearchParams(location.hash.split("?")[1]).get("pt") ?? "");
  const [query, setQuery] = useState("");
  const [campus, setCampus] = useState(""); // "" is every campus

  useEffect(() => {
    let active = true;
    if (code === "so-sanh") return; // on the way to the comparison, which is not a school
    schoolAdmissions(code)
      .then((d) => { if (active) setSchool(d); })
      .catch((e) => {
        if (!active) return;
        if (e instanceof ApiError && e.status === 404) setSchool(null);
        else { setSchool(null); setError(e instanceof ApiError ? e.message : "Không tải được dữ liệu trường."); }
      });
    return () => { active = false; };
  }, [code]);

  const methods = METHODS.filter((x) => school?.majors.some((m) => m.method === x.code));
  const tab = methods.some((x) => x.code === picked) ? picked : newestMethod(school?.majors ?? []) ?? methods[0]?.code ?? "THPT";
  const campuses = useMemo(() => [...new Set((school?.majors ?? []).map((m) => m.campus).filter(Boolean))], [school]);
  const ofTab = useMemo(() => (school?.majors ?? []).filter((m) => m.method === tab && (!campus || m.campus === campus)), [school, tab, campus]);
  const majors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ofTab.filter((m) => !q || m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q));
  }, [ofTab, query]);
  const scale = mainScale(ofTab);
  const top = headline(ofTab.filter((m) => m.scale === scale));
  const topCombos = school?.topCombos ?? [];

  const fav = !!school && isSaved("schools", school.code);

  return (
    <Page title={school ? `Chi tiết ${fullName(school.code, school.name)}` : "Chi tiết trường"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Crumbs items={[["Trang chủ", "#/"], ["Tra cứu điểm chuẩn", "#/tra-cuu"], [school ? fullName(school.code, school.name) : "Chi tiết trường"]]} />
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
                <SchoolLogo code={school.code} className="size-16" />
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip tone="indigo">{school.code}</Chip>
                    {school.type && <Chip>{school.type}</Chip>}
                  </div>
                  <h1 className="mt-2 text-2xl md:text-3xl">{fullName(school.code, school.name)}</h1>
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
            <Stat icon="trend" label={`Điểm chuẩn cao nhất (${top?.year ?? "—"}, thang ${scale})`} value={fmt(top?.high)} />
            <Stat icon="cal" label="Khoảng điểm chuẩn" value={top ? `${fmt(top.low)} – ${fmt(top.high)}` : "—"} />
            <Stat icon="filter" label="Khối thi chính" value={topCombos.length ? topCombos.join(", ") : "—"} />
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
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="relative block w-full max-w-sm">
                <span className="sr-only">Tìm ngành</span>
                <Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm tên ngành hoặc mã ngành (IT1, EE2...)"
                  className="h-11 w-full rounded-xl border border-line bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-indigo-brand focus:bg-white" />
              </label>
              {campuses.length > 1 && (
                <label className="flex min-w-0 max-w-full items-center gap-2 text-sm">
                  <span className="shrink-0">Cơ sở:</span>
                  <select value={campus} onChange={(e) => setCampus(e.target.value)} className="pick h-11 min-w-0 rounded-xl border border-line bg-white px-3 text-sm">
                    <option value="">Tất cả cơ sở</option>
                    {campuses.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
              )}
              <p className="text-sm text-slate-500">{majors.length} dòng</p>
            </div>

            {majors.length === 0 ? (
              <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line py-12 text-center">
                <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="file" /></span>
                <p className="text-base font-bold">Không có ngành phù hợp</p>
                <p className="max-w-sm text-sm text-slate-500">{query.trim() ? "Thử từ khóa khác." : `Chưa có ngành xét tuyển theo phương thức ${methodName(tab)}.`}</p>
              </div>
            ) : (
              <>
              {/* a phone cannot fit the table: each major with its three years below it */}
              <ul data-majors className="mt-2 divide-y divide-line md:hidden">
                {majors.map((m) => {
                  const quota = quotaOf(m);
                  return (
                    <li key={lineKey(m)} className="py-3">
                      <p className="font-semibold">{m.name}</p>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono font-bold text-indigo-brand">{m.code || "Chưa công bố mã"}</span>
                        {m.combos.length > 0 && ` · ${m.combos.join(", ")}`}{quota && ` · Chỉ tiêu ${quota.year}: ${quota.quota}`}{m.scale !== 30 && ` · Thang ${m.scale}`}
                      </p>
                      {branch(m.campus) && <p className="text-xs font-bold text-indigo-700">{m.campus}</p>}
                      {m.audience && <p className="text-xs text-slate-600">{m.audience}</p>}
                      <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
                        {[...YEARS].reverse().map((y) => (
                          <div key={y} className="rounded-lg bg-slate-50 py-1.5">
                            <dt className="text-xs text-slate-500">{y}</dt>
                            <dd className="font-mono text-sm font-bold"><Score cell={m.years[y]} combos={m.combos} /></dd>
                          </div>
                        ))}
                      </dl>
                      <Notes major={m} />
                    </li>
                  );
                })}
              </ul>
              <div className="relative mt-4 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[720px] border-collapse text-left">
                  <caption className="sr-only">Bảng điểm chuẩn các ngành</caption>
                  <thead>
                    <tr className="border-b border-line text-sm text-slate-500">
                      <th scope="col" className="p-3">Mã ngành</th>
                      <th scope="col" className="p-3">Tên ngành đào tạo</th>
                      <th scope="col" className="p-3">Khối thi</th>
                      <th scope="col" className="p-3 text-right">Chỉ tiêu</th>
                      {[...YEARS].reverse().map((y) => <th key={y} scope="col" className="p-3 text-right">Điểm {y}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {majors.map((m) => {
                      const quota = quotaOf(m);
                      return (
                        <tr key={lineKey(m)} className="border-b border-line align-top last:border-0">
                          <td className="p-3 font-mono text-sm font-bold text-indigo-brand">{m.code || "—"}</td>
                          <td className="p-3">
                            <p className="font-semibold">{m.name}</p>
                            {branch(m.campus) && <p className="text-xs font-bold text-indigo-700">{m.campus}</p>}
                            {m.audience && <p className="text-xs text-slate-600">{m.audience}</p>}
                            {m.scale !== 30 && <p className="text-xs text-slate-500">Thang {m.scale}</p>}
                            <Notes major={m} />
                          </td>
                          <td className="p-3"><div className="flex flex-wrap gap-1">{m.combos.map((c) => <Chip key={c}>{c}</Chip>)}</div></td>
                          <td className="p-3 text-right font-mono">{quota ? <>{quota.quota}<span className="block font-sans text-xs text-slate-500">{quota.year}</span></> : "—"}</td>
                          {[...YEARS].reverse().map((y) => (
                            <td key={y} className={`p-3 text-right font-mono ${y === top?.year ? "font-bold" : ""}`}><Score cell={m.years[y]} combos={m.combos} /></td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              </>
            )}
            <Sources school={school} rows={ofTab} />
          </Card>
        </>
      )}
    </Page>
  );
}
