import { Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import { Icon, Logo, btnPrimary } from "@/components/common";
import { NAV, ROUTES } from "@/routes/routeConfig";
import { useAuth } from "@/lib/auth";
import AccountMenu from "./AccountMenu";
import NotificationBell from "./NotificationBell";
import Footer from "./Footer";
import CookieConsent from "./CookieConsent";
import SearchPopup from "./SearchPopup";
import MobileMenu, { type MenuItem } from "./MobileMenu";

const MENU_ICONS: Record<string, string> = { [ROUTES.exam]: "file", [ROUTES.docs]: "down", [ROUTES.universities]: "cap", [ROUTES.qa]: "chat", [ROUTES.admin]: "settings" };

export default function MainLayout({ route, children }: { route: string; children: ReactNode }) {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "ADMIN"; // only hides the link; the server checks the role
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const nav = isAdmin ? [...NAV, ["Quản trị", ROUTES.admin] as [string, string]] : NAV;
  const openMenu = useCallback(() => setOpen(true), []);
  const closeMenu = useCallback(() => setOpen(false), []);
  useEffect(() => { setOpen(false); setSearching(false); }, [route]);
  const menu: MenuItem[] = [
    ...nav.map(([label, href]) => ({ label, href, icon: MENU_ICONS[href] ?? "right" })),
    { label: "Tìm kiếm", href: ROUTES.search, icon: "search" },
    ...(user ? [] : [{ label: "Đăng nhập / Đăng ký", href: ROUTES.login, icon: "user" }]),
  ];
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); setSearching(true); } };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.querySelector("main")?.scrollIntoView(); }} className="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:bg-white focus:p-3">Bỏ qua đến nội dung</a>
      <header className="sticky top-0 z-50 border-b border-line bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-1.5 px-3 min-[400px]:gap-3 min-[400px]:px-4 md:px-8">
          <button type="button" className="grid size-11 shrink-0 place-items-center rounded-xl border border-line xl:hidden" onClick={openMenu} aria-expanded={open} aria-label="Mở menu"><Icon n="menu" /></button>
          <a href="#/" aria-label="Sĩ Tử 9+ - Trang chủ" className="inline-flex min-h-11 items-center"><Logo /></a>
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
          <div className="ml-auto flex items-center gap-1.5 min-[400px]:gap-2">
            <button type="button" onClick={() => setSearching(true)} aria-haspopup="dialog" aria-label="Tìm kiếm" title="Tìm kiếm (Ctrl+K)"
              className="grid size-11 shrink-0 place-items-center rounded-xl border border-line hover:bg-slate-100">
              <Icon n="search" />
            </button>
            <NotificationBell route={route} />
            {user ? (
              <AccountMenu user={user} route={route} onLogout={logout} />
            ) : (
              <>
                <a href={"#" + ROUTES.login} className={btnPrimary + " !hidden !py-2.5 sm:!inline-flex"}>Đăng nhập</a>
                <a href={"#" + ROUTES.login} className="grid size-11 place-items-center rounded-full bg-mint text-ink sm:hidden" aria-label="Đăng nhập"><Icon n="users" className="size-5" /></a>
              </>
            )}
          </div>
        </div>
      </header>
      {searching && <SearchPopup onClose={() => setSearching(false)} />}
      <MobileMenu open={open} onClose={closeMenu} items={menu} route={route} />
      {/* takes the spare height, so a short page still ends with the footer at the bottom */}
      {/* a page fetched on first visit waits here, so the header and footer stay put */}
      <div className="flex-1"><Suspense fallback={<p role="status" className="py-16 text-center text-slate-500">Đang tải…</p>}>{children}</Suspense></div>
      <Footer />
      <CookieConsent />
    </div>
  );
}
