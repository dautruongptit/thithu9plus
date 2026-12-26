import { useEffect, useState } from "react";
import { Card, Crumbs, Icon, Page, btnGhost } from "@/components/common";
import { community, messageOf } from "../api";
import Attachments from "../components/Attachments";
import PostDialog from "../components/PostDialog";
import { PostHeader, PostMenu, postAction, shareQuestion } from "../components/QuestionCard";
import RichContent from "../components/RichContent";
import Thread from "../components/Thread";
import Toast from "../components/Toast";
import { paths, useMe, useToast } from "../hooks";
import type { Post } from "../types";

export default function QuestionPage({ id, editing = false }: { id: string; editing?: boolean }) {
  const me = useMe()!;
  const { toast, run } = useToast();
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    if (!/^\d+$/.test(id)) { setError("Bài viết không tồn tại hoặc đã bị gỡ"); return; }
    community.post(Number(id)).then(setPost).catch((e) => setError(messageOf(e)));
  };
  useEffect(load, [id]);
  const change = (values: Partial<Post>) => setPost((p) => p && { ...p, ...values });

  const crumbs = <Crumbs items={[["Trang chủ", "#/"], ["Cộng đồng", "#" + paths.home], ["Bài viết"]]} />;
  if (!post) {
    return (
      <Page title="Bài viết">
        <div className="mx-auto max-w-3xl">
          {crumbs}
          <Card className="p-8 text-center text-sm">
            {!error ? <p role="status">Đang tải…</p> : (
              <>
                <p role="alert">{error}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={load} className={btnGhost + " !py-2"}>Thử lại</button>
                  <a href={"#" + paths.home} className={btnGhost + " !py-2"}>Về cộng đồng</a>
                </div>
              </>
            )}
          </Card>
        </div>
      </Page>
    );
  }

  const own = me.id === post.author.id;

  return (
    <Page title={post.title}>
      <div className="mx-auto max-w-3xl">
        {crumbs}
        <Card as="article" className="p-4 md:px-6 md:py-5">
          <PostHeader post={post}>
            <PostMenu post={post} run={run} quick={false} onChange={change} onDeleted={() => { location.hash = paths.home; }} />
          </PostHeader>
          <h1 className="sr-only">{post.title}</h1>
          <div className="mt-3"><RichContent text={post.content} files={post.files} /><Attachments files={post.files} content={post.content} /></div>
          <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-line pt-1">
            <button type="button" aria-pressed={post.liked} aria-label={`Thích · ${post.likeCount}`} disabled={own} title={own ? "Không thể tự thích" : "Thích"} onClick={() => void run(async () => change(await community.like(post.id, !post.liked)))} className={postAction + " disabled:opacity-50" + (post.liked ? " !text-indigo-brand" : "")}><Icon n="like" className="size-4" fill={post.liked} />{post.likeCount}</button>
            <button type="button" aria-label={`${post.answerCount} câu trả lời`} title="Viết câu trả lời" onClick={() => document.getElementById("traloi")?.focus()} className={postAction}><Icon n="chat" className="size-4" />{post.answerCount}</button>
            <button type="button" onClick={() => void shareQuestion(post, run)} className={postAction}><Icon n="share" className="size-4" />Chia sẻ</button>
            <span className="ml-auto flex flex-wrap gap-1">
              <button type="button" aria-pressed={post.saved} onClick={() => void run(async () => change(await community.save(post.id, !post.saved)), post.saved ? "Đã bỏ lưu." : "Đã lưu bài viết.")} className={postAction + (post.saved ? " !text-indigo-brand" : "")}><Icon n="bookmark" className="size-4" fill={post.saved} />{post.saved ? "Đã lưu" : "Lưu"}</button>
            </span>
          </div>
          <Thread post={post} run={run} onChange={change} onShare={() => void shareQuestion(post, run)} />
        </Card>
      </div>
      {editing && own && <PostDialog me={me} post={post} onClose={() => { location.hash = paths.question(post.id); }} onDone={(saved) => { setPost(saved); location.hash = paths.question(post.id); void run(() => Promise.resolve(), "Đã cập nhật bài viết."); }} />}
      <Toast toast={toast} />
    </Page>
  );
}
