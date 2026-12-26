import { useState } from "react";
import { Card } from "@/components/common";
import { profileApi } from "@/features/account/api";
import Toast from "@/features/community/components/Toast";
import Shell, { Failed, Loading } from "@/features/community/components/ui";
import { useToast } from "@/features/community/hooks";
import { ROUTES } from "@/routes/routeConfig";
import { social } from "../api";
import { useData } from "../hooks";
import { socialPaths } from "../paths";
import type { Audience, RequestFrom, Settings } from "../types";

const AUDIENCE: [Audience, string][] = [["everyone", "Công khai"], ["friends", "Bạn bè"], ["me", "Chỉ mình tôi"]];
const REQUESTS: [RequestFrom, string][] = [["everyone", "Mọi người"], ["friends-of-friends", "Bạn của bạn bè"], ["nobody", "Không ai"]];
const YES_NO: [boolean, string][] = [[true, "Cho phép"], [false, "Không"]];
/** The account server's words for the three audiences. */
const VISIBILITY: Record<Audience, string> = { everyone: "PUBLIC", friends: "FRIENDS", me: "PRIVATE" };
const audienceOf = (v: string | null | undefined): Audience => (v === "PUBLIC" ? "everyone" : v === "FRIENDS" ? "friends" : "me");

const radio = (on: boolean) => `flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-300 lg:min-h-9 ${on ? "border-indigo-brand bg-indigo-50 font-bold text-indigo-brand" : "border-line bg-white"}`;

function Choice<V extends string | boolean>({ name, title, hint, value, options, disabled, onPick }:
  { name: string; title: string; hint: string; value: V; options: [V, string][]; disabled: boolean; onPick: (v: V) => void }) {
  return (
    <fieldset className="py-4" disabled={disabled}>
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="text-sm font-bold">{title}</p>
      <p className="text-xs text-slate-500">{hint}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <label key={label} className={radio(value === v)}>
            <input type="radio" name={name} checked={value === v} onChange={() => onPick(v)} className="sr-only" />{label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function PrivacyPage() {
  const { toast, run } = useToast();
  const [busy, setBusy] = useState(false);
  const profile = useData("privacy:profile", () => profileApi.get());
  const settings = useData<Settings>("privacy:social", () => social.settings());

  const save = async (change: () => Promise<unknown>) => {
    setBusy(true);
    await run(change, "Đã lưu.");
    setBusy(false);
  };
  const who = (patch: Partial<Settings>) => void save(async () => { await social.saveSettings({ ...settings.data!, ...patch }); await settings.reload(); });
  const see = (audience: Audience) => void save(async () => {
    await profileApi.save({ ...(await profileApi.get()), visibility: VISIBILITY[audience] });
    await profile.reload();
  });
  const failed = profile.error ?? settings.error;

  return (
    <Shell title="Quyền riêng tư" trail={[["Cài đặt chung", "#" + ROUTES.settings]]}>
      <p className="mb-3 text-xs text-slate-500">Ai cũng nhắn tin được cho bạn; không muốn nhận của ai thì chặn người đó. Số điện thoại, email và ngày sinh không bao giờ hiện cho người khác.</p>
      {!profile.data || !settings.data ? (failed ? <Failed message={failed} retry={() => { void profile.reload(); void settings.reload(); }} /> : <Loading />) : (
        <Card className="divide-y divide-line px-4">
          <Choice name="profile" title="Ai xem hồ sơ" hint='Tiểu sử và đường liên kết trên trang thành viên. Cũng là mục "Ai xem được thông tin này" ở Hồ sơ cá nhân.'
            value={audienceOf(profile.data.visibility)} options={AUDIENCE} disabled={busy} onPick={see} />
          <Choice name="friendList" title="Ai xem danh sách bạn bè" hint="Bạn chung vẫn hiện cho từng người bạn."
            value={settings.data.friendList} options={AUDIENCE} disabled={busy} onPick={(friendList) => who({ friendList })} />
          <Choice name="friendRequests" title="Ai được gửi lời mời kết bạn" hint="Lời mời đang chờ vẫn được giữ."
            value={settings.data.friendRequests} options={REQUESTS} disabled={busy} onPick={(friendRequests) => who({ friendRequests })} />
          <Choice name="suggest" title="Gợi ý tôi cho người khác" hint="Trong mục Gợi ý của trang Bạn bè. Người khác vẫn tìm được bạn theo tên."
            value={settings.data.suggest} options={YES_NO} disabled={busy} onPick={(suggest) => who({ suggest })} />
        </Card>
      )}
      <a href={"#" + socialPaths.blocked} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-indigo-brand hover:underline">Danh sách đã chặn</a>
      <Toast toast={toast} />
    </Shell>
  );
}
