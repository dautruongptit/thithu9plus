import { Suspense, lazy, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Card, Icon } from "@/components/common";
import { SOCIAL } from "@/features/social/flag";
import { ago } from "@/lib/notifications";
import { community, retryImage } from "../api";
import { paths, useMe, useToast, type Run } from "../hooks";
import type { Post } from "../types";
import { isImage } from "./files";
import { Avatar } from "./MemberLine";
import Modal from "./Modal";
import MoreMenu, { menuItem } from "./MoreMenu";
import ReportDialog from "./ReportDialog";
import RichContent from "./RichContent";
import Thread from "./Thread";
import Toast from "./Toast";

// preview only; spelled out so a build without the flag emits no chunk for it
const SendQuestion = import.meta.env.DEV || import.meta.env.VITE_SOCIAL === "1" ? lazy(() => import("@/features/social/components/SendQuestion")) : null;

/** A button in the row under a post. */
export const postAction = "flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 lg:min-h-9";

/** Who posted and when. */
export function PostHeader({ post, children }: { post: Post; children?: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Avatar user={post.author} className="size-10 text-sm" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold leading-snug [overflow-wrap:anywhere]"><a href={"#" + paths.user(post.author.id)} className="hover:text-indigo-brand">{post.author.name}</a></p>
        <p className="mt-0.5 text-xs text-slate-500">{ago(post.createdAt)}{post.updatedAt !== post.createdAt ? " · đã sửa" : ""}</p>
      </div>
      {children}
    </div>
  );
}

/** The system share sheet where there is one, otherwise the link goes to the clipboard. */
export async function shareQuestion(post: Post, run: Run) {
  const url = location.href.split("#")[0] + "#" + paths.question(post.id);
  try {
    if (navigator.share) await navigator.share({ title: post.title, url });
    else { await navigator.clipboard.writeText(url); run(() => {}, "Đã sao chép liên kết."); }
  } catch (e) {
    if ((e as Error).name !== "AbortError") run(() => { throw new Error("Không sao chép được liên kết."); });
  }
}

type MenuProps = { post: Post; run: Run; quick?: boolean; onChange: (values: Partial<Post>) => void; onDeleted: () => void };

/** The "⋯" of a post. `quick` adds save where it is not already on the post. */
export function PostMenu({ post, run, quick = true, onChange, onDeleted }: MenuProps) {
  const me = useMe()!;
  const [reporting, setReporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sending, setSending] = useState(false);

  const save = () => void run(async () => onChange(await community.save(post.id, !post.saved)), post.saved ? "Đã bỏ lưu." : "Đã lưu bài viết.");

  return (
    <>
      <MoreMenu label="Tùy chọn bài viết">
        {quick && <button type="button" className={menuItem} onClick={save}><Icon n="bookmark" className="size-4" />{post.saved ? "Bỏ lưu" : "Lưu bài viết"}</button>}
        <button type="button" className={menuItem} onClick={() => void shareQuestion(post, run)}><Icon n="share" className="size-4" />Chia sẻ liên kết</button>
        {SOCIAL && <button type="button" className={menuItem} onClick={() => setSending(true)}><Icon n="mail" className="size-4" />Gửi qua tin nhắn</button>}
        {me.id === post.author.id ? (
          <>
            <a href={"#" + paths.edit(post.id)} className={menuItem}><Icon n="file" className="size-4" />Sửa bài</a>
            <button type="button" className={menuItem + " text-red-600"} onClick={() => setDeleting(true)}><Icon n="x" className="size-4" />Xóa bài</button>
          </>
        ) : <button type="button" className={menuItem} onClick={() => setReporting(true)}><Icon n="flag" className="size-4" />Báo cáo</button>}
      </MoreMenu>
      {SendQuestion && sending && <Suspense fallback={null}><SendQuestion post={post} run={run} onClose={() => setSending(false)} /></Suspense>}
      {reporting && <ReportDialog onClose={() => setReporting(false)} onSend={(reason, description) => { void run(() => community.report("post", post.id, reason, description), "Đã gửi báo cáo."); setReporting(false); }} />}
      {deleting && (
        <Modal title="Xóa bài viết?" confirm="Xóa" danger onClose={() => setDeleting(false)}
          onConfirm={() => { setDeleting(false); void run(async () => { await community.remove(post.id); onDeleted(); }); }}>
          <p>Bài viết và các câu trả lời sẽ không còn hiển thị.</p>
        </Modal>
      )}
    </>
  );
}

// posts closed with ×, until the page is reloaded
const hidden = new Set<number>();

