import { useState } from "react";
import { Icon, btnPrimary } from "@/components/common";
import { community } from "../api";
import Modal from "../components/Modal";
import QuestionCard from "../components/QuestionCard";
import Toast from "../components/Toast";
import Shell, { Empty, FeedList, action } from "../components/ui";
import { paths, useFeed, useMe, useToast } from "../hooks";
import type { Post } from "../types";

export default function MyQuestionsPage() {
  const me = useMe()!;
  const { toast, run } = useToast();
  const [doomed, setDoomed] = useState<number | null>(null);
  const feed = useFeed<Post>(`mine:${me.id}`, (page, size) => community.posts({ author: me.id, page, size }));
  return (
    <Shell title="Bài viết của tôi">
      <div className="mb-3 flex justify-end"><a href={"#" + paths.ask} className={btnPrimary + " !py-2"}><Icon n="plus" className="size-4" />Đăng bài</a></div>
      <FeedList feed={feed} empty={<Empty ask>Bạn chưa đăng bài nào.</Empty>}>
        {(post) => (
          <div key={post.id}>
            <QuestionCard post={post} onChange={(v) => feed.patch(post.id, v)} onRemoved={() => feed.remove(post.id)} />
            <div className="mt-1 flex justify-end gap-2">
              <a href={"#" + paths.edit(post.id)} className={action}>Sửa</a>
              <button type="button" onClick={() => setDoomed(post.id)} className={action + " text-red-600"}>Xóa</button>
            </div>
          </div>
        )}
      </FeedList>
      {doomed !== null && (
        <Modal title="Xóa bài viết?" confirm="Xóa" danger onClose={() => setDoomed(null)}
          onConfirm={() => { const id = doomed; setDoomed(null); void run(async () => { await community.remove(id); feed.remove(id); }, "Đã xóa bài viết."); }}>
          Bài viết cùng các câu trả lời sẽ không còn hiển thị.
        </Modal>
      )}
      <Toast toast={toast} />
    </Shell>
  );
}
