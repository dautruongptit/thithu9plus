import { Icon } from "@/components/common";
import { PART_FILL, PART_KIND, PART_NAME, type Part } from "./parts";

type Props = {
  parts: Part[];
  active: string;
  count: (p: Part) => { done: number; total: number; flagged: number };
  onSelect: (p: Part) => void;
};

/** Phần I / II / III selector on the bubble sheet. Answers live above this component, so switching never clears them. */
export default function PartTabs({ parts, active, count, onSelect }: Props) {
  return (
    <div role="tablist" aria-label="Chọn phần của đề" className="flex gap-2">
      {parts.map((p) => {
        const { done, total, flagged } = count(p);
        const on = p === active;
        return (
          <button key={p} type="button" role="tab" aria-selected={on} onClick={() => onSelect(p)}
            className={`min-w-0 flex-1 rounded-2xl border-2 px-2 py-2 text-left transition md:px-4 md:py-2.5 ${on ? PART_FILL[p] : "border-line bg-white text-slate-700 hover:border-slate-400"}`}>
            <span className="flex items-baseline justify-between gap-1">
              <span className="text-sm font-extrabold">{PART_NAME[p]}</span>
              <span className="flex items-center gap-1 font-mono text-xs font-bold">
                {flagged > 0 && <span className={`flex items-center ${on ? "" : "text-coral"}`} aria-label={`${flagged} câu xem lại`}><Icon n="flag" className="size-3" />{flagged}</span>}
                {done}/{total}
              </span>
            </span>
            <span className="block truncate text-[11px] font-semibold opacity-80 md:text-xs">{PART_KIND[p]}</span>
          </button>
        );
      })}
    </div>
  );
}
