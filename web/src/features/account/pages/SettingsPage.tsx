import { useState, type FormEvent } from "react";
import { Card, Crumbs, Icon, Page, btnPrimary } from "@/components/common";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { FormMessage, PasswordField, inputCls } from "@/features/auth/components/fields";
import { examTheme, saveExamTheme, type ExamTheme } from "@/features/exam/theme";
import SignInFirst from "../components/SignInFirst";

type State = { busy: boolean; error: string | null; info: string | null };
const IDLE: State = { busy: false, error: null, info: null };
const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : "Có lỗi xảy ra, vui lòng thử lại.");
const submitCls = btnPrimary + " justify-self-start disabled:cursor-not-allowed disabled:opacity-60";

function NameForm({ current, onSaved }: { current: string; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(current);
  const [st, setSt] = useState(IDLE);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (st.busy) return;
    if (!name.trim()) { setSt({ ...IDLE, error: "Vui lòng nhập họ và tên." }); return; }
    setSt({ ...IDLE, busy: true });
    try {
      await api.auth.rename({ name: name.trim() });
      await onSaved();
      setSt({ ...IDLE, info: "Đã lưu tên mới." });
    } catch (err) {
      setSt({ ...IDLE, error: messageOf(err) });
    }
  };
  return (
    <form onSubmit={submit} noValidate className="mt-4 grid gap-4">
      <div>
        <label htmlFor="name" className="mb-1.5 block text-sm font-bold">Họ và tên</label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={255} autoComplete="name" className={inputCls} />
      </div>
      <FormMessage error={st.error} info={st.info} />
      <button type="submit" disabled={st.busy} className={submitCls}>{st.busy ? "Đang lưu…" : "Lưu tên"}</button>
    </form>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [st, setSt] = useState(IDLE);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (st.busy) return;
    const error = !current ? "Vui lòng nhập mật khẩu hiện tại."
      : next.length < 6 ? "Mật khẩu mới cần ít nhất 6 ký tự."
      : next !== again ? "Hai lần nhập mật khẩu mới không giống nhau."
      : null;
    if (error) { setSt({ ...IDLE, error }); return; }
    setSt({ ...IDLE, busy: true });
    try {
      await api.auth.changePassword({ currentPassword: current, newPassword: next });
      setCurrent(""); setNext(""); setAgain("");
      setSt({ ...IDLE, info: "Đã đổi mật khẩu. Các thiết bị khác sẽ phải đăng nhập lại." });
    } catch (err) {
      setSt({ ...IDLE, error: messageOf(err) });
    }
  };
  return (
    <form onSubmit={submit} noValidate className="mt-4 grid gap-4">
      <PasswordField id="current-password" label="Mật khẩu hiện tại" value={current} onChange={setCurrent} autoComplete="current-password" placeholder="Nhập mật khẩu hiện tại" />
      <PasswordField id="new-password" label="Mật khẩu mới" value={next} onChange={setNext} autoComplete="new-password" placeholder="Ít nhất 6 ký tự" />
      <PasswordField id="new-password-again" label="Nhập lại mật khẩu mới" value={again} onChange={setAgain} autoComplete="new-password" placeholder="Nhập lại mật khẩu mới" />
      <FormMessage error={st.error} info={st.info} />
      <button type="submit" disabled={st.busy} className={submitCls}>{st.busy ? "Đang lưu…" : "Đổi mật khẩu"}</button>
    </form>
  );
}

function ThemeChoice() {
  const [theme, setTheme] = useState(examTheme);
  const options: [ExamTheme, string, string][] = [["dark", "Tối", "moon"], ["light", "Sáng", "sun"]];
  return (
    <fieldset className="mt-4 grid grid-cols-2 gap-3 sm:max-w-sm">
      <legend className="sr-only">Nền phòng thi</legend>
      {options.map(([value, label, icon]) => (
        <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 text-sm font-bold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-300 ${theme === value ? "border-indigo-brand bg-indigo-50 text-indigo-brand" : "border-line"}`}>
          <input type="radio" name="exam-theme" className="sr-only" checked={theme === value} onChange={() => { setTheme(value); saveExamTheme(value); }} />
          <Icon n={icon} />{label}
        </label>
      ))}
    </fieldset>
  );
}

export default function SettingsPage() {
  const { user, loading, refresh } = useAuth();
  if (!user) return <SignInFirst title="Cài đặt chung" loading={loading} />;
  return (
    <Page title="Cài đặt chung">
      <div className="mx-auto max-w-2xl">
        <Crumbs items={[["Trang chủ", "#/"], ["Cài đặt chung"]]} />
        <h1 className="text-3xl md:text-4xl">Cài đặt chung</h1>
        <div className="mt-5 grid gap-5">
          <Card as="section" className="p-5 md:p-6"><h2 className="text-xl">Tên hiển thị</h2><NameForm current={user.name} onSaved={refresh} /></Card>
          <Card as="section" className="p-5 md:p-6">
            <h2 className="text-xl">Nền phòng thi</h2>
            <p className="mt-1 text-sm text-slate-500">Lưu trên trình duyệt này. Khi đang thi vẫn đổi được bằng nút mặt trời, mặt trăng.</p>
            <ThemeChoice />
          </Card>
          <Card as="section" className="p-5 md:p-6"><h2 className="text-xl">Mật khẩu</h2><PasswordForm /></Card>
        </div>
      </div>
    </Page>
  );
}
