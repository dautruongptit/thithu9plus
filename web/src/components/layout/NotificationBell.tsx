import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/common";
import { useAuth } from "@/lib/auth";
import { notifications, type Feed } from "@/lib/notifications";
import { ROUTES } from "@/routes/routeConfig";
import NoticeList from "./NoticeList";

const SHOWN = 4;

export default function NotificationBell({ route }: { route: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = () => {
    setFailed(false);
    notifications.feed(user?.id).then(setFeed).catch(() => setFailed(true));
  };
  useEffect(() => {
    setFeed(null);
    if (user) load();
  }, [user?.id]);
  // messages and friend requests reach the badge while the page just sits there
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => { if (!document.hidden) notifications.feed(user.id).then(setFeed).catch(() => {}); }, 45000);
    return () => clearInterval(timer);
  }, [user?.id]);
  // new notices show on the badge as the reader moves around
  useEffect(() => {
    setOpen(false);
    if (user && feed) load();
  }, [route]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("mousedown", outside);
    addEventListener("keydown", escape);
    return () => { removeEventListener("mousedown", outside); removeEventListener("keydown", escape); };
  }, [open]);

  const unread = user ? feed?.unread ?? 0 : 0;
  const markRead = async () => {
    try {
      await notifications.markRead(user?.id);
      setFeed((f) => f && { unread: 0, items: f.items.map((n) => ({ ...n, unread: false })) });
    } catch {
      setFailed(true);
    }
  };
  const note = (text: string) => <p className="px-4 py-4 text-sm text-slate-500">{text}</p>;

  return (
    <div ref={box} className="sm:relative">
      <button type="button" onClick={() => { if (!open && user) load(); setOpen(!open); }} aria-expanded={open}
        aria-label={unread ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}
        className="relative grid size-11 place-items-center rounded-xl border border-line bg-white hover:bg-slate-50">
        <Icon n="bell" />
        {unread > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-5 text-white">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="absolute inset-x-3 top-16 overflow-hidden rounded-2xl border border-line bg-white shadow-xl sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96">
          <div className="flex items-center justify-between gap-3 px-4 pt-2">
            <h2 className="text-base">Thông báo</h2>
            {unread > 0 && <button type="button" onClick={markRead} className="min-h-11 text-sm font-semibold text-indigo-brand hover:underline">Đánh dấu đã đọc</button>}
          </div>
          <div className="max-h-[60dvh] overflow-y-auto">
            {!user ? note("Đăng nhập để xem thông báo.")
              : failed ? note("Chưa tải được thông báo.")
              : !feed ? note("Đang tải…")
              : feed.items.length === 0 ? note("Chưa có thông báo nào.")
              : <NoticeList items={feed.items.slice(0, SHOWN)} onOpen={() => setOpen(false)} />}
          </div>
          <div className="flex items-center justify-center gap-6 border-t border-line">
            <a href={"#" + (user ? ROUTES.notifications : ROUTES.login)} onClick={() => setOpen(false)} className="flex min-h-11 items-center text-sm font-semibold text-indigo-brand">{user ? "Xem tất cả" : "Đăng nhập"}</a>
            <a href={"#" + ROUTES.calendar} onClick={() => setOpen(false)} className="flex min-h-11 items-center text-sm font-semibold text-slate-600">Lịch học</a>
          </div>
        </div>
      )}
    </div>
  );
}
