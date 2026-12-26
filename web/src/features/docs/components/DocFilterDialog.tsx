import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/common";
import type { LibraryDoc } from "../api";

export type Picked = { grades: string[]; subjects: string[]; types: string[]; topics: string[] };
export const NONE: Picked = { grades: [], subjects: [], types: [], topics: [] };
export type FilterGroup = { key: keyof Picked; label: string; options: [string, string][] };

const VALUE: Record<keyof Picked, (d: LibraryDoc) => string | null | undefined> = {
  grades: (d) => (d.grade == null ? null : String(d.grade)),
  subjects: (d) => d.subject,
  types: (d) => d.type,
  topics: (d) => d.topic,
};
const KEYS = Object.keys(VALUE) as (keyof Picked)[];

/** Any chip of a group matches; every group with a chip on must match. */
export const filterDocs = (docs: LibraryDoc[], picked: Picked) =>
  docs.filter((d) => KEYS.every((k) => {
    const v = VALUE[k](d);
    return !picked[k].length || (v != null && picked[k].includes(v));
  }));

/**
 * The library filters in a popup. Each chip shows how many documents it would give with the other
 * groups as chosen; choices reach the list only with the "Xem" button.
 */
export default function DocFilterDialog({ docs, groups, value, onApply, onClose }: {
  docs: LibraryDoc[]; groups: FilterGroup[]; value: Picked; onApply: (p: Picked) => void; onClose: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    box.current?.showModal(); // traps focus and closes on Escape
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const total = filterDocs(docs, draft).length;
  const toggle = (k: keyof Picked, v: string) =>
    setDraft((p) => ({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] }));

  return (
    <dialog ref={box} aria-label="Bộ lọc" onClose={onClose} onClick={(e) => { if (e.target === box.current) onClose(); }}
      className="m-auto w-[min(46rem,calc(100vw-1.5rem))] max-h-[85dvh] overflow-hidden rounded-2xl bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/40">
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 py-3">
          <div>
            <h2 className="text-lg">Bộ lọc</h2>
            <p className="text-xs text-slate-500" aria-live="polite">{total} tài liệu phù hợp</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="grid size-11 shrink-0 place-items-center rounded-full bg-slate-100 hover:bg-slate-200"><Icon n="x" className="size-4" /></button>
        </div>
        <div className="min-h-0 flex-1 divide-y divide-line overflow-y-auto px-5">
          {groups.filter((g) => g.options.length).map((g) => (
            <fieldset key={g.key} className="py-4">
              <legend className="float-left mb-2 w-full text-sm font-bold">{g.label}</legend>
              <div className="clear-both flex flex-wrap gap-2">
                {g.options.map(([v, text]) => {
                  const on = draft[g.key].includes(v);
                  const count = filterDocs(docs, { ...draft, [g.key]: [v] }).length;
                  return (
                    <button key={v} type="button" aria-pressed={on} disabled={!on && !count} onClick={() => toggle(g.key, v)}
                      className={`flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm transition disabled:opacity-40 lg:min-h-8 ${on ? "border-indigo-brand bg-indigo-50 font-bold text-indigo-brand" : "border-line bg-white enabled:hover:border-indigo-300"}`}>
                      {text}<span className="text-xs text-slate-500">{count}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="flex shrink-0 gap-2 border-t border-line p-3 md:px-5">
          <button type="button" onClick={() => setDraft(NONE)} className="min-h-11 rounded-xl border border-line px-4 text-sm font-bold hover:bg-slate-50">Xoá bộ lọc</button>
          <button type="button" onClick={() => onApply(draft)} className="min-h-11 flex-1 rounded-xl bg-indigo-brand text-sm font-bold text-white hover:bg-indigo-700">Xem {total} tài liệu</button>
        </div>
      </div>
    </dialog>
  );
}
