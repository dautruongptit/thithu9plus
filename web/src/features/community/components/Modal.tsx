import { useEffect, useRef, type ReactNode } from "react";
import { btnGhost, btnPrimary } from "@/components/common";

/** A native dialog: focus stays inside and Esc closes it. */
export default function Modal({ title, onClose, onConfirm, confirm = "Đồng ý", danger, children }:
  { title: string; onClose: () => void; onConfirm: () => void; confirm?: string; danger?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-label={title}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl p-0 backdrop:bg-black/40">
      <div className="p-5">
        <h2 className="text-lg">{title}</h2>
        <div className="mt-2 text-sm">{children}</div>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btnGhost + " !py-2"}>Hủy</button>
          <button type="button" onClick={onConfirm} className={btnPrimary + " !py-2" + (danger ? " !bg-red-600" : "")}>{confirm}</button>
        </div>
      </div>
    </dialog>
  );
}
