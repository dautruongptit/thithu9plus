import { useEffect, useRef, useState } from "react";
import { Avatar as Face, Icon } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import type { User } from "@/lib/api";
import { useAvatar } from "@/lib/avatar";
import { examTheme, saveExamTheme, type ExamTheme } from "@/features/exam/theme";
import { SOCIAL } from "@/features/social/flag";
import AccountRows from "@/features/social/components/AccountRows";

const rowCls = "flex w-full items-center min-h-11 gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink hover:bg-slate-100";

const Avatar = ({ name, image }: { name: string; image: string | null }) => <Face name={name} image={image} className="size-9 text-xs" />;

/** Exam-room background, chosen right in the menu. */
function ThemeRow() {
  const [theme, setTheme] = useState(examTheme);
  const options: [ExamTheme, string, string][] = [["dark", "Tối", "moon"], ["light", "Sáng", "sun"]];
  return (
    <div className="flex min-h-11 items-center gap-3 px-3">
      <span className="mr-auto text-sm font-semibold">Nền phòng thi</span>
      <div role="group" aria-label="Nền phòng thi" className="flex rounded-full bg-slate-100 p-0.5">
        {options.map(([value, label, icon]) => (
          <button key={value} type="button" aria-pressed={theme === value} onClick={() => { setTheme(value); saveExamTheme(value); }}
            className={`flex min-h-10 items-center gap-1 rounded-full px-2.5 text-xs font-bold lg:min-h-8 ${theme === value ? "bg-white text-indigo-brand shadow" : "text-slate-500"}`}>
            <Icon n={icon} className="size-3.5" />{label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Avatar in the header; the account menu opens on hover with a mouse, or on a press. */
export default function AccountMenu({ user, route, onLogout }: { user: User; route: string; onLogout: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [languages, setLanguages] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const image = useAvatar(user.id);
  const button = useRef<HTMLButtonElement>(null);

  const pinned = useRef(false); // opened by a press: stays until closed on purpose
  const leaving = useRef<number>(undefined);
  const close = () => { pinned.current = false; setOpen(false); setLanguages(false); };
  const press = () => {
    if (open && pinned.current) return close();
    pinned.current = true;
    setOpen(true);
  };
  const enter = (e: React.PointerEvent) => { if (e.pointerType === "mouse") { clearTimeout(leaving.current); setOpen(true); } };
  // a short wait, so crossing the gap between the avatar and the menu does not close it
  const leave = (e: React.PointerEvent) => { if (e.pointerType === "mouse" && !pinned.current) leaving.current = window.setTimeout(close, 250); };
  useEffect(() => () => clearTimeout(leaving.current), []);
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
    <div ref={box} className="relative" onPointerEnter={enter} onPointerLeave={leave}>
      <button ref={button} type="button" onClick={press} aria-expanded={open} aria-controls="account-menu" aria-label={`Tài khoản ${user.name}`}
        className="grid size-11 shrink-0 place-items-center rounded-full transition hover:bg-slate-200">
        <Avatar name={user.name} image={image} />
      </button>

      {open && (
        <div id="account-menu" className="absolute right-0 top-12 z-10 w-72 max-w-[calc(100vw-2rem)] overflow-y-auto max-h-[calc(100dvh-4.5rem)] rounded-2xl border border-line bg-white p-2 shadow-xl">
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar name={user.name} image={image} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{user.name}</span>
              <span className="block break-all text-xs text-slate-500">{user.email}</span>
            </span>
          </div>
          <div className="my-1 h-px bg-line" />
          <a href={"#" + ROUTES.profile} onClick={close} className={rowCls}><Icon n="user" className="size-5 text-slate-500" />Thông tin của tôi</a>
          {SOCIAL && <AccountRows accountId={user.id} className={rowCls} onClose={close} />}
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
          <ThemeRow />
          <a href={"#" + ROUTES.help} onClick={close} className={rowCls}><Icon n="help" className="size-5 text-slate-500" />Trợ giúp</a>
          <div className="my-1 h-px bg-line" />
          <button type="button" onClick={() => { close(); void onLogout(); }} className={rowCls + " !text-red-600 hover:!bg-red-50"}><Icon n="logout" />Đăng xuất</button>
        </div>
      )}
    </div>
  );
}
