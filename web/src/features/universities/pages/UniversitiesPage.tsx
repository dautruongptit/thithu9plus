import { useEffect, useState, type FormEvent } from "react";
import { Card, Icon, Page, Pagination } from "@/components/common";
import { useSaved } from "@/lib/saved";
import { COMPARE, NO_FILTER, methodName, points, searchMajors, type Filter, type Found, type Row } from "../api";
import SampleNote from "../components/SampleNote";

const YEARS: [string, string][] = [["", "Tất cả (2023–2025)"], ["2025", "2025"], ["2024", "2024"], ["2023", "2023"]];
const METHODS: [string, string][] = [["", "Tất cả phương thức"], ["THPT", methodName("THPT")], ["TSA", methodName("TSA")]];
const AREAS: [string, string][] = [["", "Toàn quốc"], ["Miền Bắc", "Miền Bắc"], ["Miền Trung", "Miền Trung"], ["Miền Nam", "Miền Nam"]];
const BANDS: [string, string][] = [["", "Tất cả mức điểm"], ["28", "Từ 28 điểm"], ["26", "26 đến dưới 28"], ["24", "24 đến dưới 26"], ["0", "Dưới 24"]];
const withAll = (all: string, list: string[] = []): [string, string][] => [["", all], ...list.map((x) => [x, x] as [string, string])];

