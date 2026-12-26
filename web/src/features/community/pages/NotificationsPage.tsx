import { useEffect, useState } from "react";
import { btnGhost } from "@/components/common";
import { ago } from "@/lib/notifications";
import { community, messageOf } from "../api";
import Toast from "../components/Toast";
import Shell, { Empty, Failed, Loading, Paged } from "../components/ui";
import { useToast } from "../hooks";
import type { CommunityNotice } from "../types";

export default function NotificationsPage() {
  const { toast, run } = useToast();
  const [items, setItems] = useState<CommunityNotice[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => { setError(null); community.notices().then((f) => setItems(f.items)).catch((e) => setError(messageOf(e))); };
  useEffect(load, []);
  /** One notice, or all of them. */
  const mark = async (id?: number) => {
    await community.readNotices(id);
    setItems((list) => list && list.map((n) => (id === undefined || n.id === id ? { ...n, unread: false } : n)));
  };
  const unread = items?.filter((n) => n.unread).length ?? 0;
  return (
    <Shell title="Thông báo cộng đồng">
      {unread > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-500">{unread} thông báo chưa đọc</p>
          <button type="button" onClick={() => void run(() => mark(), "Đã đánh dấu đã đọc.")} className={btnGhost + " !py-2"}>Đánh dấu tất cả đã đọc</button>
        </div>
      )}
      {!items ? (error ? <Failed message={error} retry={load} /> : <Loading />) : items.length === 0 ? <Empty>Chưa có thông báo nào.</Empty> : (
        <Paged items={items}>{(n) => (
          <div key={n.id} className={`flex items-center gap-2 rounded-xl p-3 ${n.unread ? "bg-indigo-50" : "bg-white"}`}>
            <a href={"#" + n.link} onClick={() => { if (n.unread) void run(() => mark(n.id)); }} className="min-h-11 min-w-0 flex-1">
              <span className={`block text-sm [overflow-wrap:anywhere] ${n.unread ? "font-bold" : ""}`}>{n.message}</span>
              <span className="block text-xs text-slate-500">{ago(n.createdAt)}</span>
            </a>
            {n.unread && <button type="button" onClick={() => void run(() => mark(n.id))} className="min-h-11 shrink-0 px-2 text-xs font-bold text-indigo-brand">Đã đọc</button>}
          </div>
        )}</Paged>
      )}
      <Toast toast={toast} />
    </Shell>
  );
}
