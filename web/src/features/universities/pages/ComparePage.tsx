import { useEffect, useState, type ReactNode } from "react";
import { Card, Crumbs, Icon, Page } from "@/components/common";
import { api, type School } from "@/lib/api";
import { COMPARE, YEARS, branch, methodName, points, schoolAdmissions, type FullSchool, type Major } from "../api";
import { fullName } from "../brand";
import SchoolLogo from "../components/SchoolLogo";
import SourceNote from "../components/SourceNote";

type Year = (typeof YEARS)[number];
/** A line with the short name the address keeps it by. */
type Line = Major & { key: string };
type Compared = Omit<FullSchool, "majors"> & { majors: Line[] };

const scoreOf = (m: Line, y: Year) => m.years[y]?.score ?? null;
const floorOf = (m: Line, y: Year) => m.years[y]?.floorScore ?? null;
const quotaOf = (m: Line, y: Year) => m.years[y]?.quota ?? null;
/** Scores out of different totals only compare as a share of their own. */
const share = (m: Line, y: Year) => (scoreOf(m, y) ?? 0) / m.scale;

/** "IT1", "IT1~TSA", and "IT1~2" for a second line of the same code and method. */
function keyed(school: FullSchool): Compared {
  const seen = new Map<string, number>();
  return {
    ...school,
    majors: school.majors.map((m, at) => {
      const base = (m.code || `dong${at}`) + (m.method === "THPT" ? "" : `~${m.method}`);
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      return { ...m, key: n === 1 ? base : `${base}~${n}` };
    }),
  };
}
/** What tells a line apart from the others of its major. */
const detailOf = (m: Line) => [m.method === "THPT" ? "" : methodName(m.method), branch(m.campus), m.audience, m.combos.join(", ")].filter(Boolean).join(" · ");
/** THPT where the school uses it, else the method it does use. */
const mainMethod = (s: Compared) => (s.majors.some((m) => m.method === "THPT") ? "THPT" : s.majors[0]?.method);

/** Lines of one method with a score that year, best first. Methods are on different scales, so never mixed. */
const ranked = (s: Compared, y: Year, method = mainMethod(s)) =>
  s.majors.filter((m) => m.method === method && scoreOf(m, y) != null).sort((a, b) => share(b, y) - share(a, y));
/** The highest line of each major, so that one major does not take all the places. */
const topMajors = (s: Compared, y: Year) => [...new Map(ranked(s, y).reverse().map((m) => [`${m.campus}|${m.code || m.name}`, m])).values()].reverse().slice(0, 3);

/** The choice is kept in the address so that a comparison can be shared: ?truong=BKA,KHA&nganh=BKA:IT1 */
const fromHash = () => {
  const q = new URLSearchParams(location.hash.split("?")[1] ?? "");
  const list = (k: string) => q.get(k)?.split(",").filter(Boolean) ?? [];
  return { schools: list("truong"), majors: Object.fromEntries(list("nganh").map((x) => x.split(":", 2))) as Record<string, string> };
};

