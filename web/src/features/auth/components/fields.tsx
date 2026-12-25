import { useState } from "react";
import { Icon } from "@/components/common";

export const inputCls =
  "h-12 w-full rounded-xl border border-line bg-slate-50 px-3.5 text-sm outline-none transition focus:border-indigo-brand focus:bg-white";

type PasswordProps = { id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string; placeholder: string };

export function PasswordField({ id, label, value, onChange, autoComplete, placeholder }: PasswordProps) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">{label}</label>
      <div className="relative">
        <input id={id} type={show ? "text" : "password"} className={inputCls + " pr-12"} value={value}
          onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} placeholder={placeholder} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"><Icon n="eye" className="size-4" /></button>
      </div>
    </div>
  );
}

export function FormMessage({ error, info }: { error?: string | null; info?: string | null }) {
  return (
    <>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
      {info && <p role="status" className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-sm font-semibold text-indigo-700">{info}</p>}
    </>
  );
}
