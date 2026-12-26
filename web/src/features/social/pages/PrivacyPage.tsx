import { useEffect, useState } from "react";
import { Card } from "@/components/common";
import { profileApi } from "@/features/account/api";
import Toast from "@/features/community/components/Toast";
import { useToast } from "@/features/community/hooks";
import { ROUTES } from "@/routes/routeConfig";
import Gate from "../components/Gate";
import { socialPaths } from "../paths";
import { VISIBILITY, fromVisibility, privacyOf, updatePrivacy } from "../services/privacyService";
import type { Audience, CommunityUser, Db, Privacy } from "../types";

type Choice = { key: keyof Privacy; title: string; hint: string; options: [Privacy[keyof Privacy], string][] };

const AUDIENCE: [Audience, string][] = [["everyone", "Công khai"], ["friends", "Bạn bè"], ["me", "Chỉ mình tôi"]];
const YES_NO: [boolean, string][] = [[true, "Cho phép"], [false, "Không"]];

const CHOICES: Choice[] = [
  { key: "profile", title: "Ai xem hồ sơ", hint: "Cũng là mục \"Ai xem được thông tin này\" ở Hồ sơ cá nhân. Bài viết trong Cộng đồng vẫn hiện với mọi thành viên.", options: AUDIENCE },
  { key: "friendList", title: "Ai xem danh sách bạn bè", hint: "Bạn chung vẫn hiện cho từng người bạn.", options: AUDIENCE },
  { key: "friendRequests", title: "Ai được gửi lời mời kết bạn", hint: "Lời mời đang chờ vẫn được giữ.", options: [["everyone", "Mọi người"], ["friends-of-friends", "Bạn của bạn bè"], ["nobody", "Không ai"]] },
  { key: "suggest", title: "Gợi ý tôi cho người khác", hint: "Hồ sơ \"Chỉ mình tôi\" thì không được gợi ý.", options: YES_NO },
];

const radio = (on: boolean) => `flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-300 lg:min-h-9 ${on ? "border-indigo-brand bg-indigo-50 font-bold text-indigo-brand" : "border-line bg-white"}`;

function Form({ db, me }: { db: Db; me: CommunityUser }) {
  const { toast, run } = useToast();
  const [busy, setBusy] = useState(false);
  const mine = privacyOf(db, me.id);

  // the account server's choice wins: it may have been changed on another device
  useEffect(() => {
    profileApi.get().then((p) => { if (p.visibility) updatePrivacy(me, { profile: fromVisibility(p.visibility) }); }).catch(() => {});
  }, [me.id]);

  const set = async (key: keyof Privacy, value: Privacy[keyof Privacy]) => {
    if (!run(() => updatePrivacy(me, { [key]: value }), "Đã lưu.") || key !== "profile") return;
    setBusy(true);
    try {
      await profileApi.save({ ...(await profileApi.get()), visibility: VISIBILITY[value as Audience] });
    } catch {
      run(() => { throw new Error("Đã lưu trên trình duyệt này, nhưng chưa lưu được vào tài khoản."); });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <p className="mb-3 text-xs text-slate-500">Bản xem thử: bạn bè, tin nhắn và các lựa chọn này chỉ nằm trong trình duyệt này. Ai cũng nhắn tin được cho bạn; không muốn nhận của ai thì chặn người đó.</p>
      <Card className="divide-y divide-line px-4">
        {CHOICES.map((c) => (
          <fieldset key={c.key} className="py-4" disabled={busy && c.key === "profile"}>
            <legend className="sr-only">{c.title}</legend>
            <p aria-hidden="true" className="text-sm font-bold">{c.title}</p>
            <p className="text-xs text-slate-500">{c.hint}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {c.options.map(([value, label]) => (
                <label key={label} className={radio(mine[c.key] === value)}>
                  <input type="radio" name={c.key} checked={mine[c.key] === value} onChange={() => void set(c.key, value)} className="sr-only" />{label}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </Card>
      <a href={"#" + socialPaths.blocked} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-indigo-brand hover:underline">Danh sách đã chặn</a>
      <Toast toast={toast} />
    </>
  );
}

export default function PrivacyPage() {
  return <Gate title="Quyền riêng tư" trail={[["Cài đặt chung", "#" + ROUTES.settings]]}>{(db, me) => <Form db={db} me={me!} />}</Gate>;
}