export default function ComparePage() {
  const [all, setAll] = useState<School[] | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [details, setDetails] = useState<Record<string, Compared>>({});
  const [year, setYear] = useState<Year>(2026);
  const [error, setError] = useState<string | null>(null);
  const [picks, setPicks] = useState<Record<string, string>>(() => fromHash().majors); // school code -> major key

  useEffect(() => {
    api.schools.list()
      .then((list) => {
        setAll(list);
        // Keep what was asked for and fill the other columns, so there is always something to compare.
        const known = new Set(list.map((s) => s.code));
        const asked = fromHash().schools.filter((c) => known.has(c));
        setCodes([...new Set([...asked, ...list.map((s) => s.code)])].slice(0, 3));
      })
      .catch(() => { setAll([]); setError("Không tải được danh sách trường."); });
  }, []);

  useEffect(() => {
    codes.filter((c) => !details[c]).forEach((c) => {
      schoolAdmissions(c)
        .then((d) => setDetails((now) => ({ ...now, [c]: keyed(d) })))
        .catch(() => setError("Không tải được thông tin một trường. Hãy tải lại trang."));
    });
  }, [codes]);

  const chosen = codes.map((c) => details[c]);
  const chosenIn = (s: Compared) => s.majors.find((m) => m.key === picks[s.code]);
  // The first column's major decides which group the others are compared on.
  const lead = chosen[0] ? chosenIn(chosen[0]) ?? ranked(chosen[0], year)[0] : undefined;
  const group = lead?.group;
  const matches = chosen.map((s, i) => {
    if (!s) return undefined;
    const major = i === 0 ? lead : chosenIn(s) ?? [...ranked(s, year, lead?.method), ...ranked(s, year)].find((m) => m.group === group);
    return { major, same: !!major && major.group === group && major.method === lead?.method && major.scale === lead?.scale };
  });
  const inGroupCount = matches.filter((m) => m?.same && m.major && scoreOf(m.major, year) != null).length; // "highest" needs two
  const best = Math.max(0, ...matches.map((m) => (m?.same && m.major ? scoreOf(m.major, year) ?? 0 : 0)));

  useEffect(() => {
    if (!codes.length) return;
    const majors = codes.filter((c) => picks[c]).map((c) => `${c}:${picks[c]}`);
    const q = [`truong=${codes.map(encodeURIComponent).join(",")}`];
    if (majors.length) q.push(`nganh=${majors.map(encodeURIComponent).join(",")}`);
    history.replaceState(null, "", `${COMPARE}?${q.join("&")}`);
  }, [codes, picks]);

  // a plain function, not a component: a drop-down inside a row must keep its focus
  const row = ({ label, note, cells, tint }: { label: string; note?: string; cells: ReactNode[]; tint?: boolean }) => (
    <tr className={`border-t border-line align-top ${tint ? "bg-indigo-50/60" : ""}`}>
      <th scope="row" className={`sticky left-0 z-10 px-3 py-4 text-left font-semibold md:px-5 ${tint ? "bg-indigo-50 text-indigo-brand" : "bg-slate-50"}`}>
        {label}{note && <span className="block text-xs font-normal text-slate-500">{note}</span>}
      </th>
      {cells.map((c, i) => <td key={i} className="border-l border-line px-3 py-4 md:px-5">{chosen[i] ? c : "…"}</td>)}
    </tr>
  );
  const each = (f: (s: Compared, i: number) => ReactNode) => chosen.map((s, i) => (s ? f(s, i) : null));
  const major = (i: number) => matches[i]?.major;

  return (
    <Page title="So sánh trường đại học">
      <Crumbs items={[["Trang chủ", "#/"], ["Tra cứu điểm chuẩn", "#/tra-cuu"], ["So sánh trường"]]} />
      <h1 className="sr-only">So sánh trường đại học</h1>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SourceNote />
        <div className="flex items-center gap-1 rounded-xl border border-line bg-white p-1" role="group" aria-label="Năm tuyển sinh">
          <span className="px-2 text-sm text-slate-500">Năm tuyển sinh:</span>
          {YEARS.map((y) => (
            <button key={y} type="button" onClick={() => setYear(y)} aria-pressed={year === y}
              className={`min-h-11 rounded-lg px-3 text-sm font-bold lg:min-h-8 ${year === y ? "bg-indigo-brand text-white" : "hover:bg-slate-50"}`}>{y}</button>
          ))}
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{error}</p>}

      {all === null || codes.length === 0 ? (
        <Card className="mt-4 p-10 text-center text-sm text-slate-500">{all === null ? "Đang tải…" : error ?? "Chưa có dữ liệu trường để so sánh."}</Card>
      ) : (
        <Card className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[46rem] table-fixed border-collapse text-sm">
            <colgroup><col className="w-28 sm:w-64" />{codes.map((c) => <col key={c} />)}</colgroup>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-white px-3 py-4 text-left md:px-5">
                  <span className="block text-base">Tiêu chí đối chiếu</span>
                  <span className="block text-xs font-normal text-slate-500">Đang so sánh {codes.length} trường</span>
                </th>
                {codes.map((code, slot) => (
                  <th key={code} scope="col" className="border-l border-line px-3 py-4 md:px-5">
                    <SchoolLogo code={code} className="mx-auto mb-2 size-12" />
                    <select value={code} aria-label={`Trường ở cột ${slot + 1}`} onChange={(e) => setCodes(codes.map((c, i) => (i === slot ? e.target.value : c)))}
                      className="h-11 w-full truncate rounded-xl border border-line bg-white px-3 text-sm font-bold">
                      {all.map((s) => <option key={s.code} value={s.code} disabled={s.code !== code && codes.includes(s.code)}>{fullName(s.code, s.name)}</option>)}
                    </select>
                    <a href={`#/tra-cuu/${encodeURIComponent(code)}`} className="mt-1 inline-block text-xs font-semibold text-indigo-brand">Xem chi tiết {code}</a>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {row({ label: "Ngành đối chiếu", note: group, cells: each((school, i) => {
                const same = school.majors.filter((m) => m.group === group);
                const others = school.majors.filter((m) => m.group !== group);
                const option = (m: Line) => <option key={m.key} value={m.key}>{m.name}{m.code && ` (${m.code})`}{detailOf(m) && ` – ${detailOf(m)}`}</option>;
                if (!school.majors.length) return "Trường chưa có ngành nào";
                return (
                  <>
                    <select value={major(i)?.key ?? ""} aria-label={`Ngành của ${school.name}`}
                      onChange={(e) => setPicks((p) => ({ ...p, [school.code]: e.target.value }))}
                      className="pick h-11 w-full min-w-0 rounded-xl border border-line bg-white px-3 text-sm font-semibold">
                      {!major(i) && <option value="">Chọn ngành…</option>}
                      {same.length > 0 && <optgroup label="Cùng nhóm ngành">{same.map(option)}</optgroup>}
                      {others.length > 0 && <optgroup label="Nhóm khác">{others.map(option)}</optgroup>}
                    </select>
                    {i > 0 && (
                      <p className={`mt-1.5 inline-block rounded-lg px-2.5 py-1 text-xs ${matches[i]!.same ? "bg-indigo-50 text-slate-600" : "border border-amber-300 bg-amber-50 text-amber-900"}`}>
                        {matches[i]!.same ? "Cùng nhóm ngành" : !major(i) ? (school.majors.some((m) => m.group === group) ? `Chưa có điểm năm ${year}` : "Chưa có ngành nhóm này") : major(i)!.method !== lead?.method ? "Khác phương thức" : major(i)!.scale !== lead?.scale ? "Khác thang điểm" : "Khác nhóm ngành"}
                      </p>
                    )}
                  </>
                );
              }) })}
              {row({ label: `Điểm chuẩn năm ${year}`, tint: true, cells: each((_, i) => major(i) ? (
                <>
                  <p><b className={`text-2xl tabular-nums ${scoreOf(major(i)!, year) === best && matches[i]!.same ? "text-indigo-brand" : ""}`}>{points(scoreOf(major(i)!, year))}</b> <span className="text-xs text-slate-500">/ {major(i)!.scale} điểm</span></p>
                  {inGroupCount > 1 && matches[i]!.same && scoreOf(major(i)!, year) === best && <span className="mt-1 inline-block rounded-md bg-indigo-brand px-2 py-0.5 text-xs font-bold text-white">Cao nhất nhóm</span>}
                </>
              ) : "—") })}
              {row({ label: "Điểm sàn nhận hồ sơ", note: `Năm ${year}`, cells: each((_, i) => {
                const m = major(i);
                if (!m) return "—";
                const v = floorOf(m, year);
                return v != null ? `${points(v)} điểm` : <span className="text-slate-400">Chưa có dữ liệu {year}</span>;
              }) })}
              {row({ label: "Khối thi xét tuyển", cells: each((_, i) => (
                <span className="flex flex-wrap gap-1.5">{major(i)?.combos.length ? major(i)!.combos.map((c) => <span key={c} className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">{c}</span>) : <span className="text-slate-400">Chưa có dữ liệu</span>}</span>
              )) })}
              {row({ label: "Chỉ tiêu tuyển sinh", note: `Năm ${year}`, cells: each((_, i) => {
                const m = major(i);
                if (!m) return "—";
                const v = quotaOf(m, year);
                return v != null ? `${v} chỉ tiêu` : <span className="text-slate-400">Chưa có dữ liệu {year}</span>;
              }) })}
              {row({ label: "Học phí dự kiến/năm", cells: each((s) => s.tuition ?? "Chưa có dữ liệu") })}
              {row({ label: "Xu hướng điểm chuẩn", note: "Giai đoạn 2024 - 2026", cells: each((_, i) => {
                const m = major(i);
                if (!m) return "—";
                const first = scoreOf(m, 2024) ?? scoreOf(m, 2025);
                const last = scoreOf(m, 2026);
                const delta = first != null && last != null ? Math.round((last - first) * 100) / 100 : null;
                return (
                  <>
                    {delta !== null && (
                      <p className="mb-2 flex flex-wrap items-center justify-between gap-1">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${delta < 0 ? "bg-red-50 text-red-700" : "bg-cyan-100 text-cyan-800"}`}>{delta > 0 ? "+" : ""}{delta.toFixed(2)} điểm</span>
                        <span className="text-xs">{delta > 0.5 ? "Tăng rõ" : delta > 0 ? "Tăng nhẹ" : delta < 0 ? "Giảm" : "Ổn định"}</span>
                      </p>
                    )}
                    <ul className="space-y-1.5">
                      {[...YEARS].reverse().map((y) => (
                        <li key={y} className={`flex items-center gap-2 text-xs tabular-nums ${y === year ? "font-bold text-indigo-brand" : ""}`}>
                          <span>{y}</span>
                          <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-indigo-50">
                            <span className={`block h-full rounded-full ${y === 2026 ? "bg-indigo-brand" : y === 2025 ? "bg-indigo-400" : "bg-indigo-200"}`} style={{ width: `${share(m, y) * 100}%` }} />
                          </span>
                          <span className="w-9 text-right">{points(scoreOf(m, y))}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                );
              }) })}
              {row({ label: "Các ngành tiêu biểu", cells: each((s) => !topMajors(s, year).length ? <span className="text-slate-400">Chưa có điểm năm {year}</span> : (
                <ol className="space-y-1.5">
                  {topMajors(s, year).map((m, i) => (
                    <li key={m.key} className="flex justify-between gap-2"><span className="min-w-0">{i + 1}. {m.name}{branch(m.campus) && ` (${m.campus})`}</span><b className="tabular-nums text-indigo-brand">{points(scoreOf(m, year))}</b></li>
                  ))}
                </ol>
              )) })}
            </tbody>
          </table>
        </Card>
      )}
    </Page>
  );
}
