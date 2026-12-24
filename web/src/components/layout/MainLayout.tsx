import { useEffect, useState, type ReactNode } from "react";
import { Icon, btnPrimary, btnGhost } from "@/components/common";
import { NAV, ROUTES } from "@/routes/routeConfig";
import { useAuth } from "@/lib/auth";
import Footer from "./Footer";

/** Initials for the avatar, e.g. "Nguyễn Văn A" -> "NA". */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const chars = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0];
  return chars.toUpperCase();
}

export default function MainLayout({ route, children }: { route: string; children: ReactNode }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [bell, setBell] = useState(false);
  useEffect(() => setOpen(false), [route]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); document.getElementById("gsearch")?.focus(); } };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.querySelector("main")?.scrollIntoView(); }} className="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:bg-white focus:p-3">Bỏ qua đến nội dung</a>
      <header className="sticky top-0 z-50 border-b border-line bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 md:px-8">
          <a href="#/" className="flex items-center gap-2 font-extrabold tracking-tight" aria-label="LuyenThi24 - Trang chủ">
            <span className="grid size-9 place-items-center rounded-xl bg-indigo-brand text-mint"><Icon n="cap" /></span>
            <span className="text-lg">LuyenThi<span className="text-indigo-brand">24</span></span>
          </a>
          <nav aria-label="Điều hướng chính" className="ml-4 hidden items-center gap-1 xl:flex">
            {NAV.map(([l, h], i) => (
              <a key={h} href={"#" + h} className={`whitespace-nowrap rounded-xl px-3 py-2 text-[13px] font-bold transition ${route === h ? "bg-indigo-50 text-indigo-brand" : "text-slate-600 hover:bg-slate-100"} ${i === 0 ? "ring-1 ring-indigo-200" : ""}`}>
                {l}
                {i === 0 && <span className="ml-1.5 rounded-full bg-mint px-1.5 py-0.5 text-[9px] font-extrabold text-ink">CORE</span>}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <label className="relative hidden md:block">
              <span className="sr-only">Tìm kiếm</span>
              <Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input id="gsearch" placeholder="Tìm đề, tài liệu..." className="h-10 w-48 rounded-xl border border-line bg-slate-50 pl-9 pr-14 text-sm outline-none focus:border-indigo-brand lg:w-56" />
              <kbd className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md border border-line bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500">⌘K</kbd>
            </label>
            <div className="relative">
              <button onClick={() => setBell(!bell)} aria-label="Nhắc nhở học tập" className="relative grid size-10 place-items-center rounded-xl border border-line bg-white hover:bg-slate-50">
                <Icon n="bell" />
                <span className="absolute right-2 top-2 size-2 rounded-full bg-coral" />
              </button>
              {bell && (
                <div className="absolute right-0 top-12 w-72 rounded-2xl border border-line bg-white p-4 text-sm">
                  <p className="font-bold">Nhắc nhở hôm nay</p>
                  <p className="mt-2 text-slate-600">19:30 - Thi thử Toán đề số 12</p>
                  <p className="mt-1 text-slate-600">21:00 - Ôn 15 câu sai môn Hóa</p>
                  <a href="#/lich-hoc" onClick={() => setBell(false)} className="mt-3 block font-bold text-indigo-brand">Mở lịch học →</a>
                </div>
              )}
            </div>
            {user ? (
              <>
                <a href={"#" + ROUTES.login} title={user.name} className="hidden max-w-[11rem] items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-bold text-ink hover:bg-slate-100 sm:inline-flex">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mint text-xs font-extrabold text-ink">{initials(user.name)}</span>
                  <span className="truncate">{user.name}</span>
                </a>
                <button type="button" onClick={() => logout()} className={btnGhost + " hidden !px-4 !py-2.5 sm:inline-flex"}>Đăng xuất</button>
                <a href={"#" + ROUTES.login} className="grid size-10 place-items-center rounded-full bg-mint text-sm font-extrabold text-ink sm:hidden" aria-label="Tài khoản">{initials(user.name)}</a>
              </>
            ) : (
              <>
                <a href={"#" + ROUTES.login} className={btnPrimary + " hidden !py-2.5 sm:inline-flex"}>Đăng nhập</a>
                <a href={"#" + ROUTES.login} className="grid size-10 place-items-center rounded-full bg-mint text-ink sm:hidden" aria-label="Đăng nhập"><Icon n="users" className="size-5" /></a>
              </>
            )}
            <button className="grid size-10 place-items-center rounded-xl border border-line xl:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Mở menu"><Icon n={open ? "x" : "menu"} /></button>
          </div>
        </div>
        {open && (
          <nav aria-label="Menu di động" className="border-t border-line bg-white p-4 xl:hidden">
            <div className="grid gap-1">
              {NAV.map(([l, h]) => <a key={h} href={"#" + h} className="rounded-xl px-3 py-3 font-bold hover:bg-slate-100">{l}</a>)}
              <a href="#/lich-hoc" className="rounded-xl px-3 py-3 font-bold hover:bg-slate-100">Lịch học & Nhắc nhở</a>
              {user ? (
                <button type="button" onClick={() => logout()} className="rounded-xl px-3 py-3 text-left font-bold text-coral hover:bg-slate-100">Đăng xuất ({user.name})</button>
              ) : (
                <a href={"#" + ROUTES.login} className="rounded-xl px-3 py-3 font-bold text-indigo-brand hover:bg-slate-100">Đăng nhập / Đăng ký</a>
              )}
            </div>
          </nav>
        )}
      </header>
      {children}
      <Footer />
    </div>
  );
}
