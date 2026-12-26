import { Suspense, lazy, useEffect, useState } from "react";
import { Card, Chip, Icon } from "@/components/common";
import { SOCIAL } from "@/features/social/flag";
import { socialPaths } from "@/features/social/paths";
import { ROUTES } from "@/routes/routeConfig";
import { community, messageOf } from "../api";
import { BADGES } from "../badges";
import { Avatar } from "../components/MemberLine";
import QuestionCard from "../components/QuestionCard";
import ReportDialog from "../components/ReportDialog";
import Toast from "../components/Toast";
import Shell, { Empty, Failed, FeedList, Loading, action } from "../components/ui";
import { ROLE_NAME } from "../config";
import { useFeed, useMe, useToast } from "../hooks";
import type { Post, Profile } from "../types";

// friends and messages preview; spelled out so a build without the flag emits no chunk for it
const Friendship = import.meta.env.DEV || import.meta.env.VITE_SOCIAL === "1" ? lazy(() => import("@/features/social/components/ProfileSection")) : null;

/** Each account: the field, its name and the address it opens. */
const SOCIALS = [["facebook", "Facebook", "facebook.com/"], ["instagram", "Instagram", "instagram.com/"], ["tiktok", "TikTok", "tiktok.com/@"], ["threads", "Threads", "threads.net/@"]] as const;

/** What the member wrote on their account page; the server leaves it out unless they show it to everyone. */
function About({ about }: { about: Profile["about"] }) {
  const links = SOCIALS.filter(([key]) => about[key]);
  return (
    <div className="mt-3 space-y-2 text-sm text-slate-600">
      {about.bio ? <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{about.bio}</p> : !links.length && <p>Chưa có giới thiệu.</p>}
      {links.length > 0 && (
        <ul>
          {links.map(([key, name, prefix]) => (
            <li key={key}>
              <a href={"https://" + prefix + encodeURIComponent(about[key]!)} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-11 items-center gap-2 text-indigo-brand hover:underline lg:min-h-8">
                <Icon n="globe" className="size-4" /><span className="sr-only">{name}: </span><span className="[overflow-wrap:anywhere]">{prefix}{about[key]}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function UserProfilePage({ userId }: { userId: number }) {
  const me = useMe()!;
  const { toast, run } = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const feed = useFeed<Post>(`member:${me.id}:${userId}`, (page, size) => community.posts({ author: userId, page, size }));
  const load = () => { setError(null); community.member(userId).then(setProfile).catch((e) => setError(messageOf(e))); };
  useEffect(load, [userId]);

  if (!profile) return <Shell title="Trang thành viên">{error ? <Failed message={error} retry={load} /> : <Loading />}</Shell>;

  const user = profile.member;
  const own = me.id === user.id;

  return (
    <Shell title="Trang thành viên">
      <Card as="section" className="p-4">
        <div className="flex gap-3">
          <Avatar user={user} className="size-14 text-lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-lg [overflow-wrap:anywhere]">{user.name}</h1>
            <p className="text-xs text-slate-500">{ROLE_NAME[user.role]}{profile.joinedAt ? ` · Tham gia ${new Date(profile.joinedAt).toLocaleDateString("vi-VN")}` : ""}</p>
            <p className="mt-1 text-sm font-bold text-indigo-brand">{profile.points} điểm uy tín</p>
          </div>
        </div>
        <About about={profile.about} />
        {profile.badges.length > 0 && <p className="mt-2 flex flex-wrap gap-1.5">{profile.badges.map((b) => <Chip key={b} tone="indigo"><Icon n="star" className="size-3" />{BADGES[b]?.name ?? b}</Chip>)}</p>}
        {own ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={"#" + ROUTES.profile} className={action}><Icon n="user" className="size-3.5" />Sửa thông tin cá nhân</a>
            {SOCIAL && <a href={"#" + socialPaths.privacy} className={action}><Icon n="settings" className="size-3.5" />Quyền riêng tư</a>}
          </div>
        ) : Friendship ? <Suspense fallback={null}><Friendship member={user} /></Suspense>
          : <button type="button" onClick={() => setReporting(true)} className={action + " mt-3"}><Icon n="flag" className="size-3.5" />Báo cáo tài khoản</button>}
      </Card>

      <h2 className="mb-2 mt-4 text-base">Bài viết</h2>
      <FeedList feed={feed} empty={<Empty>Chưa có bài viết nào.</Empty>}>
        {(post) => <QuestionCard key={post.id} post={post} onChange={(v) => feed.patch(post.id, v)} onRemoved={() => feed.remove(post.id)} />}
      </FeedList>

      {reporting && (
        <ReportDialog onClose={() => setReporting(false)}
          onSend={(reason, description) => { setReporting(false); void run(() => community.report("user", user.id, reason, description), "Đã gửi báo cáo."); }} />
      )}
      <Toast toast={toast} />
    </Shell>
  );
}
