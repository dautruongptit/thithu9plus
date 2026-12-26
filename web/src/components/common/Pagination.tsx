import { Icon } from "./Icon";

const btn = "grid size-11 shrink-0 place-items-center rounded-full border border-[#ebebeb] text-sm lg:size-9";

/** Previous, page numbers (with … for long lists), next. */
export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button type="button" onClick={() => onPage(page - 1)} disabled={page === 1} aria-label="Trang trước"
        className={btn + " bg-white hover:bg-slate-50 disabled:opacity-40"}><Icon n="left" className="size-4" /></button>
      {Array.from({ length: pages }, (_, k) => k + 1)
        .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
        .map((n, k, list) => (
          <span key={n} className="flex items-center gap-1.5">
            {k > 0 && n - list[k - 1] > 1 && <span className="text-slate-400">…</span>}
            <button type="button" onClick={() => onPage(n)} aria-current={n === page ? "page" : undefined} aria-label={`Trang ${n}`}
              className={btn + (n === page ? " !border-[#0066cc] bg-[#0066cc] font-bold text-white" : " bg-white hover:bg-slate-50")}>{n}</button>
          </span>
        ))}
      <button type="button" onClick={() => onPage(page + 1)} disabled={page === pages} aria-label="Trang sau"
        className={btn + " bg-white hover:bg-slate-50 disabled:opacity-40"}><Icon n="right" className="size-4" /></button>
    </div>
  );
}
