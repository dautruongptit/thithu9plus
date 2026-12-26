import { useEffect, useState, type FormEvent } from "react";
import { Card, Crumbs, Icon, Page } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { useAuth } from "@/lib/auth";
import { ApiError, api } from "@/lib/api";
import { profileApi } from "../api";
import ProgressOverview from "../components/ProgressOverview";
import SignInFirst from "../components/SignInFirst";
import AccountSidebar from "../components/AccountSidebar";
import { SOCIAL } from "@/features/social/flag";

type Form = { name: string; phone: string; birthDay: string; birthYear: string; language: string; bio: string; visibility: string } & Record<Social, string>;
type Social = "facebook" | "instagram" | "tiktok" | "threads";

/** Each account: the field, its name and the address the site writes in front. */
const SOCIALS: [Social, string, string][] = [
  ["facebook", "Facebook", "facebook.com/"], ["instagram", "Instagram", "instagram.com/"],
  ["tiktok", "TikTok", "tiktok.com/@"], ["threads", "Threads", "threads.net/@"],
];

/** A pasted address becomes just the account name. */
const handle = (v: string) => v.trim().replace(/^(https?:\/\/)?(www\.|m\.)?(facebook|instagram|tiktok|threads)\.(com|net)\//i, "").replace(/^@/, "").replace(/[/?].*$/, "");

const field = "mt-1 min-h-11 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-indigo-brand read-only:bg-slate-50 read-only:text-slate-500";

const VISIBILITY: [string, string, string][] = [["PRIVATE", "Chỉ mình tôi", "user"], ["FRIENDS", "Bạn bè", "users"], ["PUBLIC", "Công khai", "globe"]];

export default function ProfilePage({ tab = null }: { tab?: string | null }) {
  const study = tab === "hoc-tap";
  const { user, loading, refresh } = useAuth();
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const fill = (p: Partial<Form>) => {
      if (!active) return;
      const f = { name: user.name, phone: "", birthDay: "", birthYear: "", language: "vi", bio: "", facebook: "", instagram: "", tiktok: "", threads: "", visibility: "PRIVATE", ...p };
      setForm(f);
    };
    profileApi.get()
      .then(async (p) => {
        // a server from before these fields: show what the community preview kept in this browser
        const kept = (import.meta.env.DEV || import.meta.env.VITE_SOCIAL === "1") && p.bio === undefined
          ? await import("@/features/social/services/accountSync").then((m) => m.keptProfile(user.id)).catch(() => ({})) : {};
        fill({ phone: p.phone ?? "", birthDay: p.birthDay ?? "", birthYear: p.birthYear ? String(p.birthYear) : "", language: p.language ?? "vi",
          bio: p.bio ?? "", visibility: p.visibility ?? "PRIVATE", facebook: p.facebook ?? "", instagram: p.instagram ?? "", tiktok: p.tiktok ?? "", threads: p.threads ?? "", ...kept });
      })
      .catch(() => { fill({}); if (active) setMessage({ ok: false, text: "Chưa tải được thông tin bổ sung." }); });
    return () => { active = false; };
  }, [user?.id]);

  if (!user) return <SignInFirst title="Hồ sơ cá nhân" loading={loading} />;
  const set = (k: keyof Form) => (e: { target: { value: string } }) => { setMessage(null); setForm((f) => f && { ...f, [k]: e.target.value }); };

  // one date on screen; the server keeps "dd/MM" and the year apart
  const birthDate = form?.birthDay && form.birthYear ? `${form.birthYear.padStart(4, "0")}-${form.birthDay.slice(3)}-${form.birthDay.slice(0, 2)}` : "";
  const setBirthDate = (e: { target: { value: string } }) => {
    const [year, month, day] = e.target.value.split("-");
    setMessage(null);
    setForm((f) => f && { ...f, birthDay: day ? `${day}/${month}` : "", birthYear: day ? String(Number(year)) : "" });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setMessage(null);
    try {
      const stored = await profileApi.save({
        phone: form.phone, birthDay: form.birthDay, birthYear: form.birthYear ? Number(form.birthYear) : null, language: form.language,
        visibility: form.visibility, bio: form.bio, facebook: form.facebook, instagram: form.instagram, tiktok: form.tiktok, threads: form.threads,
      });
      if (form.name.trim() !== user.name) {
        await api.auth.rename({ name: form.name.trim() });
        await refresh();
      }
      // the community profile shows these to whoever the choice above allows
      if (import.meta.env.DEV || import.meta.env.VITE_SOCIAL === "1") {
        const { visibility, bio, birthDay, facebook, instagram, tiktok, threads } = form;
        void import("@/features/social/services/accountSync").then((m) => m.mirrorProfile({ ...user, name: form.name.trim() }, { visibility, bio: bio.trim(), birthDay, facebook, instagram, tiktok, threads })).catch(() => {});
      }
      // a server from before these fields answers without them: say so instead of claiming they were kept
      const lost = stored.bio === undefined && !!(form.bio || SOCIALS.some(([k]) => form[k]));
      setMessage(lost ? { ok: false, text: SOCIAL ? "Máy chủ chưa hỗ trợ tiểu sử và đường liên kết: phần này mới chỉ lưu trên trình duyệt này." : "Máy chủ chưa hỗ trợ tiểu sử và đường liên kết nên phần này chưa được lưu." } : { ok: true, text: "Đã lưu thông tin." });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof ApiError ? err.message : "Chưa lưu được. Kiểm tra mạng rồi thử lại." });
    } finally {
      setBusy(false);
    }
  };

  const input = (label: string, k: keyof Form, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-xs font-semibold text-slate-600">{label}
      <input value={form?.[k] ?? ""} onChange={set(k)} disabled={!form} className={field} {...props} />
    </label>
  );

  return (
    <Page title={study ? "Học tập" : "Hồ sơ cá nhân"}>
      <Crumbs items={[["Trang chủ", "#/"], [study ? "Học tập" : "Hồ sơ cá nhân"]]} />
      <h1 className="text-2xl">{study ? "Học tập" : "Hồ sơ cá nhân"}</h1>
      <p className="mt-1 hidden text-sm text-slate-500 md:block">{study ? "Tiến độ ôn thi của bạn theo từng môn." : "Quản lý thông tin tài khoản, bảo mật và lộ trình ôn thi THPT Quốc gia của bạn."}</p>
      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-[18rem_1fr]">
        <AccountSidebar user={user} current={study ? `${ROUTES.profile}?tab=hoc-tap` : ROUTES.profile} />

        <div className="min-w-0 space-y-4">
          {study ? <ProgressOverview /> : (
          <Card as="section" className="!rounded-2xl p-5 md:px-12 md:py-7">
            <h2 className="text-lg">Thông tin cơ bản</h2>
            <p className="mt-1 text-sm text-slate-500">Cập nhật thông tin cá nhân để đồng bộ dữ liệu thi thử và gợi ý tuyển sinh.</p>
            <form onSubmit={submit} className="mt-4 border-t border-line pt-4">
              <fieldset className="mb-7">
                <legend className="text-xs font-semibold text-slate-600">Ai xem được thông tin này</legend>
                <div className="mt-1 flex flex-wrap gap-2">
                  {VISIBILITY.map(([value, label, icon]) => (
                    <label key={value} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-300 lg:min-h-9 ${form?.visibility === value ? "border-indigo-brand bg-indigo-50 font-bold text-indigo-brand" : "border-line bg-white"}`}>
                      <input type="radio" name="visibility" value={value} checked={form?.visibility === value} onChange={set("visibility")} disabled={!form} className="sr-only" />
                      <Icon n={icon} className="size-4" />{label}
                    </label>
                  ))}
                </div>
                <p className="mt-1 text-xs text-slate-500">{SOCIAL ? "Người được xem sẽ thấy tiểu sử, đường liên kết và ngày/tháng sinh trên trang thành viên. Số điện thoại, email và năm sinh không bao giờ hiện." : "Hiện chưa có trang hồ sơ công khai hay danh sách bạn bè nên chưa ai khác xem được. Lựa chọn của bạn được lưu để áp dụng sau."}</p>
              </fieldset>
              <div className="grid gap-x-3 gap-y-5 sm:grid-cols-2">
                <div className="sm:col-span-2">{input("Họ và tên", "name", { required: true, maxLength: 255, autoComplete: "name" })}</div>
                {user.username && (
                  <label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Tên đăng nhập<input value={user.username} readOnly className={field} />
                    <span className="mt-1 block font-normal text-slate-500">Hệ thống tạo sẵn khi đăng ký. <a href={"#" + ROUTES.settings} className="font-bold text-indigo-brand hover:underline">Đổi ở mục Cài đặt</a></span></label>
                )}
                <label className="block text-xs font-semibold text-slate-600">Email<input value={user.email} readOnly className={field} />
                  <a href={"#" + ROUTES.settings} className="mt-1 inline-block font-bold text-indigo-brand hover:underline">Đổi email ở mục Bảo mật</a></label>
                {input("Số điện thoại", "phone", { type: "tel", maxLength: 20, pattern: "[0-9 +]*", autoComplete: "tel" })}
                <label className="block text-xs font-semibold text-slate-600">Ngày sinh
                  <input type="date" value={birthDate} onChange={setBirthDate} disabled={!form} min="1950-01-01" max={new Date().toLocaleDateString("sv-SE")} autoComplete="bday" className={field} />
                  {/* an older profile may hold only the day or only the year: show it until a whole date is chosen */}
                  {!birthDate && (form?.birthDay || form?.birthYear) && <span className="mt-1 block font-normal text-slate-500">Đang lưu: {form.birthDay ? `ngày ${form.birthDay}` : `năm ${form.birthYear}`}. Chọn đủ ngày để cập nhật.</span>}
                </label>
                <label className="block text-xs font-semibold text-slate-600">Ngôn ngữ mặc định
                  <select value={form?.language ?? "vi"} onChange={set("language")} disabled={!form} className={field}>
                    <option value="vi">Tiếng Việt</option>
                    <option value="en">English (giao diện sắp có)</option>
                  </select>
                </label>
              </div>

              <label className="mt-5 block text-xs font-semibold text-slate-600">Tiểu sử
                <textarea value={form?.bio ?? ""} onChange={set("bio")} disabled={!form} maxLength={300} rows={3} placeholder="Giới thiệu ngắn về bạn, mục tiêu ôn thi…" className={field + " py-2"} />
                <span className="mt-1 block text-right font-normal text-slate-500">{form?.bio.length ?? 0}/300</span>
              </label>

              <fieldset className="mt-4">
                <legend className="text-sm font-bold">Đường liên kết</legend>
                <div className="mt-3 space-y-4">
                  {SOCIALS.map(([key, name, prefix]) => (
                    <div key={key}>
                      <div className="flex min-h-11 overflow-hidden rounded-lg border border-line bg-white focus-within:border-indigo-brand">
                        <label htmlFor={key} className="flex shrink-0 items-center border-r border-line bg-slate-50 px-3 text-sm"><span className="sr-only">{name}: </span>{prefix}</label>
                        <input id={key} value={form?.[key] ?? ""} disabled={!form} maxLength={60} pattern="[A-Za-z0-9._\-]*" title="Chỉ tên tài khoản: chữ không dấu, số, dấu chấm, gạch"
                          onChange={(e) => { setMessage(null); const v = handle(e.target.value); setForm((f) => f && { ...f, [key]: v }); }}
                          aria-describedby={`${key}-hint`} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Tên người dùng" className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none" />
                      </div>
                      <p id={`${key}-hint`} className="mt-1 text-xs text-slate-500">Nhập tên người dùng {name} của bạn (ví dụ: nguyenvanan).</p>
                    </div>
                  ))}
                </div>
              </fieldset>
              {message && <p role="status" className={`mt-3 text-sm font-semibold ${message.ok ? "text-emerald-700" : "text-red-600"}`}>{message.text}</p>}
              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
                <button type="submit" disabled={busy || !form} className="min-h-11 rounded-lg bg-indigo-brand px-5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{busy ? "Đang lưu…" : "Lưu thông tin"}</button>
              </div>
            </form>
          </Card>
          )}
        </div>
      </div>
    </Page>
  );
}
