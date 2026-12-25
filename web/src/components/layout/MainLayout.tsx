import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Icon, Logo, btnPrimary, btnGhost } from "@/components/common";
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
  const isAdmin = user?.role === "ADMIN"; // only hides the link; the server checks the role
  const [open, setOpen] = useState(false);
  const [bell, setBell] = useState(false);
  const nav = isAdmin ? [...NAV, ["Quản trị", ROUTES.admin] as [string, string]] : NAV;
  useEffect(() => setOpen(false), [route]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); document.getElementById("gsearch")?.focus(); } };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);

  const onSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem("q") as HTMLInputElement;
    const q = input.value.trim();
    if (!q) return;
    input.value = "";
    location.hash = `${ROUTES.search}?q=${encodeURIComponent(q)}`;
  };

  return (
    <div className="min-h-screen bg-paper">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.querySelector("main")?.scrollIntoView(); }} className="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:bg-white focus:p-3">Bỏ qua đến nội dung</a>
      <header className="sticky top-0 z-50 border-b border-line bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 md:px-8">
          <a href="#/" aria-label="Sĩ Tử 9+ - Trang chủ"><Logo /></a>
          <nav aria-label="Điều hướng chính" className="ml-4 hidden items-center gap-1 xl:flex">
            {nav.map(([l, h]) => {
              const active = route === h || (h !== "/" && route.startsWith(h));
              return (
                <a key={h} href={"#" + h} className={`whitespace-nowrap rounded-xl px-3 py-2 text-[13px] font-bold transition ${active ? "bg-indigo-50 text-indigo-brand" : "text-slate-600 hover:bg-slate-100"}`}>
                  {l}
                </a>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <form role="search" onSubmit={onSearch} className="relative hidden md:block">
              <label htmlFor="gsearch" className="sr-only">Tìm kiếm</label>
              <Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input id="gsearch" name="q" placeholder="Tìm đề, tài liệu..." className="h-10 w-48 rounded-xl border border-line bg-slate-50 pl-9 pr-14 text-sm outline-none focus:border-indigo-brand lg:w-56" />
              <kbd className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md border border-line bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500">⌘K</kbd>
            </form>
            <div className="relative">
              <button onClick={() => setBell(!bell)} aria-label="Nhắc nhở học tập" className="relative grid size-10 place-items-center rounded-xl border border-line bg-white hover:bg-slate-50">
                <Icon n="bell" />
              </button>
              {bell && (
                <div className="absolute right-0 top-12 w-72 rounded-2xl border border-line bg-white p-4 text-sm">
                  <p className="font-bold">Nhắc nhở</p>
                  <p className="mt-2 text-slate-500">Chưa có nhắc nhở nào.</p>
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
                <button type="button" onClick={() => logout()} className={btnGhost + " !hidden !px-4 !py-2.5 sm:!inline-flex"}>Đăng xuất</button>
                <a href={"#" + ROUTES.login} className="grid size-10 place-items-center rounded-full bg-mint text-sm font-extrabold text-ink sm:hidden" aria-label="Tài khoản">{initials(user.name)}</a>
              </>
            ) : (
              <>
                <a href={"#" + ROUTES.login} className={btnPrimary + " !hidden !py-2.5 sm:!inline-flex"}>Đăng nhập</a>
                <a href={"#" + ROUTES.login} className="grid size-10 place-items-center rounded-full bg-mint text-ink sm:hidden" aria-label="Đăng nhập"><Icon n="users" className="size-5" /></a>
              </>
            )}
            <button className="grid size-10 place-items-center rounded-xl border border-line xl:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Mở menu"><Icon n={open ? "x" : "menu"} /></button>
          </div>
        </div>
        {open && (
          <nav aria-label="Menu di động" className="border-t border-line bg-white p-4 xl:hidden">
            <div className="grid gap-1">
              {nav.map(([l, h]) => <a key={h} href={"#" + h} className="rounded-xl px-3 py-3 font-bold hover:bg-slate-100">{l}</a>)}
              <a href={"#" + ROUTES.search} className="rounded-xl px-3 py-3 font-bold hover:bg-slate-100 md:hidden">Tìm kiếm</a>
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