function Select({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <label className="block min-w-0 text-sm text-slate-600">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 block h-11 w-full truncate rounded-xl border border-line bg-white px-3 text-ink lg:h-10">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

const pill = "inline-block rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700";
const floor = (n: number | null) => <span className="inline-block rounded-lg border border-line bg-indigo-50 px-3 py-1 tabular-nums">{points(n)}</span>;
const score = (n: number | null) => <span className="inline-block rounded-lg bg-indigo-brand px-3 py-1 font-bold tabular-nums text-white">{points(n)}</span>;

export default function UniversitiesPage() {
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  const [text, setText] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const [savedOnly, setSavedOnly] = useState(false);
  const [picked, setPicked] = useState<string[]>([]); // school codes to compare, at most 3
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [advanced, setAdvanced] = useState(() => window.innerWidth >= 768); // closed at first on phones
  const { items, isSaved, toggle } = useSaved();
  const only = savedOnly && items ? items.schools : null;
  const onlyKey = only?.join(",");

  useEffect(() => {
    let active = true;
    setError(null);
    if (only && only.length === 0) {
      setFound((f) => ({ items: [], total: 0, pages: 1, options: f?.options ?? { combos: [], provinces: [], groups: [] } }));
      return;
    }
    searchMajors(filter, sort, page, only)
      .then((r) => { if (active) setFound(r); })
      .catch(() => {
        if (!active) return;
        setFound({ items: [], total: 0, pages: 1, options: { combos: [], provinces: [], groups: [] } });
        setError("Không tải được bảng điểm chuẩn. Kiểm tra mạng rồi thử lại.");
      });
    return () => { active = false; };
  }, [filter, sort, page, onlyKey]);

  /** A new condition starts again at the first page. */
  const set = (part: Partial<Filter>) => { setFilter((f) => ({ ...f, ...part })); setPage(1); };
  const search = (e: FormEvent) => { e.preventDefault(); set({ q: text.trim() }); };
  const reset = () => { setText(""); setFilter(NO_FILTER); setSavedOnly(false); setSort(""); setPage(1); };
  const pick = (code: string) => setPicked((p) => (p.includes(code) ? p.filter((x) => x !== code) : p.length < 3 ? [...p, code] : p));

  const actions = (r: Row) => {
    const on = picked.includes(r.schoolCode);
    const saved = isSaved("schools", r.schoolCode);
    return (
      <div className="flex items-center justify-end gap-2">
        <button type="button" onClick={() => pick(r.schoolCode)} aria-pressed={on} disabled={!on && picked.length >= 3} aria-label={`So sánh ${r.schoolName}`}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-bold disabled:opacity-50 lg:min-h-8 ${on ? "border-indigo-brand bg-indigo-50 text-indigo-brand" : "border-line bg-white hover:bg-slate-50"}`}>
          <Icon n={on ? "check" : "plus"} className="size-4" />So sánh
        </button>
        <button type="button" onClick={() => void toggle("schools", r.schoolCode)} aria-pressed={saved} aria-label={`Lưu trường ${r.schoolName}`} title="Lưu trường"
          className={`grid size-11 place-items-center rounded-xl lg:size-8 ${saved ? "bg-indigo-brand text-white" : "bg-indigo-50 text-indigo-brand hover:bg-indigo-100"}`}>
          <Icon n="bookmark" className="size-4" fill={saved} />
        </button>
      </div>
    );
  };
  const school = (r: Row) => (
    <>
      <a href={`#/tra-cuu/${encodeURIComponent(r.schoolCode)}`} className="font-semibold hover:text-indigo-brand max-lg:inline-flex max-lg:min-h-11 max-lg:items-center">{r.schoolName}</a>
      <span className="mt-1 block"><span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-slate-600">{r.schoolCode}</span></span>
    </>
  );
  const combos = (r: Row) => r.combos.length ? <span className="flex flex-wrap gap-1">{r.combos.map((c) => <span key={c} className={pill}>{c}</span>)}</span> : "—";
  const key = (r: Row) => `${r.schoolCode}/${r.code}/${r.method}`;

  return (
    <Page title="Tra cứu điểm chuẩn Đại học">
      <h1 className="sr-only">Tra cứu điểm chuẩn Đại học</h1>
      <Card as="section" className="!rounded-2xl p-4">
        <form onSubmit={search} className="flex gap-2" role="search">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Tìm theo tên trường, tên ngành, mã trường, mã ngành</span>
            <Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tìm theo tên trường, tên ngành, mã trường, mã ngành (VD: BKA, Khoa học máy tính, IT1...)"
              className="h-11 w-full rounded-xl border border-line bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-indigo-brand focus:bg-white max-md:text-base" />
          </label>
          <button type="submit" className="min-h-11 shrink-0 rounded-xl bg-indigo-brand px-5 text-sm font-bold text-white hover:bg-indigo-700">Tìm kiếm</button>
        </form>
        <div className="mt-3 grid grid-cols-2 items-end gap-3 lg:grid-cols-4">
          <Select label="Năm tuyển sinh" value={filter.year} options={YEARS} onChange={(year) => set({ year })} />
          <Select label="Phương thức xét tuyển" value={filter.method} options={METHODS} onChange={(method) => set({ method })} />
          <Select label="Tổ hợp xét tuyển" value={filter.combo} options={withAll("Tất cả tổ hợp", found?.options.combos)} onChange={(combo) => set({ combo })} />
          <Select label="Khu vực" value={filter.area} options={AREAS} onChange={(area) => set({ area })} />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
          <button type="button" onClick={() => setAdvanced(!advanced)} aria-expanded={advanced} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-600 lg:min-h-8">
            <Icon n="filter" className="size-4" />Bộ lọc nâng cao<Icon n="chevron" className={`size-4 ${advanced ? "rotate-180" : ""}`} />
          </button>
          <div className="flex items-center gap-4">
            {items && (
              <label className="flex min-h-11 items-center gap-2 text-sm lg:min-h-8">
                <input type="checkbox" checked={savedOnly} onChange={(e) => { setSavedOnly(e.target.checked); setPage(1); }} className="size-4 accent-indigo-600" />
                Chỉ trường đã lưu ({items.schools.length})
              </label>
            )}
            <button type="button" onClick={reset} className="min-h-11 text-sm font-bold text-indigo-brand hover:underline lg:min-h-8">Đặt lại bộ lọc</button>
          </div>
        </div>
        {advanced && (
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            <Select label="Tỉnh/thành phố" value={filter.province} options={withAll("Tất cả", found?.options.provinces)} onChange={(province) => set({ province })} />
            <Select label="Nhóm ngành" value={filter.group} options={withAll("Tất cả nhóm ngành", found?.options.groups)} onChange={(group) => set({ group })} />
            <Select label="Mức điểm chuẩn" value={filter.band} options={BANDS} onChange={(band) => set({ band })} />
          </div>
        )}
      </Card>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm text-slate-600">
        <p aria-live="polite">{found ? <>Hiển thị <b>{found.total}</b> kết quả phù hợp</> : "Đang tải bảng điểm chuẩn…"}</p>
        <p className="flex flex-wrap gap-x-5 text-xs">
          <span><span aria-hidden="true" className="mr-1.5 inline-block size-2.5 rounded-full bg-indigo-200" /><b>Điểm sàn:</b> ngưỡng đảm bảo chất lượng đầu vào</span>
          <span><span aria-hidden="true" className="mr-1.5 inline-block size-2.5 rounded-full bg-indigo-brand" /><b>Điểm chuẩn:</b> điểm trúng tuyển</span>
        </p>
      </div>
      <div className="mt-1"><SampleNote /></div>

      <Card className="mt-3 overflow-hidden !rounded-2xl">
        {found && found.items.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">{error ?? (only && only.length === 0 ? "Chưa lưu trường nào. Bấm biểu tượng đánh dấu ở mỗi dòng để theo dõi." : "Không tìm thấy ngành phù hợp. Thử bỏ bớt điều kiện lọc.")}</p>
        ) : (
          <>
            <table className="hidden w-full text-left text-sm lg:table">
              <thead className="bg-indigo-50/60 text-xs text-slate-600">
                <tr>
                  {["Trường / Mã trường", "Tên ngành & Mã ngành", "Tổ hợp", "Phương thức xét tuyển", "Điểm sàn"].map((h) => <th key={h} scope="col" className="px-3 py-3 font-semibold">{h}</th>)}
                  <th scope="col" aria-sort={sort === "score" ? "descending" : "none"} className="px-3 py-3 font-semibold">
                    <button type="button" onClick={() => { setSort(sort ? "" : "score"); setPage(1); }} className="inline-flex items-center gap-1 font-bold text-indigo-brand" title="Sắp xếp theo điểm chuẩn">
                      Điểm chuẩn{sort === "score" && <Icon n="chevron" className="size-3.5" />}
                    </button>
                  </th>
                  {["Chỉ tiêu", "Năm"].map((h) => <th key={h} scope="col" className="px-3 py-3 font-semibold">{h}</th>)}
                  <th scope="col" className="px-3 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {found?.items.map((r) => (
                  <tr key={key(r)} className="border-t border-line">
                    <td className="px-3 py-3">{school(r)}</td>
                    <td className="px-3 py-3"><b className="font-semibold">{r.name}</b><span className="block text-xs text-slate-500">Mã ngành: {r.code}</span></td>
                    <td className="max-w-36 px-3 py-3">{combos(r)}</td>
                    <td className="px-3 py-3">{methodName(r.method)}</td>
                    <td className="px-3 py-3">{floor(r.floorScore)}</td>
                    <td className="px-3 py-3">{score(r.score)}</td>
                    <td className="px-3 py-3 tabular-nums">{r.quota ?? "—"}</td>
                    <td className="px-3 py-3 tabular-nums">{r.year ?? "—"}</td>
                    <td className="px-3 py-3">{actions(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-line lg:hidden">
              {found?.items.map((r) => (
                <li key={key(r)} className="space-y-2 p-4 text-sm">
                  <div>{school(r)}</div>
                  <p><b>{r.name}</b> <span className="text-xs text-slate-500">· Mã ngành {r.code}</span></p>
                  <div className="flex flex-wrap items-center gap-2">{combos(r)}<span className="text-xs text-slate-500">{methodName(r.method)}</span></div>
                  <dl className="grid grid-cols-4 gap-2 text-xs text-slate-500">
                    {([["Điểm sàn", floor(r.floorScore)], ["Điểm chuẩn", score(r.score)], ["Chỉ tiêu", r.quota ?? "—"], ["Năm", r.year ?? "—"]] as const).map(([l, v]) => (
                      <div key={l}><dt>{l}</dt><dd className="mt-1 text-sm text-ink">{v}</dd></div>
                    ))}
                  </dl>
                  {actions(r)}
                </li>
              ))}
            </ul>
          </>
        )}
        {found && found.pages > 1 && (
          <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
            <p className="text-xs text-slate-500">Trang {Math.min(page, found.pages)} / {found.pages}</p>
            <Pagination page={Math.min(page, found.pages)} pages={found.pages} onPage={setPage} />
          </nav>
        )}
      </Card>

      {picked.length > 0 && (
        <Card className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] mt-4 flex flex-wrap items-center gap-2 !rounded-2xl p-3 shadow-lg">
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
