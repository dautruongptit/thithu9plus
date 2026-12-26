import { ago, type Notice } from "@/lib/notifications";

/** One row per notice; unread ones carry a dot. */
export default function NoticeList({ items, onOpen }: { items: Notice[]; onOpen?: () => void }) {
  return (
    <ul>
      {items.map((n) => {
        const body = (
          <>
            <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${n.unread ? "bg-indigo-brand" : ""}`} />
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <span className="block text-sm">{n.unread && <span className="sr-only">Chưa đọc: </span>}{n.message}</span>
              <span className="mt-0.5 block text-xs text-slate-500">{ago(n.createdAt)}</span>
            </span>
          </>
        );
        const row = "flex gap-2.5 px-4 py-2.5 text-left";
        return (
          <li key={n.id}>
            {n.link ? <a href={"#" + n.link} onClick={onOpen} className={row + " hover:bg-slate-50"}>{body}</a> : <div className={row}>{body}</div>}
          </li>
        );
      })}
    </ul>
  );
}
