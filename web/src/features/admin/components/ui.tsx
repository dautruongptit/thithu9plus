import { useEffect, useRef, useState, type ReactNode } from "react";
import { btnGhost } from "@/components/common";
import { ApiError } from "@/lib/api";

export const inputCls =
  "h-11 w-full rounded-xl border border-line bg-slate-50 px-3 text-sm outline-none transition focus:border-indigo-brand focus:bg-white";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-60";
export const btnSmall = "rounded-xl border border-line bg-white px-3 py-2 text-sm font-bold transition hover:bg-slate-50";

export function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return "Phiên đăng nhập đã hết. Hãy đăng nhập lại.";
    if (e.status === 403) return "Tài khoản của bạn không có quyền quản trị.";
    if (e.status < 500) return e.message;
  }
  return "Không kết nối được máy chủ. Hãy thử lại sau.";
}

export function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold">{label}{required && <span className="text-red-600"> *</span>}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export type Message = { ok: boolean; text: string };

export function Notice({ message }: { message: Message | null }) {
  if (!message) return null;
  return (
    <p role={message.ok ? "status" : "alert"}
      className={`rounded-xl border px-3.5 py-2.5 text-sm font-semibold ${message.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}>
      {message.text}
    </p>
  );
}

/** Asks before deleting. Stays open and shows the reason when the delete fails. */
export function ConfirmDelete({ title, children, onConfirm, onClose }: { title: string; children: ReactNode; onConfirm: () => Promise<void>; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <dialog ref={dialog} aria-labelledby="confirm-title" onCancel={(e) => { e.preventDefault(); if (!busy) onClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-line bg-white p-6 text-ink backdrop:bg-ink/60">
      <h2 id="confirm-title" className="text-xl">{title}</h2>
      <div className="mt-2 text-sm text-slate-600 [overflow-wrap:anywhere]">{children}</div>
      <div className="mt-4"><Notice message={error ? { ok: false, text: error } : null} /></div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" autoFocus disabled={busy} onClick={onClose} className={btnGhost}>Giữ lại</button>
        <button type="button" disabled={busy} onClick={confirm} className={btnDanger}>{busy ? "Đang xoá…" : "Xoá"}</button>
      </div>
    </dialog>
  );
}
