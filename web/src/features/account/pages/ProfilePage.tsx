import { useEffect, useState, type FormEvent } from "react";
import { Card, Crumbs, Icon, Page } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { useAuth } from "@/lib/auth";
import { ApiError, api } from "@/lib/api";
import { profileApi } from "../api";
import ProgressOverview from "../components/ProgressOverview";
import SignInFirst from "../components/SignInFirst";

type Form = { name: string; phone: string; birthDay: string; birthYear: string; language: string };

const MENU: [string, string, string?][] = [
  ["user", "Thông tin cá nhân", ROUTES.profile],
  ["settings", "Bảo mật", ROUTES.settings],
  ["clock", "Lịch sử thi", ROUTES.history],
  ["bookmark", "Tài liệu yêu thích", ROUTES.docs],
  ["cap", "Nguyện vọng đại học", ROUTES.universities],
  ["bell", "Cài đặt thông báo"],
];
const field = "mt-1 min-h-11 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-indigo-brand read-only:bg-slate-50 read-only:text-slate-500";

export default function ProfilePage() {
  const { user, loading, refresh } = useAuth();
  const [saved, setSaved] = useState<Form | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const fill = (p: Partial<Form>) => {
      if (!active) return;
      const f = { name: user.name, phone: "", birthDay: "", birthYear: "", language: "vi", ...p };
      setSaved(f);
      setForm(f);
    };
    profileApi.get()
      .then((p) => fill({ phone: p.phone ?? "", birthDay: p.birthDay ?? "", birthYear: p.birthYear ? String(p.birthYear) : "", language: p.language ?? "vi" }))
      .catch(() => { fill({}); if (active) setMessage({ ok: false, text: "Chưa tải được thông tin bổ sung." }); });
    return () => { active = false; };
  }, [user?.id]);

  if (!user) return <SignInFirst title="Hồ sơ cá nhân" loading={loading} />;
  const initials = user.name.trim().split(/\s+/).slice(-2).map((w) => w[0]).join("").toUpperCase();
  const set = (k: keyof Form) => (e: { target: { value: string } }) => { setMessage(null); setForm((f) => f && { ...f, [k]: e.target.value }); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setMessage(null);
    try {
      await profileApi.save({ phone: form.phone, birthDay: form.birthDay, birthYear: form.birthYear ? Number(form.birthYear) : null, language: form.language });
      if (form.name.trim() !== user.name) {
        await api.auth.rename({ name: form.name.trim() });
        await refresh();
      }
      setSaved(form);
      setMessage({ ok: true, text: "Đã lưu thông tin." });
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
    <Page title="Hồ sơ cá nhân">
      <Crumbs items={[["Trang chủ", "#/"], ["Hồ sơ cá nhân"]]} />
      <h1 className="text-2xl">Hồ sơ cá nhân</h1>
      <p className="mt-1 text-sm text-slate-500">Quản lý thông tin tài khoản, bảo mật và lộ trình ôn thi THPT Quốc gia của bạn.</p>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[18rem_1fr]">
        <div className="space-y-3">
          <Card className="!rounded-2xl p-5 text-center">
            <span className="mx-auto grid size-20 place-items-center rounded-full bg-mint text-2xl font-extrabold text-ink">{initials}</span>
            <p className="mt-3 font-bold [overflow-wrap:anywhere]">{user.name}</p>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800">
              <Icon n="cap" className="size-3.5" />{user.role === "ADMIN" ? "Quản trị viên" : "Học sinh"}
            </span>
            <button type="button" disabled title="Sắp có" className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line text-sm font-semibold disabled:opacity-60">
              <Icon n="camera" className="size-4" />Thay đổi ảnh đại diện (sắp có)
            </button>
          </Card>
          <Card as="section" className="!rounded-2xl p-2">
            <nav aria-label="Tài khoản">
              {MENU.map(([icon, label, to]) => to ? (
                <a key={label} href={"#" + to} aria-current={to === ROUTES.profile ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm ${to === ROUTES.profile ? "bg-indigo-100 font-semibold text-indigo-brand" : "hover:bg-slate-50"}`}>
                  <Icon n={icon} className="size-4" />{label}
                </a>
              ) : (
                <span key={label} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-slate-400">
                  <Icon n={icon} className="size-4" />{label}<span className="ml-auto text-xs">Sắp có</span>
                </span>
              ))}
            </nav>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card as="section" className="!rounded-2xl p-5 md:p-6">
            <h2 className="text-lg">Thông tin cơ bản</h2>
            <p className="mt-1 text-sm text-slate-500">Cập nhật thông tin cá nhân để đồng bộ dữ liệu thi thử và gợi ý tuyển sinh.</p>
            <form onSubmit={submit} className="mt-4 border-t border-line pt-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">{input("Họ và tên", "name", { required: true, maxLength: 255, autoComplete: "name" })}</div>
                <label className="block text-xs font-semibold text-slate-600">Email<input value={user.email} readOnly className={field} /></label>
                {input("Số điện thoại", "phone", { type: "tel", maxLength: 20, pattern: "[0-9 +]*", autoComplete: "tel" })}
                {input("Ngày sinh (ngày/tháng)", "birthDay", { placeholder: "15/08", maxLength: 5, pattern: "(0[1-9]|[12][0-9]|3[01])/(0[1-9]|1[0-2])" })}
                {input("Năm sinh", "birthYear", { type: "number", min: 1950, max: 2030 })}
                <label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Ngôn ngữ mặc định
                  <select value={form?.language ?? "vi"} onChange={set("language")} disabled={!form} className={field}>
                    <option value="vi">Tiếng Việt</option>
                    <option value="en">English (giao diện sắp có)</option>
                  </select>
                </label>
              </div>
              {message && <p role="status" className={`mt-3 text-sm font-semibold ${message.ok ? "text-emerald-700" : "text-red-600"}`}>{message.text}</p>}
              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
                <button type="button" onClick={() => { setForm(saved); setMessage(null); }} disabled={busy} className="min-h-11 rounded-lg border border-line px-4 text-sm font-semibold hover:bg-slate-50">Hủy thay đổi</button>
                <button type="submit" disabled={busy || !form} className="min-h-11 rounded-lg bg-indigo-brand px-5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{busy ? "Đang lưu…" : "Lưu thông tin"}</button>
              </div>
            </form>
          </Card>
          <ProgressOverview />
        </div>
      </div>
    </Page>
  );
}
