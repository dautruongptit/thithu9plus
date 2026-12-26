import type { ReactNode } from "react";
import { Card } from "@/components/common";
import authBg from "@/assets/auth-bg.webp";
import CookieConsent from "@/components/layout/CookieConsent";

/** Full-screen frame of the account pages (design 9a-V3): brand and card on a soft background. */
export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden p-4">
      <img src={authBg} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_28%]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/75 via-white/45 to-white/70" />

      <div className="relative z-10 w-full max-w-md">
        <Card className="p-5 shadow-xl sm:p-7 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-extrabold tracking-tight">
              <span className="grid size-9 place-items-center rounded-xl bg-indigo-brand text-sm font-extrabold text-white">9+</span>
              <span className="text-lg">Sĩ Tử <span className="text-indigo-brand">9+</span></span>
            </span>
            <span className="rounded-full whitespace-nowrap bg-mint/15 px-3 py-1 text-xs font-bold text-emerald-700">Luyện thi THPT 2027</span>
          </div>
          {children}
        </Card>
        <p className="mt-2 text-center text-sm">
          <a href="#/" className="inline-flex min-h-11 items-center font-semibold text-slate-500 hover:text-indigo-brand">← Về trang chủ</a>
        </p>
      </div>
      <CookieConsent />
    </div>
  );
}
