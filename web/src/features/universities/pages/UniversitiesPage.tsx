import { useEffect, useState, type FormEvent } from "react";
import { Card, Crumbs, Icon, Page } from "@/components/common";
import { useSaved } from "@/lib/saved";
import FilterDialog from "../components/FilterDialog";
import SourceNote from "../components/SourceNote";
import { COMPARE, METHODS, NO_FILTER, YEARS as ADMISSION_YEARS, points, searchAllMajors, type Filter, type Found, type Row } from "../api";

const YEARS = ADMISSION_YEARS.map(String);
const AREAS = ["Miền Bắc", "Miền Trung", "Miền Nam"];
const SCHOOLS_PER_LOAD = 5;
const START: Filter = { ...NO_FILTER, year: YEARS[0], method: METHODS[0].code };
const NO_OPTIONS: Found["options"] = { combos: [], provinces: [], groups: [] };

/** Columns shared by the heading and the rows: major, combos, quota, floor, cut-off. */
const COLS = "md:grid md:grid-cols-[minmax(0,1fr)_11rem_5rem_5rem_6rem] md:items-center md:gap-x-3 md:px-4";
const pill = "rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700";

type School = { code: string; name: string; province: string | null; majors: Row[]; top: number };

/** One block per school, majors from the highest cut-off down. */
function bySchool(rows: Row[], sort: string): School[] {
  const map = new Map<string, School>();
  for (const r of rows) {
    const s = map.get(r.schoolCode) ?? { code: r.schoolCode, name: r.schoolName, province: r.province, majors: [], top: 0 };
    s.majors.push(r);
    s.top = Math.max(s.top, r.score ?? 0);
    map.set(r.schoolCode, s);
  }
  const list = [...map.values()];
  list.forEach((s) => s.majors.sort((a, b) => (b.score ?? 0) - (a.score ?? 0)));
  return list.sort(sort === "score" ? (a, b) => b.top - a.top : (a, b) => a.name.localeCompare(b.name, "vi"));
}

type Total = { quota: number; floor: number | null };

/** School figures worked out from its majors: the data has no figure announced for a school as a whole. */
function totals(rows: Row[]): Record<string, Total> {
  const out: Record<string, Total> = {};
  for (const r of rows) {
    const t = (out[r.schoolCode] ??= { quota: 0, floor: null });
    t.quota += r.quota ?? 0;
    if (r.floorScore != null) t.floor = Math.min(t.floor ?? r.floorScore, r.floorScore);
  }
  return out;
}

