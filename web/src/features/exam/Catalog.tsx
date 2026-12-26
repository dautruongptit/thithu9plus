import { useState, type ReactNode } from "react";
import { Card, Icon, Pagination } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { EXAM_SUBJECTS, EXAM_TYPES, LEVELS, type ExamType, type Level, type Paper } from "./papers";

const PAGE_SIZE = 6;
const fmt = (n: number) => n.toLocaleString("vi-VN");
const rank = (p: Paper) => (p.level ? LEVELS.indexOf(p.level) : LEVELS.length);
const SORTS: [string, string, (a: Paper, b: Paper) => number][] = [
  ["new", "Mới nhất", (a, b) => b.year - a.year || a.id - b.id],
  ["popular", "Nhiều lượt thi", (a, b) => b.attempts - a.attempts],
  ["easy", "Dễ đến khó", (a, b) => rank(a) - rank(b) || a.id - b.id],
  ["name", "Tên A–Z", (a, b) => a.title.localeCompare(b.title, "vi")],
];

export type Filters = {
  subject: string; q: string; types: ExamType[]; years: number[]; levels: Level[];
  source: string; minutes: number; sort: string; page: number;
};
export const NO_FILTERS: Filters = { subject: "", q: "", types: [], years: [], levels: [], source: "", minutes: 0, sort: "new", page: 1 };

const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

type Props = { papers: Paper[] | null; failed: boolean; filters: Filters; onFilters: (f: Filters) => void; onStart: (p: Paper) => void; actions?: ReactNode };

