import { useEffect, useState } from "react";
import { Card, Icon, Page, Pagination } from "@/components/common";
import { DOC_SUBJECTS } from "../subjects";
import { GRADES, TYPES, listDocs, type LibraryDoc, type Query, type Sort } from "../api";
import DocCard from "../components/DocCard";

const PAGE_SIZE = 6; // two rows of three on a desktop screen
const START: Query = { subject: null, grade: null, type: null, sort: "newest", page: 1, size: PAGE_SIZE };
const SORTS: [Sort, string][] = [["newest", "Mới nhất"], ["downloads", "Tải nhiều nhất"], ["views", "Xem nhiều nhất"], ["title", "Tên A–Z"]];

function Row<T extends string | number>({ label, options, value, onPick }: {
  label: string; options: [T, string][]; value: T | null; onPick: (v: T | null) => void;
}) {
  return (
    <fieldset className="border-t border-line py-3 first-of-type:border-t-0 md:flex md:items-center md:gap-4">
      <legend className="sr-only">{label}</legend>
      <span aria-hidden="true" className="mb-2 block shrink-0 text-sm text-slate-600 md:mb-0 md:w-28">{label}:</span>
      <div className="flex flex-wrap gap-2">
        {([[null, "Tất cả"], ...options] as [T | null, string][]).map(([v, text]) => (
          <button key={text} type="button" aria-pressed={value === v} onClick={() => onPick(v)}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold transition lg:min-h-8 ${value === v ? "bg-indigo-brand text-white" : "bg-indigo-50 text-slate-700 hover:bg-indigo-100"}`}>
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function Library() {
  const [query, setQuery] = useState<Query>(START);
  const [result, setResult] = useState<{ items: LibraryDoc[]; total: number } | null>(null); // null = loading
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false); // phones: the filters start closed
  const [row, setRow] = useState(false);

  useEffect(() => {
    let active = true;
    setError(null);
    listDocs(query)
      .then((r) => { if (active) setResult(r); })
      .catch(() => {
        if (!active) return;
        setResult({ items: [], total: 0 });
        setError("Không tải được danh sách tài liệu. Kiểm tra mạng rồi thử lại.");
      });
    return () => { active = false; };
  }, [query]);

  /** A new filter or order starts again at the first page. */
  const pick = (part: Partial<Query>) => setQuery((q) => ({ ...q, page: 1, ...part }));
  const active = [query.subject, query.grade, query.type].filter(Boolean).length;
  const pages = Math.max(1, Math.ceil((result?.total ?? 0) / PAGE_SIZE));

  return (
    <Page title="Kho tài liệu">
      <h1 className="sr-only">Kho tài liệu học tập</h1>
      <Card as="section" className="!rounded-2xl px-4 py-2 md:px-5">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-11 items-center gap-2 font-bold md:pointer-events-none">
            <Icon n="filter" className="size-5 text-indigo-brand" />Bộ lọc tài liệu
            <span className="md:hidden">{active ? `(${active})` : ""}</span>
            <Icon n="chevron" className={`size-4 md:hidden ${open ? "rotate-180" : ""}`} />
          </button>
          <button type="button" onClick={() => pick({ subject: null, grade: null, type: null })} className="min-h-11 text-sm font-bold text-indigo-brand hover:underline">
            Đặt lại bộ lọc
          </button>
        </div>
        <div className={open ? "" : "hidden md:block"}>
          <Row label="Môn học" options={DOC_SUBJECTS.map((s) => [s, s] as [string, string])} value={query.subject} onPick={(subject) => pick({ subject })} />
          <Row label="Khối lớp" options={GRADES.map((g) => [g, `Lớp ${g}`] as [number, string])} value={query.grade} onPick={(grade) => pick({ grade })} />
          <Row label="Loại tài liệu" options={TYPES.map((t) => [t, t] as [string, string])} value={query.type} onPick={(type) => pick({ type })} />
        </div>
      </Card>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600" aria-live="polite">{result ? <>Hiển thị <b>{result.total}</b> tài liệu phù hợp</> : "Đang tải tài liệu…"}</p>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Sắp xếp:
            <select value={query.sort} onChange={(e) => pick({ sort: e.target.value as Sort })} className="min-h-11 rounded-xl border border-line bg-white px-3 lg:min-h-9">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <div className="flex rounded-xl border border-line bg-white p-1" role="group" aria-label="Kiểu hiển thị">
            {([[false, "Dạng lưới", "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"], [true, "Dạng danh sách", "M4 6h16M4 12h16M4 18h16"]] as const).map(([v, label, d]) => (
              <button key={label} type="button" onClick={() => setRow(v)} aria-pressed={row === v} aria-label={label} title={label}
                className={`grid size-9 place-items-center rounded-lg lg:size-7 ${row === v ? "bg-indigo-50 text-indigo-brand" : "text-slate-500"}`}>
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>
              </button>
            ))}
          </div>
        </div>
      </div>

      {result && result.items.length === 0 ? (
        <Card className="mt-4 flex flex-col items-center gap-3 p-10 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="file" /></span>
          <h2 className="text-xl">Chưa có tài liệu nào</h2>
          <p className="max-w-sm text-sm text-slate-500">{error ?? (active ? "Không tìm thấy tài liệu phù hợp với bộ lọc. Thử bỏ bớt điều kiện." : "Kho tài liệu sẽ sớm được cập nhật.")}</p>
        </Card>
      ) : (
        <div className={`mt-4 grid gap-4 ${row ? "" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
          {result?.items.map((doc) => <DocCard key={doc.id} doc={doc} row={row} />)}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Phân trang" className="mt-6 flex justify-center">
          <Pagination page={query.page} pages={pages} onPage={(page) => { setQuery((q) => ({ ...q, page })); window.scrollTo({ top: 0 }); }} />
        </nav>
      )}
    </Page>
  );
}
