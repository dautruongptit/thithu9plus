import { useEffect, useRef } from "react";
import { Icon, Logo } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";

export type MenuItem = { label: string; href: string; icon: string };

const SWIPE = 70; // px a finger must travel to the left to close the menu

/** Menu list that slides in from the left on screens without the top navigation. */
export default function MobileMenu({ open, onClose, items, route }: {
  open: boolean; onClose: () => void; items: MenuItem[]; route: string;
}) {
  const panel = useRef<HTMLDivElement>(null);

  const startX = useRef(0);

  // While open: the page behind stays put, Escape closes, focus moves in and then back.
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => { removeEventListener("keydown", key); document.body.style.overflow = ""; before?.focus(); };
  }, [open, onClose]);

  return (
    <div className="xl:hidden" inert={!open}>
      <div onClick={onClose} aria-hidden="true"
        className={`fixed inset-0 z-[55] bg-ink/40 transition-opacity motion-reduce:transition-none ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} />
      <div ref={panel} tabIndex={-1}
        onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { if (startX.current - e.changedTouches[0].clientX >= SWIPE) onClose(); }} role="dialog" aria-modal="true" aria-label="Menu"
        className={`fixed inset-y-0 left-0 z-[56] flex w-72 max-w-[82vw] flex-col bg-white shadow-2xl outline-none transition-[translate,visibility] duration-200 motion-reduce:transition-none ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}>
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
          <Logo />
          <button type="button" onClick={onClose} aria-label="Đóng menu" className="grid size-11 place-items-center rounded-xl hover:bg-slate-100"><Icon n="x" /></button>
        </div>
        <nav aria-label="Menu di động" className="min-h-0 flex-1 overflow-y-auto">
          <ul>
            {items.map((item) => {
              const active = route === item.href || (item.href !== "/" && item.href !== ROUTES.login && route.startsWith(item.href));
              return (
                <li key={item.href} className="border-b border-line">
                  <a href={"#" + item.href} onClick={onClose} aria-current={active ? "page" : undefined}
                    className={`flex min-h-13 items-center gap-3 px-4 font-bold ${active ? "bg-indigo-50 text-indigo-brand" : "hover:bg-slate-50"}`}>
                    <Icon n={item.icon} className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1">{item.label}</span>
                    <Icon n="right" className="size-4 shrink-0 text-slate-400" />
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
