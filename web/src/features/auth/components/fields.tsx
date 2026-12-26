import { useState } from "react";
import { Icon } from "@/components/common";

export const inputCls =
  "h-12 w-full rounded-xl border border-line bg-slate-50 px-3.5 text-sm outline-none transition focus:border-indigo-brand focus:bg-white";

/** Same rule as the API, applied after lower-casing. */
export const USERNAME = /^[a-z0-9._]{3,30}$/;
export const USERNAME_HINT = "Tên đăng nhập gồm 3–30 ký tự: chữ không dấu, số, dấu chấm hoặc gạch dưới.";

/** The API's rules for a new password, one line each. Signing in does not check them. */
const passwordRules = (admin: boolean): [string, (p: string) => boolean][] => {
  const min = admin ? 10 : 8;
  return [
    [`${min}+ ký tự`, (p) => p.length >= min],
    ["In hoa", (p) => /\p{Lu}/u.test(p)],
    ["Số", (p) => /\p{Nd}/u.test(p)],
    ["Đặc biệt", (p) => /[^\p{L}\p{M}\p{Nd}\s\p{Z}]/u.test(p)],
    ["Không dấu cách", (p) => p !== "" && !/[\s\p{Z}]/u.test(p)],
  ];
};

export const passwordProblem = (password: string, admin = false) =>
  passwordRules(admin).every(([, met]) => met(password)) ? null : "Mật khẩu chưa đủ mạnh, hãy đáp ứng đủ các điều kiện bên dưới ô mật khẩu.";

/** How hard the password is to guess, from the rules it meets and its length. 0 while it is empty. */
export function passwordStrength(password: string, admin = false): 0 | 1 | 2 | 3 {
  if (!password) return 0;
  const rules = passwordRules(admin);
  const met = rules.filter(([, ok]) => ok(password)).length;
  if (met < rules.length) return met >= 3 && password.length >= 6 ? 2 : 1;
  return password.length >= 12 ? 3 : 2;
}

const STRENGTH = [["", ""], ["Yếu", "bg-red-500 text-red-600"], ["Trung bình", "bg-amber-500 text-amber-700"], ["Mạnh", "bg-emerald-600 text-emerald-700"]] as const;

function StrengthBar({ level }: { level: 0 | 1 | 2 | 3 }) {
  const [label, colors] = STRENGTH[level];
  const [bar, text] = colors.split(" ");
  return (
    <div className="flex items-center gap-2 text-xs" aria-live="polite">
      <span className="grid flex-1 grid-cols-3 gap-1" aria-hidden="true">
        {[1, 2, 3].map((step) => <span key={step} className={"h-1.5 rounded-full " + (level >= step ? bar : "bg-slate-200")} />)}
      </span>
      <span className={"w-32 shrink-0 text-right font-semibold " + (text ?? "text-slate-500")}>Độ mạnh: {label || "—"}</span>
    </div>
  );
}

export function PasswordChecklist({ value, admin = false, className = "" }: { value: string; admin?: boolean; className?: string }) {
  return (
    <div className={"space-y-1.5 " + className}>
    <StrengthBar level={passwordStrength(value, admin)} />
    <p className="text-xs font-bold text-slate-600">Yêu cầu mật khẩu</p>
    {/* one line; only a screen too narrow for it wraps */}
    <ul aria-label="Điều kiện mật khẩu" className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:gap-x-3 sm:text-xs">
      {passwordRules(admin).map(([label, met]) => {
        const ok = met(value);
        return (
          <li key={label} className={"flex items-center gap-0.5 whitespace-nowrap sm:gap-1 " + (ok ? "font-semibold text-emerald-700" : "text-slate-500")}>
            <span aria-hidden="true" className="grid size-3 shrink-0 place-items-center">{ok ? <Icon n="check" className="size-3" /> : "•"}</span>
            {label}<span className="sr-only">{ok ? ": đạt" : ": chưa đạt"}</span>
          </li>
        );
      })}
    </ul>
    </div>
  );
}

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
