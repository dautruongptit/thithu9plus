import { useEffect, useState, type ReactNode } from "react";
import { Card, Icon, Page } from "@/components/common";
import { api, type School } from "@/lib/api";
import { points, schoolDetail, type FullMajor, type FullSchool } from "../api";
import SampleNote from "../components/SampleNote";

type Year = 2025 | 2024 | 2023;
const YEARS: Year[] = [2025, 2024, 2023];
const scoreOf = (m: FullMajor, y: Year) => m[`score${y}`] ?? null;

/** THPT majors with a score that year, best first. TSA is on another scale and is left out. */
const ranked = (s: FullSchool, y: Year) =>
  s.majors.filter((m) => m.method === "THPT" && scoreOf(m, y) != null).sort((a, b) => scoreOf(b, y)! - scoreOf(a, y)!);

const fromHash = () => new URLSearchParams(location.hash.split("?")[1] ?? "").get("truong")?.split(",").filter(Boolean) ?? [];

export default function ComparePage() {
  const [all, setAll] = useState<School[] | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [details, setDetails] = useState<Record<string, FullSchool>>({});
  const [year, setYear] = useState<Year>(2025);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.schools.list()
      .then((list) => {
        setAll(list);
        // Keep what was asked for and fill the other columns, so there is always something to compare.
        const known = new Set(list.map((s) => s.code));
        const asked = fromHash().filter((c) => known.has(c));
        setCodes([...new Set([...asked, ...list.map((s) => s.code)])].slice(0, 3));
      })
      .catch(() => { setAll([]); setError("Không tải được danh sách trường."); });
  }, []);

  useEffect(() => {
    codes.filter((c) => !details[c]).forEach((c) => {
      schoolDetail(c)
        .then((d) => setDetails((now) => ({ ...now, [c]: d })))
        .catch(() => setError("Không tải được thông tin một trường. Hãy tải lại trang."));
    });
  }, [codes]);

  const chosen = codes.map((c) => details[c]);
  // The first column decides which group of majors the others are compared on.
  const group = chosen[0] ? ranked(chosen[0], year)[0]?.group : undefined;
  const matches = chosen.map((s) => {
    if (!s) return undefined;
    const list = ranked(s, year);
    const same = list.find((m) => m.group === group);
    return { major: same ?? list[0], same: !!same };
  });
  const best = Math.max(0, ...matches.map((m) => (m?.same && m.major ? scoreOf(m.major, year)! : 0)));

  const Row = ({ icon, label, note, cells, tint }: { icon: string; label: string; note?: string; cells: ReactNode[]; tint?: boolean }) => (
    <tr className={`border-t border-line align-top ${tint ? "bg-indigo-50/60" : ""}`}>
      <th scope="row" className={`sticky left-0 z-10 px-3 py-4 text-left font-semibold md:px-5 ${tint ? "bg-indigo-50 text-indigo-brand" : "bg-slate-50"}`}>
        <span className="flex items-start gap-2"><Icon n={icon} className="mt-0.5 size-4 shrink-0 max-sm:hidden" /><span>{label}{note && <span className="block text-xs font-normal text-slate-500">{note}</span>}</span></span>
      </th>
      {cells.map((c, i) => <td key={i} className="border-l border-line px-3 py-4 md:px-5">{chosen[i] ? c : "…"}</td>)}
    </tr>
  );
  const each = (f: (s: FullSchool, i: number) => ReactNode) => chosen.map((s, i) => (s ? f(s, i) : null));
  const major = (i: number) => matches[i]?.major;

  return (
    <Page title="So sánh trường đại học">
      <a href="#/tra-cuu" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-indigo-brand"><Icon n="left" className="size-4" />Tra cứu điểm chuẩn</a>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl md:text-3xl">So sánh trường đại học</h1>
        <div className="flex items-center gap-1 rounded-xl border border-line bg-white p-1" role="group" aria-label="Năm tuyển sinh">
          <span className="px-2 text-sm text-slate-500">Năm tuyển sinh:</span>
          {YEARS.map((y) => (
            <button key={y} type="button" onClick={() => setYear(y)} aria-pressed={year === y}
              className={`min-h-11 rounded-lg px-3 text-sm font-bold lg:min-h-8 ${year === y ? "bg-indigo-brand text-white" : "hover:bg-slate-50"}`}>{y}</button>
          ))}
        </div>
      </div>
      <div className="mt-2"><SampleNote /></div>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{error}</p>}

      {all === null || codes.length === 0 ? (
        <Card className="mt-4 p-10 text-center text-sm text-slate-500">{all === null ? "Đang tải…" : error ?? "Chưa có dữ liệu trường để so sánh."}</Card>
      ) : (
        <Card className="mt-3 overflow-x-auto !rounded-2xl">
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
                    <select value={code} aria-label={`Trường ở cột ${slot + 1}`} onChange={(e) => setCodes(codes.map((c, i) => (i === slot ? e.target.value : c)))}
                      className="h-11 w-full truncate rounded-xl border border-line bg-white px-3 text-sm font-bold">
                      {all.map((s) => <option key={s.code} value={s.code} disabled={s.code !== code && codes.includes(s.code)}>{s.name}</option>)}
                    </select>
                    <a href={`#/tra-cuu/${encodeURIComponent(code)}`} className="mt-1 inline-block text-xs font-semibold text-indigo-brand">Xem chi tiết {code}</a>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <Row icon="users" label="Ngành đối chiếu" note={group} cells={each((_, i) => major(i) ? (
                <>
                  <p>{major(i)!.name} ({major(i)!.code})</p>
                  <p className={`mt-1.5 inline-block rounded-lg px-2.5 py-1 text-xs ${matches[i]!.same ? "bg-indigo-50 text-slate-600" : "border border-red-200 bg-red-50 text-red-700"}`}>
                    {!matches[i]!.same ? "Trường không có ngành cùng nhóm, đang lấy ngành điểm cao nhất" : i === 0 ? "Ngành chuẩn đối chiếu" : "Cùng nhóm ngành"}
                  </p>
                </>
              ) : "Chưa có điểm năm này")} />
              <Row icon="crown" label={`Điểm chuẩn năm ${year}`} tint cells={each((_, i) => major(i) ? (
                <>
                  <p><b className={`text-2xl tabular-nums ${scoreOf(major(i)!, year) === best && matches[i]!.same ? "text-indigo-brand" : ""}`}>{points(scoreOf(major(i)!, year))}</b> <span className="text-xs text-slate-500">/ 30 điểm</span></p>
                  {matches[i]!.same && scoreOf(major(i)!, year) === best && <span className="mt-1 inline-block rounded-md bg-indigo-brand px-2 py-0.5 text-xs font-bold text-white">Cao nhất nhóm</span>}
                </>
              ) : "—")} />
              <Row icon="file" label="Điểm sàn nhận hồ sơ" note="Năm 2025" cells={each((_, i) => (year === 2025 && major(i)?.floorScore != null ? `${points(major(i)!.floorScore)} điểm` : "—"))} />
              <Row icon="check" label="Tổ hợp xét tuyển" cells={each((_, i) => (
                <span className="flex flex-wrap gap-1.5">{major(i)?.combos.map((c) => <span key={c} className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">{c}</span>) ?? "—"}</span>
              ))} />
              <Row icon="users" label="Chỉ tiêu tuyển sinh" note="Năm 2025" cells={each((_, i) => (year === 2025 && major(i)?.quota != null ? `${major(i)!.quota} chỉ tiêu` : "—"))} />
              <Row icon="file" label="Học phí dự kiến/năm" cells={each((s) => s.tuition ?? "Chưa có dữ liệu")} />
              <Row icon="trend" label="Xu hướng điểm chuẩn" note="Giai đoạn 2023 - 2025" cells={each((_, i) => {
                const m = major(i);
                if (!m) return "—";
                const first = m.score2023 ?? m.score2024;
                const delta = first != null && m.score2025 != null ? Math.round((m.score2025 - first) * 100) / 100 : null;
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
                            <span className={`block h-full rounded-full ${y === 2025 ? "bg-indigo-brand" : y === 2024 ? "bg-indigo-400" : "bg-indigo-200"}`} style={{ width: `${((scoreOf(m, y) ?? 0) / 30) * 100}%` }} />
                          </span>
                          <span className="w-9 text-right">{points(scoreOf(m, y))}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                );
              })} />
              <Row icon="star" label="Các ngành tiêu biểu" cells={each((s) => (
                <ol className="space-y-1.5">
                  {ranked(s, year).slice(0, 3).map((m, i) => (
                    <li key={m.code} className="flex justify-between gap-2"><span className="min-w-0">{i + 1}. {m.name}</span><b className="tabular-nums text-indigo-brand">{points(scoreOf(m, year))}</b></li>
                  ))}
                </ol>
              ))} />
            </tbody>
          </table>
        </Card>
      )}
    </Page>
  );
}
