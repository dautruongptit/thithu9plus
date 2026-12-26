import { type ReactNode } from "react";
import { Card, Crumbs, Page, btnGhost } from "@/components/common";
import { paths } from "../hooks";
import { CONFIG } from "../config";
import MoreMark, { useAutoMore, useMoreFromServer } from "./AutoMore";

// Pieces the member pages share.

export const action = "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs font-bold hover:bg-slate-50 lg:min-h-8";

/** Title and breadcrumb of a community page. */
export default function Shell({ title, wide = false, trail, children }: { title: string; wide?: boolean; trail?: [string, string?][]; children: ReactNode }) {
  return (
    <Page title={title}>
      <div className={`mx-auto ${wide ? "max-w-5xl" : "max-w-3xl"}`}>
        <Crumbs items={[["Trang chủ", "#/"], ...(trail ?? [["Cộng đồng", "#" + paths.home] as [string, string]]), [title]]} />
        {children}
      </div>
    </Page>
  );
}

export function Empty({ children, ask = false }: { children: ReactNode; ask?: boolean }) {
  return (
    <Card className="p-6 text-center text-sm text-slate-500">
      <p>{children}</p>
      {ask && <a href={"#" + paths.home} className={btnGhost + " mt-3 !py-2"}>Xem bài viết trong cộng đồng</a>}
    </Card>
  );
}

export function Loading() {
  return <p role="status" className="py-12 text-center text-sm text-slate-500">Đang tải…</p>;
}

export function Failed({ message, retry }: { message: string; retry: () => void }) {
  return (
    <Card className="p-6 text-center text-sm">
      <p role="alert" className="text-red-700">{message}</p>
      <button type="button" onClick={retry} className={btnGhost + " mt-3 !py-2"}>Thử lại</button>
    </Card>
  );
}

type Feed<T> = { items: T[] | null; error: string | null; hasMore: boolean; retry: () => void; more: () => void };

/** A server list: loading, failure, empty, and more as the reader reaches the end. */
export function FeedList<T>({ feed, empty, children }: { feed: Feed<T>; empty: ReactNode; children: (item: T) => ReactNode }) {
  const end = useMoreFromServer(feed.hasMore, feed.items?.length ?? 0, feed.more);
  if (!feed.items) return feed.error ? <Failed message={feed.error} retry={feed.retry} /> : <Loading />;
  return (
    <>
      {feed.error && <p role="alert" className="mb-2 text-center text-xs text-red-700">{feed.error}</p>}
      {feed.items.length === 0 ? empty : <div className="space-y-3">{feed.items.map(children)}</div>}
      {feed.hasMore && <MoreMark ref={end} />}
    </>
  );
}

/** A list that is already here, shown a few at a time as the reader reaches its end. */
export function Paged<T>({ items, children }: { items: T[]; children: (item: T) => ReactNode }) {
  const { shown, end } = useAutoMore(items.length, CONFIG.pageSize);
  return (
    <>
      <div className="space-y-3">{items.slice(0, shown).map(children)}</div>
      {shown < items.length && <MoreMark ref={end} />}
    </>
  );
}

export function Tabs<K extends string>({ tabs, value, onChange }: { tabs: [K, string][]; value: K; onChange: (k: K) => void }) {
  return (
    <div className="mb-3 flex flex-wrap gap-2">
      {tabs.map(([k, label]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}
          className={`min-h-11 rounded-full border px-4 text-sm lg:min-h-9 ${value === k ? "border-indigo-brand bg-indigo-50 font-bold text-indigo-brand" : "border-line bg-white"}`}>{label}</button>
      ))}
    </div>
  );
}
