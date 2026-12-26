import { useEffect, useRef, type FormEvent } from "react";
import { Icon } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";

/** The header search: a pill-shaped box that drops from the top. Escape or a press outside closes it. */
export default function SearchPopup({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    box.current?.showModal();
    input.current?.focus();
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = input.current?.value.trim();
    if (!q) return;
    location.hash = `${ROUTES.search}?q=${encodeURIComponent(q)}`;
    onClose();
  };

  return (
    <dialog ref={box} aria-label="Tìm kiếm" onClose={onClose} onClick={(e) => { if (e.target === box.current) onClose(); }}
      className="m-0 w-full max-w-none bg-white p-0 text-ink shadow-xl backdrop:bg-ink/30">
      <form role="search" onSubmit={submit} className="mx-auto flex max-w-2xl items-center gap-2 px-3 py-4 md:py-8">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="gsearch" className="sr-only">Từ khóa</label>
          <Icon n="search" className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input ref={input} id="gsearch" type="search" enterKeyHint="search" placeholder="Bạn tìm gì hôm nay?"
            className="h-11 w-full rounded-full bg-[#f5f5f7] pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-indigo-brand/40" />
        </div>
        <button type="button" onClick={onClose} aria-label="Đóng tìm kiếm" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-slate-100"><Icon n="x" /></button>
      </form>
    </dialog>
  );
}
