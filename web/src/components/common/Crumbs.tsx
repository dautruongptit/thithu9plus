export function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3 text-sm max-lg:-mt-2 max-lg:mb-1 text-slate-500">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map(([l, h], i) => (
          <li key={l} className="flex items-center gap-1.5">
            {h ? <a href={h} className="hover:text-indigo-brand max-lg:inline-flex max-lg:min-h-11 max-lg:items-center">{l}</a> : <span aria-current="page" className="font-semibold text-ink [overflow-wrap:anywhere]">{l}</span>}
            {i < items.length - 1 && <span aria-hidden>/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
