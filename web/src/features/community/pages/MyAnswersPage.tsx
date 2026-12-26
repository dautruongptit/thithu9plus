import { Card, Chip, Icon } from "@/components/common";
import { ago } from "@/lib/notifications";
import { community } from "../api";
import RichContent from "../components/RichContent";
import Shell, { Empty, FeedList, action } from "../components/ui";
import { paths, useFeed, useMe } from "../hooks";
import type { OwnAnswer } from "../types";

function AnswerSummary({ a }: { a: OwnAnswer }) {
  return (
    <Card as="article" className="p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {a.accepted && <Chip tone="mint"><Icon n="check" className="size-3" />Được chấp nhận</Chip>}
        {a.verified && <Chip tone="indigo"><Icon n="check" className="size-3" />Đã xác minh</Chip>}
        <span className="text-xs text-slate-500">{ago(a.createdAt)} · {a.likeCount} lượt thích</span>
      </div>
      <h2 className="mt-2 text-base leading-snug [overflow-wrap:anywhere]"><a href={"#" + paths.question(a.postId)} className="hover:text-indigo-brand">{a.postTitle}</a></h2>
      <div className="mt-2 max-h-32 overflow-hidden"><RichContent text={a.content} files={a.files} /></div>
      <a href={"#" + paths.question(a.postId)} className={action + " mt-2"}>Xem trong bài viết</a>
    </Card>
  );
}

export default function MyAnswersPage() {
  const me = useMe()!;
  const feed = useFeed<OwnAnswer>(`answers:${me.id}`, community.myAnswers);
  return (
    <Shell title="Câu trả lời của tôi">
      <FeedList feed={feed} empty={<Empty ask>Bạn chưa trả lời bài viết nào.</Empty>}>{(a) => <AnswerSummary key={a.id} a={a} />}</FeedList>
    </Shell>
  );
}