export default function Catalog({ papers, failed, filters: f, onFilters, onStart, actions }: Props) {
  const [open, setOpen] = useState(false);
  /** Any change of filter goes back to page 1. */
  const set = (patch: Partial<Filters>) => onFilters({ ...f, page: 1, ...patch });
  const flip = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

  const all = papers ?? [];
  const YEARS = [...new Set(all.map((p) => p.year))].sort((a, b) => b - a);
  const MINUTES = [...new Set(all.map((p) => p.minutes))].sort((a, b) => a - b);
  const SOURCES = [...new Set(all.map((p) => p.source))];
  const rated = all.some((p) => p.level);
  const found = all.filter((p) =>
    (!f.subject || p.subject.code === f.subject) &&
    (!f.q || plain(p.title).includes(plain(f.q.trim()))) &&
    (!f.types.length || f.types.includes(p.type)) &&
    (!f.years.length || f.years.includes(p.year)) &&
    (!f.levels.length || (!!p.level && f.levels.includes(p.level))) &&
    (!f.source || p.source === f.source) &&
    (!f.minutes || p.minutes === f.minutes),
  ).sort(SORTS.find(([k]) => k === f.sort)?.[2]);
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(f.page, pages);
  const shown = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const active = f.types.length + f.years.length + f.levels.length + (f.source ? 1 : 0) + (f.minutes ? 1 : 0);

  const group = (title: string, children: ReactNode) => (
    <fieldset className="border-t border-line pt-3"><legend className="sr-only">{title}</legend><p className="mb-1 text-sm font-bold" aria-hidden="true">{title}</p>{children}</fieldset>
  );
  const option = (type: "checkbox" | "radio", label: string | number, checked: boolean, onChange: () => void) => (
    <label key={label} className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm lg:min-h-8">
      <input type={type} name={type === "radio" ? "minutes" : undefined} checked={checked} onChange={onChange} className="size-4 shrink-0 accent-indigo-brand" />{label}
    </label>
  );
  const panel = (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Icon n="filter" className="size-5 text-indigo-brand" />
        <h2 className="mr-auto text-base">Bộ lọc đề thi</h2>
        <button type="button" onClick={() => onFilters({ ...NO_FILTERS, sort: f.sort })} className="min-h-11 text-sm font-bold text-indigo-brand lg:min-h-8">Đặt lại</button>
      </div>
      {group("Loại đề", Object.entries(EXAM_TYPES).map(([k, label]) => option("checkbox", label, f.types.includes(k as ExamType), () => set({ types: flip(f.types, k as ExamType) }))))}
      {group("Năm thi", <div className="grid grid-cols-2">{YEARS.map((y) => option("checkbox", y, f.years.includes(y), () => set({ years: flip(f.years, y) })))}</div>)}
      {rated && group("Độ khó", LEVELS.map((l) => option("checkbox", l, f.levels.includes(l), () => set({ levels: flip(f.levels, l) }))))}
      {group("Nguồn đề",
        <select value={f.source} onChange={(e) => set({ source: e.target.value })} aria-label="Nguồn đề" className="min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm lg:min-h-9">
          <option value="">Tất cả nguồn đề</option>
          {SOURCES.map((s) => <option key={s}>{s}</option>)}
        </select>)}
      {group("Thời gian làm bài", <>
        {option("radio", "Tất cả", !f.minutes, () => set({ minutes: 0 }))}
        {MINUTES.map((m) => option("radio", `${m} phút`, f.minutes === m, () => set({ minutes: m })))}
      </>)}
    </div>
  );

  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Môn học">
        {[["", "Tất cả"], ...EXAM_SUBJECTS.map((s) => [s.code, s.name])].map(([code, name]) => (
          <button key={code} type="button" aria-pressed={f.subject === code} onClick={() => set({ subject: code })}
            className={`min-h-11 rounded-full border px-4 text-sm font-bold transition lg:min-h-9 ${f.subject === code ? "border-indigo-brand bg-indigo-brand text-white" : "border-line bg-white hover:border-indigo-300"}`}>{name}</button>
        ))}
        {actions}
      </div>
      <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
        Đề thi thật năm 2026 của Bộ GD&ĐT và Sở GD&ĐT. Đáp án và lời giải (nếu có) là bản tham khảo, không phải đáp án chính thức.
      </p>

      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white text-sm font-bold lg:hidden">
        <Icon n="filter" className="size-4" />Bộ lọc{active ? ` (${active})` : ""}
      </button>

      <div className="mt-3 grid gap-5 lg:grid-cols-[250px_1fr]">
        <Card as="aside" className={`h-fit p-4 ${open ? "" : "hidden lg:block"}`}>{panel}</Card>
        <section className="min-w-0" aria-label="Danh sách đề thi">
          <div className="flex flex-wrap items-center gap-3">
            <p className="mr-auto text-sm" aria-live="polite">Hiển thị <b>{found.length}</b> đề thi phù hợp</p>
            <input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Tìm tên đề…" aria-label="Tìm tên đề"
              className="min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-indigo-brand sm:w-56 lg:min-h-9" />
            <label className="flex items-center gap-2 text-sm text-slate-500">Sắp xếp:
              <select value={f.sort} onChange={(e) => set({ sort: e.target.value })} className="min-h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink lg:min-h-9">
                {SORTS.filter(([k]) => rated || k !== "easy").map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </label>
          </div>

          {papers === null || failed ? (
            <Card className="mt-3 p-10 text-center text-sm text-slate-500">{failed ? "Chưa tải được danh sách đề. Kiểm tra mạng rồi tải lại trang." : "Đang tải đề thi…"}</Card>
          ) : shown.length === 0 ? (
            <Card className="mt-3 p-10 text-center text-sm text-slate-500">Không có đề nào phù hợp. Thử bỏ bớt điều kiện lọc.</Card>
          ) : (
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              {shown.map((p) => (
                <Card as="article" key={p.id} className="flex flex-col p-4 transition hover:border-indigo-brand">
                  <h3 className="text-base leading-snug"><a href={`#${ROUTES.exam}?de=${p.id}`} className="hover:text-indigo-brand">{p.title}</a></h3>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500"><Icon n="check" className="size-3.5 shrink-0" />{EXAM_TYPES[p.type]}{p.level && ` · ${p.level}`}</p>
                  <ul className="mt-auto grid grid-cols-3 gap-1 rounded-xl bg-indigo-50 px-3 py-2.5 text-xs font-semibold" style={{ marginTop: "0.75rem" }}>
                    <li className="flex items-center gap-1.5"><Icon n="file" className="size-4 shrink-0 text-indigo-brand" />{p.questionCount} câu</li>
                    <li className="flex items-center gap-1.5"><Icon n="clock" className="size-4 shrink-0 text-indigo-brand" />{p.minutes} phút</li>
                    <li className="flex items-center gap-1.5" title="Lượt thi"><Icon n="users" className="size-4 shrink-0 text-indigo-brand" />{fmt(p.attempts)}</li>
                  </ul>
                  <div className="mt-3 flex gap-2">
                    <a href={`#${ROUTES.exam}?de=${p.id}`} className="flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-bold hover:bg-slate-50 lg:min-h-10"><Icon n="eye" className="size-4" />Xem</a>
                    <button type="button" onClick={() => onStart(p)} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-brand text-sm font-bold text-white hover:bg-indigo-700 lg:min-h-10">Bắt đầu thi<Icon n="right" className="size-4" /></button>
                  </div>
                </Card>
              ))}
            </div>
          )}
          {pages > 1 && (
            <nav aria-label="Phân trang" className="mt-5 flex justify-center">
              <Pagination page={page} pages={pages} onPage={(n) => { onFilters({ ...f, page: n }); window.scrollTo({ top: 0 }); }} />
            </nav>
          )}
        </section>
      </div>
    </>
  );
}
