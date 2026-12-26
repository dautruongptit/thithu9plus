import { useEffect, useState } from "react";
import { Card, Crumbs, Icon, Page } from "@/components/common";
import { DOC_SUBJECTS } from "../subjects";
import { GRADES, TYPES, fmtDate, listAllDocs, type LibraryDoc, type Sort } from "../api";
import DocCard from "../components/DocCard";
import FileIcon from "../components/FileIcon";
import { ROUTES } from "@/routes/routeConfig";
import DocFilterDialog, { NONE, filterDocs, type FilterGroup, type Picked } from "../components/DocFilterDialog";

const PAGE_SIZE = 8; // two rows of four on a desktop screen
const SORTS: [Sort, string][] = [["newest", "Mới nhất"], ["downloads", "Tải nhiều nhất"], ["views", "Xem nhiều nhất"], ["title", "Tên A–Z"]];

export default function Library() {
  const [sort, setSort] = useState<Sort>("newest");
  const [picked, setPicked] = useState<Picked>(NONE);
  const [page, setPage] = useState(1);
  const [docs, setDocs] = useState<LibraryDoc[] | null>(null); // null = loading
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false); // the filter popup
  const [row, setRow] = useState(false);

  useEffect(() => {
    let active = true;
    setError(null);
    listAllDocs(sort)
      .then((r) => { if (active) setDocs(r); })
      .catch(() => {
        if (!active) return;
        setDocs([]);
        setError("Không tải được danh sách tài liệu. Kiểm tra mạng rồi thử lại.");
      });
    return () => { active = false; };
  }, [sort]);

  const reset = () => { setPicked(NONE); setPage(1); };
  const found = filterDocs(docs ?? [], picked);
  const topics = [...new Set((docs ?? []).map((d) => d.topic).filter((t): t is string => !!t))].sort((a, b) => a.localeCompare(b, "vi"));
  const shown = found.slice(0, page * PAGE_SIZE); // "Xem thêm" raises the page
  const left = found.length - shown.length;
  // the side panel of the list view ignores the filters: it says what arrived last
  const latest = row ? [...(docs ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6) : [];
  const same = (list: readonly (string | number)[]) => list.map((x) => [String(x), String(x)] as [string, string]);
  const groups: FilterGroup[] = [
    { key: "grades", label: "Lớp", options: GRADES.map((g) => [String(g), `Lớp ${g}`]) },
    { key: "subjects", label: "Môn", options: same(DOC_SUBJECTS) },
    { key: "types", label: "Loại tài liệu", options: same(TYPES) },
    { key: "topics", label: "Chuyên đề", options: same(topics) },
  ];
  /** The chips in use, each removable on its own. */
  const chips = groups.flatMap((g) => g.options.filter(([v]) => picked[g.key].includes(v)).map(([v, label]) => ({ key: g.key, v, label })));
  const drop = (key: keyof Picked, v: string) => { setPicked((p) => ({ ...p, [key]: p[key].filter((x) => x !== v) })); setPage(1); };

  return (
    <Page title="Kho tài liệu">
      <h1 className="sr-only">Kho tài liệu học tập</h1>
      <Crumbs items={[["Trang chủ", "#/"], ["Tài liệu"]]} />
      <div className="flex items-center gap-2 sm:gap-3">
        <button type="button" onClick={() => setOpen(true)} disabled={!docs} aria-haspopup="dialog" aria-label="Bộ lọc"
          className="mr-auto flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-bold hover:border-indigo-300 lg:min-h-9 lg:px-4">
          <Icon n="filter" className="size-4 text-indigo-brand" />Bộ lọc
          {chips.length > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-indigo-brand px-1 text-xs leading-5 text-white">{chips.length}</span>}
        </button>
        <label className="flex items-center gap-2 whitespace-nowrap text-sm text-slate-600">
          <span className="max-sm:sr-only">Sắp xếp:</span>
          <select value={sort} onChange={(e) => { setSort(e.target.value as Sort); setPage(1); }} className="pick min-h-11 min-w-28 rounded-xl border border-line bg-white px-3 text-ink hover:border-indigo-300 sm:min-w-44 lg:min-h-9">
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
      <div className="my-2 flex flex-wrap items-center gap-2 short:my-1.5 tiny:my-0.5">
        <p className="mr-1 text-sm text-slate-600" aria-live="polite">{docs ? <>Kết quả <b>{found.length}</b> tài liệu phù hợp</> : "Đang tải tài liệu…"}</p>
        {chips.map((c) => (
          <button key={c.key + c.v} type="button" onClick={() => drop(c.key, c.v)} aria-label={`Bỏ lọc ${c.label}`} className="flex min-h-11 items-center gap-1.5 rounded-full bg-indigo-brand px-3 text-xs font-bold text-white lg:min-h-6">
            {c.label}<Icon n="x" className="size-3.5" />
          </button>
        ))}
        {chips.length > 0 && <button type="button" onClick={reset} className="min-h-11 text-sm font-bold text-indigo-brand hover:underline lg:min-h-6">Đặt lại</button>}
      </div>
      {open && docs && (
        <DocFilterDialog docs={docs} groups={groups} value={picked} onClose={() => setOpen(false)}
          onApply={(p) => { setPicked(p); setPage(1); setOpen(false); }} />
      )}

      <div className={latest.length ? "grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]" : ""}>
        <div className="min-w-0">
          {docs && found.length === 0 ? (
            <Card className="flex flex-col items-center gap-3 p-10 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="file" /></span>
              <h2 className="text-xl">Chưa có tài liệu nào</h2>
              <p className="max-w-sm text-sm text-slate-500">{error ?? (chips.length ? "Không tìm thấy tài liệu phù hợp với bộ lọc. Thử bỏ bớt điều kiện." : "Kho tài liệu sẽ sớm được cập nhật.")}</p>
            </Card>
          ) : (
            <div className={`grid gap-4 short:gap-2 ${row ? "" : "sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4"}`}>
              {shown.map((doc) => <DocCard key={doc.id} doc={doc} row={row} />)}
            </div>
          )}

          {left > 0 && (
            <div className="mt-6 flex justify-center lg:mt-2 short:mt-1.5 tiny:mt-0.5">
              <button type="button" onClick={() => setPage(page + 1)} className="min-h-11 rounded-full border border-[#ebebeb] bg-white px-6 text-sm font-bold text-[#0066cc] hover:border-[#0066cc] lg:min-h-9">
                Xem thêm {left} tài liệu
              </button>
            </div>
          )}
        </div>
        {latest.length > 0 && (
          <Card as="aside" className="!rounded-2xl p-3">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase text-indigo-brand"><Icon n="sparkle" className="size-5" />Tài liệu mới nhất</h2>
            <ul className="mt-1 divide-y divide-line">
              {latest.map((d) => (
                <li key={d.id}>
                  <a href={`#${ROUTES.docs}/${d.id}`} className="flex min-h-11 items-start gap-2.5 py-2 hover:text-indigo-brand">
                    <FileIcon type={d.contentType} className="mt-0.5" />
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-sm font-semibold [overflow-wrap:anywhere]">{d.title}</span>
                      <span className="text-xs text-slate-500">{fmtDate(d.createdAt)}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </Page>
  );
}
