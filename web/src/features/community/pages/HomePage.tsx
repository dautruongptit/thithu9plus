import { useEffect, useLayoutEffect, useState } from "react";
import { Card, Crumbs, Icon, Page, btnGhost, btnPrimary } from "@/components/common";
import { community } from "../api";
import PostDialog, { calledName } from "../components/PostDialog";
import QuestionCard from "../components/QuestionCard";
import Toast from "../components/Toast";
import { Avatar } from "../components/MemberLine";
import { FeedList } from "../components/ui";
import { paths, useFeed, useMe, useToast } from "../hooks";
import type { Overview, Post } from "../types";

type Filters = { state: string; days: number };
const NO_FILTERS: Filters = { state: "", days: 0 };
const select = "min-h-11 w-full rounded-lg border border-line bg-white px-2 text-sm lg:min-h-9";

// kept while moving between a post and the list: the filters and where the reader was
let remembered = { filters: NO_FILTERS, y: 0 };
let lastOverview: Overview | null = null;

export default function HomePage({ compose = false }: { compose?: boolean }) {
  const me = useMe()!;
  const { toast, run } = useToast();
  const [writing, setWriting] = useState(compose);
  const [filters, setFilters] = useState(remembered.filters);
  const [drawer, setDrawer] = useState(false);
  const [overview, setOverview] = useState(lastOverview);
  const feed = useFeed<Post>(`posts:${me.id}:${filters.state}:${filters.days}`, (page, size) => community.posts({ ...filters, page, size }), true);
  const set = (patch: Partial<Filters>) => { const next = { ...filters, ...patch }; remembered = { filters: next, y: 0 }; setFilters(next); };

  useEffect(() => { community.overview().then((o) => { lastOverview = o; setOverview(o); }).catch(() => {}); }, []);
  // back from a post to the same place. Noted as the list is taken away, before the next page can scroll;
  // put back in an effect, which runs after Page's own jump to the top
  useLayoutEffect(() => () => { remembered.y = window.scrollY; }, []);
  useEffect(() => {
    if (feed.items && remembered.y) window.scrollTo({ top: remembered.y, behavior: "instant" });
  }, [!!feed.items]);

  const stopWriting = () => { setWriting(false); if (compose) location.hash = paths.home; };
  // the new post is the newest of all: clear the filters so it is there at the top
  const posted = (post: Post) => {
    window.scrollTo(0, 0);
    remembered.y = 0;
    if (filters.state || filters.days) set(NO_FILTERS);
    else feed.add(post);
    // from the "ask" address the page is drawn anew, so the message is left for it
    if (compose) sessionStorage.setItem("st9_flash", "Đã đăng bài.");
    else run(() => {}, "Đã đăng bài.");
    stopWriting();
  };
  useEffect(() => {
    const flash = sessionStorage.getItem("st9_flash");
    if (flash && !compose) { sessionStorage.removeItem("st9_flash"); run(() => {}, flash); }
  }, []);

  const filtered = !!(filters.state || filters.days);
  const count = [filters.state, filters.days].filter(Boolean).length;

  const left = (
    <>
      <Card className="p-3">
        <label className="block text-xs font-semibold">Trạng thái
          <select value={filters.state} onChange={(e) => set({ state: e.target.value })} className={select + " mt-1 font-normal"}>
            <option value="">Mọi trạng thái</option><option value="unanswered">Chưa có câu trả lời</option><option value="discussing">Đang thảo luận</option><option value="solved">Đã giải đáp</option><option value="verified">Đã xác minh</option>
          </select></label>
        <label className="mt-2 block text-xs font-semibold">Thời gian đăng
          <select value={filters.days} onChange={(e) => set({ days: Number(e.target.value) })} className={select + " mt-1 font-normal"}>
            <option value={0}>Mọi thời gian</option><option value={1}>24 giờ qua</option><option value={7}>7 ngày qua</option><option value={30}>30 ngày qua</option>
          </select></label>
        {me.role === "admin" && <a href={"#" + paths.moderation} className="mt-2 flex min-h-11 items-center gap-2 text-sm font-bold text-indigo-brand hover:underline lg:min-h-8"><Icon n="flag" className="size-4" />Kiểm duyệt</a>}
      </Card>
      <Card className="p-4 text-sm">
        <h2 className="text-sm">Hướng dẫn cộng đồng</h2>
        <ul className="mt-2 list-disc space-y-1 pl-4 text-slate-500"><li>Ghi rõ đề bài và bạn đang vướng ở bước nào.</li><li>Trả lời có giải thích, không chỉ đưa đáp số.</li><li>Tôn trọng nhau; báo cáo nội dung vi phạm.</li><li>Chấp nhận câu trả lời đã giúp được bạn.</li></ul>
      </Card>
    </>
  );
  const right = (
    <>
      {!!overview?.top.length && (
        <Card className="p-4">
          <h2 className="text-sm">Top thành viên</h2>
          <ol className="mt-2 space-y-1">
            {overview.top.map(({ member, points }) => (
              <li key={member.id}><a href={"#" + paths.user(member.id)} className="flex min-h-11 items-center gap-2 text-sm hover:text-indigo-brand"><Avatar user={member} /><span className="min-w-0 flex-1 truncate font-semibold">{member.name}</span><span className="text-xs text-slate-500">{points} điểm</span></a></li>
            ))}
          </ol>
        </Card>
      )}
      {!!overview?.featured.length && (
        <Card className="p-4">
          <h2 className="text-sm">Bài viết nổi bật</h2>
          <ul className="mt-2 space-y-2">{overview.featured.map((q) => <li key={q.id}><a href={"#" + paths.question(q.id)} className="line-clamp-2 text-sm hover:text-indigo-brand">{q.title}</a></li>)}</ul>
        </Card>
      )}
    </>
  );
  return (
    <Page title="Cộng đồng">
      <Crumbs items={[["Trang chủ", "#/"], ["Cộng đồng"]]} />
      <h1 className="sr-only">Cộng đồng</h1>

      <div className="mt-3 grid grid-cols-1 items-start gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_17rem]">
        <aside className="hidden space-y-3 lg:block" aria-label="Bộ lọc">{left}</aside>
        <section className="min-w-0 space-y-3" aria-label="Danh sách bài viết">
          <Card className="flex items-center gap-2 p-3">
            <Avatar user={me} className="size-10 text-sm" />
            <button type="button" onClick={() => setWriting(true)} className="min-h-11 min-w-0 flex-1 truncate rounded-full bg-slate-100 px-4 text-left text-sm text-slate-500 hover:bg-slate-200">{calledName(me.name)} ơi, bạn đang nghĩ gì thế?</button>
            <button type="button" onClick={() => setWriting(true)} aria-label="Đăng ảnh" title="Đăng ảnh" className="grid size-11 shrink-0 place-items-center rounded-full text-emerald-600 hover:bg-slate-100"><Icon n="camera" /></button>
          </Card>
          <div className={"flex items-center justify-end gap-2 text-sm text-slate-500" + (filtered ? "" : " lg:hidden")}>
            {filtered && <button type="button" onClick={() => set(NO_FILTERS)} className="min-h-11 font-bold text-indigo-brand lg:min-h-8">Xóa bộ lọc</button>}
            <button type="button" onClick={() => setDrawer(true)} className={btnGhost + " !rounded-full !py-2 lg:hidden"}><Icon n="filter" className="size-4" />Lọc{count ? ` (${count})` : ""}</button>
          </div>
          <FeedList feed={feed} empty={
            <Card className="p-8 text-center text-sm">
              <p className="font-bold">{filtered ? "Không tìm thấy bài viết phù hợp" : "Chưa có bài viết nào"}</p>
              <p className="mt-1 text-slate-500">{filtered ? "Bỏ bớt bộ lọc hoặc đăng bài mới." : "Hãy là người đầu tiên đăng bài."}</p>
              {filtered && <button type="button" onClick={() => set(NO_FILTERS)} className={btnGhost + " mt-3 !py-2"}>Xóa bộ lọc</button>}
            </Card>
          }>
            {(post) => <QuestionCard key={post.id} post={post} onChange={(v) => feed.patch(post.id, v)} onRemoved={() => feed.remove(post.id)} />}
          </FeedList>
        </section>
        <aside className="hidden space-y-3 xl:block" aria-label="Thành viên và gợi ý">{right}</aside>
      </div>

      {writing && <PostDialog me={me} onClose={stopWriting} onDone={posted} />}
      <Toast toast={toast} />

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Bộ lọc" onKeyDown={(e) => e.key === "Escape" && setDrawer(false)}>
          <button type="button" aria-label="Đóng bộ lọc" onClick={() => setDrawer(false)} className="absolute inset-0 bg-black/40" />
          <div className="absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col bg-paper">
            <div className="flex-1 space-y-3 overflow-y-auto p-3">{left}{right}</div>
            <div className="border-t border-line bg-white p-3"><button type="button" autoFocus onClick={() => setDrawer(false)} className={btnPrimary + " w-full"}>Xem kết quả</button></div>
          </div>
        </div>
      )}
    </Page>
  );
}
