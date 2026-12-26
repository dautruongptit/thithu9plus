import { useEffect, useRef, useState, type ReactNode } from "react";

export const menuItem = "flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold hover:bg-slate-100";

/** A "⋯" button with a short list of actions; it closes on a choice, a press outside or Escape. */
export default function MoreMenu({ label, quiet, children }: { label: string; quiet?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}
        className={"grid min-h-11 min-w-11 place-items-center rounded-full text-lg font-bold leading-none " + (quiet ? "text-slate-400 hover:bg-slate-100 lg:min-h-7 lg:min-w-7" : "border border-line bg-white hover:bg-slate-50 lg:min-h-8 lg:min-w-8")}>⋯</button>
      {/* a press on any action closes the list */}
      {open && <div onClick={() => setOpen(false)} className="absolute right-0 top-full z-20 mt-1 w-52 rounded-xl border border-line bg-white p-1 shadow-xl">{children}</div>}
    </div>
  );
}
