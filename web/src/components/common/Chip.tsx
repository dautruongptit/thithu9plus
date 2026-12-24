import { type ReactNode } from "react";

export function Chip({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "indigo" | "mint" | "coral" }) {
  const t = {
    slate: "bg-slate-100 text-slate-700",
    indigo: "bg-indigo-50 text-indigo-700",
    mint: "bg-emerald-50 text-emerald-700",
    coral: "bg-red-50 text-red-600",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${t}`}>{children}</span>;
}
