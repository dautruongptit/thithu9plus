import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import type { User } from "@/lib/api";

const words = (name: string) => name.trim().split(/\s+/).filter(Boolean);

/** Vietnamese names end with the given name: "Nguyễn Huyền" -> "Huyền". */
const givenName = (name: string) => words(name).at(-1) ?? "Tài khoản";

/** "Nguyễn Văn An" -> "NA". */
function initials(name: string): string {
  const w = words(name);
  if (!w.length) return "?";
  return (w.length === 1 ? w[0].slice(0, 2) : w[0][0] + w[w.length - 1][0]).toUpperCase();
}

const rowCls = "flex w-full items-center min-h-11 gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink hover:bg-slate-100";

const Avatar = ({ name }: { name: string }) => (
  <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-mint text-xs font-extrabold text-ink">{initials(name)}</span>
);

/** Avatar and given name in the header; opens the account menu. */
export default function AccountMenu({ user, route, onLogout }: { user: User; route: string; onLogout: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [languages, setLanguages] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const close = () => { setOpen(false); setLanguages(false); };
  useEffect(close, [route]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) close(); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") { close(); button.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button ref={button} type="button" onClick={() => (open ? close() : setOpen(true))} aria-expanded={open} aria-controls="account-menu" aria-label={`Tài khoản ${user.name}`}
        className="flex min-h-11 items-center gap-2 rounded-full py-0.5 pl-0.5 pr-0.5 text-sm font-bold text-ink transition hover:bg-slate-100 min-[360px]:pr-1.5 sm:pr-2.5">
        <Avatar name={user.name} />
        <span className="hidden max-w-14 truncate min-[360px]:block sm:max-w-28">{givenName(user.name)}</span>
        <Icon n="chevron" className={`hidden size-4 text-slate-400 transition sm:block ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div id="account-menu" className="absolute right-0 top-12 z-10 w-72 max-w-[calc(100vw-2rem)] overflow-y-auto max-h-[calc(100dvh-4.5rem)] rounded-2xl border border-line bg-white p-2 shadow-xl">
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar name={user.name} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{user.name}</span>
              <span className="block break-all text-xs text-slate-500">{user.email}</span>
            </span>
          </div>
          <div className="my-1 h-px bg-line" />
          <a href={"#" + ROUTES.profile} onClick={close} className={rowCls}><Icon n="user" className="size-5 text-slate-500" />Thông tin của tôi</a>
          <a href={"#" + ROUTES.settings} onClick={close} className={rowCls}><Icon n="settings" className="size-5 text-slate-500" />Cài đặt chung</a>
          <button type="button" onClick={() => setLanguages(!languages)} aria-expanded={languages} className={rowCls}>
            <Icon n="globe" className="size-5 text-slate-500" />Ngôn ngữ
            <span className="ml-auto text-xs font-semibold text-slate-500">Tiếng Việt</span>
            <Icon n="chevron" className={`size-4 text-slate-400 transition ${languages ? "rotate-180" : ""}`} />
          </button>
          {languages && (
            <ul className="mb-1 ml-11 mr-3 grid gap-1 text-sm font-semibold">
              <li className="flex items-center justify-between py-1.5">Tiếng Việt<Icon n="check" className="size-4 text-indigo-brand" /></li>
              <li className="flex items-center justify-between py-1.5 text-slate-400">English<span className="text-xs">Chưa có</span></li>
            </ul>
          )}
          <a href={"#" + ROUTES.help} onClick={close} className={rowCls}><Icon n="help" className="size-5 text-slate-500" />Trợ giúp</a>
          <div className="my-1 h-px bg-line" />
          <button type="button" onClick={() => { close(); void onLogout(); }} className={rowCls + " !text-red-600 hover:!bg-red-50"}><Icon n="logout" />Đăng xuất</button>
        </div>
      )}
    </div>
  );
}
