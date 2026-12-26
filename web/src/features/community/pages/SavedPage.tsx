import { Icon } from "@/components/common";
import { community } from "../api";
import QuestionCard from "../components/QuestionCard";
import Toast from "../components/Toast";
import Shell, { Empty, FeedList, action } from "../components/ui";
import { useFeed, useMe, useToast } from "../hooks";
import type { Post } from "../types";

export default function SavedPage() {
  const me = useMe()!;
  const { toast, run } = useToast();
  const feed = useFeed<Post>(`saved:${me.id}`, (page, size) => community.posts({ saved: true, page, size }));
  return (
    <Shell title="Bài viết đã lưu">
      <FeedList feed={feed} empty={<Empty ask>Bạn chưa lưu bài viết nào.</Empty>}>
        {(post) => (
          <div key={post.id}>
            <QuestionCard post={post} onChange={(v) => feed.patch(post.id, v)} onRemoved={() => feed.remove(post.id)} />
            <div className="mt-1 flex justify-end">
              <button type="button" onClick={() => void run(async () => { await community.save(post.id, false); feed.remove(post.id); }, "Đã bỏ lưu.")} className={action}><Icon n="bookmark" className="size-3.5" fill />Bỏ lưu</button>
            </div>
          </div>
        )}
      </FeedList>
      <Toast toast={toast} />
    </Shell>
  );
}
