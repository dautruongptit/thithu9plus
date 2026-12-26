import { useEffect, useState } from "react";
import { Card, Crumbs, Page, btnGhost } from "@/components/common";
import NoticeList from "@/components/layout/NoticeList";
import { useAuth } from "@/lib/auth";
import { notifications, type Feed } from "@/lib/notifications";
import SignInFirst from "../components/SignInFirst";

export default function NotificationsPage() {
  const { user, loading } = useAuth();
  const [feed, setFeed] = useState<Feed | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    notifications.feed(user.id).then((f) => { if (active) setFeed(f); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [user?.id]);

  if (!user) return <SignInFirst title="Thông báo" loading={loading} />;
  const markRead = () => notifications.markRead(user.id)
    .then(() => setFeed((f) => f && { unread: 0, items: f.items.map((n) => ({ ...n, unread: false })) }))
    .catch(() => setFailed(true));

  return (
    <Page title="Thông báo">
      <div className="mx-auto max-w-2xl">
        <Crumbs items={[["Trang chủ", "#/"], ["Thông báo"]]} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl">Thông báo</h1>
          {!!feed?.unread && <button type="button" onClick={markRead} className={btnGhost}>Đánh dấu đã đọc</button>}
        </div>
        <Card className="mt-3 overflow-hidden py-1">
          {failed ? <p role="alert" className="p-6 text-sm text-red-700">Chưa tải được thông báo. Kiểm tra mạng rồi tải lại trang.</p>
            : !feed ? <p className="p-6 text-sm text-slate-500">Đang tải…</p>
            : feed.items.length === 0 ? <p className="p-6 text-sm text-slate-500">Chưa có thông báo nào.</p>
            : <NoticeList items={feed.items} />}
        </Card>
      </div>
    </Page>
  );
}