export default function UniversitiesPage() {
  const [filter, setFilter] = useState<Filter>(START);
  const [text, setText] = useState("");
  const [from, setFrom] = useState(""); // cut-off range, typed by the student
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<string[]>([]); // school codes to compare, at most 3
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [panel, setPanel] = useState(false); // the filters start closed
  const [data, setData] = useState<{ items: Row[]; options: Found["options"] } | null>(null); // null = loading
  const [error, setError] = useState<string | null>(null);
  const { isSaved, toggle } = useSaved();
  const [whole, setWhole] = useState<Record<string, Total>>({});

  // all majors of the year and method, so the filters do not change a school's figures
  useEffect(() => {
    let active = true;
    setWhole({});
    searchAllMajors({ ...NO_FILTER, year: filter.year, method: filter.method })
      .then((r) => { if (active) setWhole(totals(r.items)); })
      .catch(() => {}); // the list below reports the failure
    return () => { active = false; };
  }, [filter.year, filter.method]);

  useEffect(() => {
    let active = true;
    setError(null);
    searchAllMajors(filter)
      .then((r) => { if (active) setData(r); })
      .catch(() => {
        if (!active) return;
        setData({ items: [], options: NO_OPTIONS });
        setError("Không tải được bảng điểm chuẩn. Kiểm tra mạng rồi thử lại.");
      });
    return () => { active = false; };
  }, [filter]);

  const set = (part: Partial<Filter>) => { setFilter((f) => ({ ...f, ...part })); setPage(1); };
  const method = METHODS.find((m) => m.code === filter.method) ?? METHODS[0];
  /** A typed bound, or null when empty or not a number. */
  const bound = (t: string) => { const n = Number(t.trim().replace(",", ".")); return t.trim() && Number.isFinite(n) ? n : null; };
  const low = bound(from);
  const high = bound(to);
  const ranged = low != null || high != null;
  const place = filter.province || filter.area;
  const reset = () => { setText(""); setFrom(""); setTo(""); setFilter((f) => ({ ...START, method: f.method })); setPage(1); };
  const search = (e: FormEvent) => { e.preventDefault(); set({ q: text.trim() }); };
  const pick = (code: string) => setPicked((p) => (p.includes(code) ? p.filter((x) => x !== code) : p.length < 3 ? [...p, code] : p));

  const rows = (data?.items ?? []).filter((r) =>
    (!ranged || (r.score != null && (low == null || r.score >= low) && (high == null || r.score <= high))));
  const schools = bySchool(rows, sort);
  const shown = schools.slice(0, page * SCHOOLS_PER_LOAD); // "Xem thêm" raises the page
  const left = schools.length - shown.length;
  /** What narrows the list now; pressing a chip removes it. */
  const chips: [string, () => void][] = [];
  if (filter.q) chips.push([`“${filter.q}”`, () => { setText(""); set({ q: "" }); }]);
  if (filter.combo) chips.push([filter.combo, () => set({ combo: "" })]);
  if (place) chips.push([place, () => set({ area: "", province: "" })]);
  if (filter.group) chips.push([filter.group, () => set({ group: "" })]);
  if (ranged) chips.push([`Điểm ${low ?? 0} – ${high ?? method.max}`, () => { setFrom(""); setTo(""); setPage(1); }]);
  const filters = chips.length - (filter.q ? 1 : 0); // the search text is not a filter

  const options = data?.options ?? NO_OPTIONS;

  return (
    <Page title="Tra cứu điểm chuẩn Đại học">
      <h1 className="sr-only">Tra cứu điểm chuẩn Đại học</h1>
      <Crumbs items={[["Trang chủ", "#/"], ["Tra cứu điểm chuẩn"]]} />

      <div className="flex gap-1 overflow-x-auto border-b border-line" role="group" aria-label="Phương thức xét tuyển">
        {METHODS.map((m) => (
          <button key={m.code} type="button" aria-pressed={m.code === method.code} onClick={() => { setFrom(""); setTo(""); set({ method: m.code }); }}
            className={`-mb-px min-h-11 shrink-0 border-b-2 px-4 text-sm font-bold ${m.code === method.code ? "border-indigo-brand text-indigo-brand" : "border-transparent text-slate-500 hover:text-ink"}`}>
            {m.name}
          </button>
        ))}
      </div>

      <form onSubmit={search} role="search" className="relative mt-3">
        <label htmlFor="uq" className="sr-only">Tìm theo tên trường, tên ngành, mã trường, mã ngành</label>
        <Icon n="search" className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input id="uq" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tên trường, ngành, mã… (VD: BKA, Khoa học máy tính)"
          className="h-12 w-full rounded-full border border-transparent bg-white pl-11 pr-24 text-sm outline-none focus:border-indigo-brand lg:h-11" />
        <button type="submit" className="absolute right-1 top-1/2 h-10 -translate-y-1/2 rounded-full bg-indigo-brand px-5 text-sm font-bold text-white hover:bg-indigo-700 lg:h-9">Tìm</button>
      </form>

      {/* 2. filter on the left, sort on the right, as in the library */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <button type="button" onClick={() => setPanel(true)} aria-haspopup="dialog" aria-label="Bộ lọc"
          className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-bold hover:border-indigo-300 lg:min-h-9 lg:px-4">
          <Icon n="filter" className="size-4 text-indigo-brand" />Bộ lọc
          {filters > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-indigo-brand px-1 text-xs leading-5 text-white">{filters}</span>}
        </button>
        <label className="flex min-w-0 items-center gap-2 text-sm">
          <span className="max-sm:sr-only">Sắp xếp:</span>
          <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="pick h-11 min-w-44 rounded-xl border border-line bg-white px-3 text-sm lg:h-9">
            <option value="name">Tên A–Z</option>
            <option value="score">Điểm chuẩn cao nhất</option>
          </select>
        </label>
      </div>

      {panel && (
        <FilterDialog
          value={{ combo: filter.combo, area: filter.area, province: filter.province, group: filter.group, year: filter.year, from, to }}
          empty={{ combo: "", area: "", province: "", group: "", year: YEARS[0], from: "", to: "" }}
          max={method.max} options={options} years={YEARS} areas={AREAS}
          onClose={() => setPanel(false)}
          onApply={({ from: f, to: t, ...rest }) => {
            set(rest); setFrom(f); setTo(t); setPanel(false);
          }} />
      )}

      {chips.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {chips.map(([label, off]) => (
            <button key={label} type="button" onClick={off} aria-label={`Bỏ lọc ${label}`} className="flex min-h-11 items-center gap-1.5 rounded-full bg-indigo-brand px-3 text-xs font-bold text-white lg:min-h-8">
              {label}<Icon n="x" className="size-3.5" />
            </button>
          ))}
          <button type="button" onClick={reset} className="min-h-11 text-sm font-bold text-indigo-brand hover:underline lg:min-h-8">Đặt lại</button>
        </div>
      )}
      {!data && <p className="mt-3 text-sm text-slate-500" role="status">Đang tải bảng điểm chuẩn…</p>}

      {data && schools.length === 0 ? (
        <Card className="mt-3 p-10 text-center text-sm text-slate-500">
          {error ?? "Không tìm thấy ngành phù hợp. Thử bỏ bớt điều kiện lọc."}
        </Card>
      ) : (
        <div className="mt-3 space-y-3">
          {shown.map((s) => {
            const open = opened[s.code] ?? !!filter.q; // closed until pressed, except when searching
            const on = picked.includes(s.code);
            const kept = isSaved("schools", s.code);
            return (
              <Card as="section" key={s.code} className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 px-3 py-2 md:px-4">
                  <button type="button" onClick={() => setOpened((o) => ({ ...o, [s.code]: !open }))} aria-expanded={open} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left max-sm:basis-full">
                    <Icon n="chevron" className={`size-4 shrink-0 text-slate-400 transition ${open ? "" : "-rotate-90"}`} />
                    <span className="min-w-0">
                      <span className="block font-bold leading-snug">{s.name}</span>
                      <span className="block text-xs text-slate-500">{s.code}{s.province && ` · ${s.province}`} · {s.majors.length} ngành</span>
                      {(whole[s.code]?.floor != null || !!whole[s.code]?.quota) && (
                        <span className="mt-1 flex flex-wrap gap-x-4 text-xs text-slate-600" title="Tính từ các ngành đang có trong dữ liệu">
                          {whole[s.code].floor != null && <span>Điểm sàn từ <b className="text-ink">{points(whole[s.code].floor)}</b></span>}
                          {!!whole[s.code].quota && <span>Tổng chỉ tiêu <b className="text-ink">{whole[s.code].quota.toLocaleString("vi-VN")}</b></span>}
                        </span>
                      )}
                    </span>
                  </button>
                  <div className="ml-auto flex items-center gap-2">
                    <a href={`#/tra-cuu/${encodeURIComponent(s.code)}`} className="inline-flex min-h-11 items-center text-sm font-bold text-indigo-brand hover:underline lg:min-h-8">Xem trường</a>
                    <button type="button" onClick={() => pick(s.code)} aria-pressed={on} disabled={!on && picked.length >= 3} aria-label={`So sánh ${s.name}`}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-bold disabled:opacity-50 lg:min-h-8 ${on ? "border-indigo-brand bg-indigo-50 text-indigo-brand" : "border-line bg-white hover:bg-slate-50"}`}>
                      <Icon n={on ? "check" : "plus"} className="size-4" />So sánh
                    </button>
                    <button type="button" onClick={() => void toggle("schools", s.code)} aria-pressed={kept} aria-label={`Lưu trường ${s.name}`} title="Lưu trường"
                      className={`grid size-11 place-items-center rounded-xl lg:size-8 ${kept ? "bg-indigo-brand text-white" : "bg-indigo-50 text-indigo-brand hover:bg-indigo-100"}`}>
                      <Icon n="bookmark" className="size-4" fill={kept} />
                    </button>
                  </div>
                </div>
                {open && (
                  <div className="border-t border-line">
                    <div aria-hidden="true" className={`hidden bg-indigo-50/60 py-2 text-xs font-semibold text-slate-600 ${COLS}`}>
                      <span>Ngành</span><span>Khối thi</span><span className="text-right">Chỉ tiêu</span><span className="text-right">Điểm sàn</span><span className="text-right">Điểm chuẩn</span>
                    </div>
                    <ul className="divide-y divide-line">
                      {s.majors.map((r) => {
                        const cut = <span className="rounded-lg bg-indigo-brand px-2.5 py-1 font-bold tabular-nums text-white"><span className="sr-only">Điểm chuẩn </span>{points(r.score)}</span>;
                        return (
                          <li key={`${r.schoolCode}/${r.code}/${r.method}`} className={`px-3 py-2.5 text-sm ${COLS}`}>
                            <div className="flex items-start justify-between gap-3 md:block">
                              <p className="min-w-0"><span className="font-semibold">{r.name}</span><span className="block text-xs text-slate-500">Mã ngành {r.code}</span></p>
                              <span className="shrink-0 md:hidden">{cut}</span>
                            </div>
                            <span className="mt-1.5 flex flex-wrap gap-1 md:mt-0">
                              {r.combos.map((c) => <span key={c} className={pill}>{c}</span>)}
                              {r.combos.length === 0 && <span className="hidden text-slate-400 md:inline">—</span>}
                            </span>
                            <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 md:contents md:text-sm md:text-ink">
                              <span className="md:text-right md:tabular-nums"><span className="md:sr-only">Chỉ tiêu </span><b className="text-ink md:font-normal">{r.quota ?? "—"}</b></span>
                              <span className="md:text-right md:tabular-nums"><span className="md:sr-only">Điểm sàn </span><b className="text-ink md:font-normal">{points(r.floorScore)}</b></span>
                            </p>
                            <span className="hidden justify-self-end md:block">{cut}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {schools.length > 0 && <div className="mt-3"><SourceNote /></div>}

      {left > 0 && (
        <div className="mt-4 flex justify-center">
          <button type="button" onClick={() => setPage(page + 1)} className="min-h-11 rounded-full border border-[#ebebeb] bg-white px-6 text-sm font-bold text-[#0066cc] hover:border-[#0066cc] lg:min-h-9">
            Xem thêm {left} trường
          </button>
        </div>
      )}

      {picked.length > 0 && (
        <Card className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] mt-4 flex flex-wrap items-center gap-2 p-3 shadow-lg">
          <span className="text-sm font-bold">Đã chọn {picked.length}/3 trường:</span>
          {picked.map((c) => <span key={c} className={pill}>{c}</span>)}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={() => setPicked([])} className="min-h-11 rounded-xl border border-line bg-white px-4 text-sm font-bold hover:bg-slate-50">Bỏ chọn</button>
            <a href={`${COMPARE}?truong=${picked.map(encodeURIComponent).join(",")}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-indigo-brand px-5 text-sm font-bold text-white hover:bg-indigo-700">
              <Icon n="trend" className="size-4" />So sánh trường
            </a>
          </div>
        </Card>
      )}
    </Page>
  );
}