/** One post in a list. Pressing anywhere that is not a control opens it. */
export default function QuestionCard({ post, onChange, onRemoved }: { post: Post; onChange: (values: Partial<Post>) => void; onRemoved: () => void }) {
  const me = useMe()!;
  const { toast, run } = useToast();
  const [gone, setGone] = useState(() => hidden.has(post.id));
  const [open, setOpen] = useState(false);
  const [talk, setTalk] = useState(false);
  const [long, setLong] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const measure = () => { const el = box.current; if (el && !open) setLong(el.scrollHeight > el.clientHeight + 4); };
  useLayoutEffect(measure, [post.content, gone]);

  if (gone) {
    return (
      <Card className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
        <span>Đã ẩn bài viết này cho đến khi bạn tải lại trang.</span>
        <button type="button" onClick={() => { hidden.delete(post.id); setGone(false); }} className="min-h-11 shrink-0 font-bold text-indigo-brand">Hoàn tác</button>
      </Card>
    );
  }

  const own = me.id === post.author.id;
  const text = post.content.replace(/!\[[^\]]*\]\([^)]*\)/g, "").trim();
  const pictures = post.files.filter(isImage);
  const documents = post.files.filter((a) => !isImage(a));
  const openPost = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("a,button,input,label,dialog") || window.getSelection()?.toString()) return;
    location.hash = paths.question(post.id);
  };

  return (
    <Card as="article" className="transition hover:!border-indigo-200">
      <div onClick={openPost} className="cursor-pointer px-4 pb-1 pt-4">
        <PostHeader post={post}>
          <span onClick={(e) => e.stopPropagation()} className="flex shrink-0 items-center gap-1">
            <PostMenu post={post} run={run} onChange={onChange} onDeleted={onRemoved} />
            {!own && (
              <button type="button" aria-label="Ẩn bài viết" title="Ẩn bài viết" onClick={() => { hidden.add(post.id); setGone(true); }} className="grid min-h-11 min-w-11 place-items-center rounded-full hover:bg-slate-100 lg:min-h-8 lg:min-w-8">
                <Icon n="x" className="size-4" />
              </button>
            )}
          </span>
        </PostHeader>

        <h2 className="sr-only focus-within:not-sr-only"><a href={"#" + paths.question(post.id)} className="hover:text-indigo-brand">{post.title}</a></h2>
        <div ref={box} onLoadCapture={measure} className={"mt-3 " + (open ? "" : "max-h-24 overflow-hidden")}><RichContent text={text} /></div>
        {(long || open) && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-11 text-sm font-bold text-slate-600 hover:underline lg:min-h-7">{open ? "Thu gọn" : "Xem thêm"}</button>}
        {pictures.length > 0 && (
          <div className="relative mt-2">
            <img src={pictures[0].url} alt={pictures[0].name} loading="lazy" onError={retryImage} className="max-h-80 w-full rounded-lg border border-line object-cover" />
            {pictures.length > 1 && <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-2 py-1 text-xs font-bold text-white">+{pictures.length - 1} ảnh</span>}
          </div>
        )}
        {documents.length > 0 && <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><Icon n="file" className="size-3.5" />{documents.length} tệp đính kèm</p>}

        <div className="mt-2 flex items-center gap-1 border-t border-line pt-1">
          <button type="button" aria-pressed={post.liked} aria-label={`Thích · ${post.likeCount}`} title={own ? "Không thể tự thích" : "Thích"} disabled={own}
            onClick={() => void run(async () => onChange(await community.like(post.id, !post.liked)))} className={postAction + " disabled:opacity-50" + (post.liked ? " !text-indigo-brand" : "")}>
            <Icon n="like" className="size-4" fill={post.liked} />{post.likeCount}
          </button>
          <button type="button" aria-expanded={talk} aria-label={`${post.answerCount} câu trả lời`} title="Bình luận" onClick={() => setTalk(!talk)} className={postAction + (talk ? " !text-indigo-brand" : "")}><Icon n="chat" className="size-4" />{post.answerCount}</button>
          <button type="button" onClick={() => void shareQuestion(post, run)} className={postAction}><Icon n="share" className="size-4" /><span className="max-sm:sr-only">Chia sẻ</span></button>
        </div>
      </div>
      {/* outside the pressable part, so nothing in the discussion opens the post */}
      {talk && <div className="px-4 pb-4"><Thread post={post} run={run} inline onChange={onChange} onShare={() => void shareQuestion(post, run)} /></div>}
      {toast && <Toast toast={toast} />}
    </Card>
  );
}
