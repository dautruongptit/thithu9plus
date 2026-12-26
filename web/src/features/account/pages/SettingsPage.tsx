import { useEffect, useState, type FormEvent } from "react";
import { Card, Crumbs, Page } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { FormMessage, PasswordChecklist, PasswordField, USERNAME, USERNAME_HINT, passwordProblem } from "@/features/auth/components/fields";
import SignInFirst from "../components/SignInFirst";
import AccountSidebar from "../components/AccountSidebar";

type State = { busy: boolean; error: string | null; info: string | null };
const IDLE: State = { busy: false, error: null, info: null };
const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : "Có lỗi xảy ra, vui lòng thử lại.");
const field = "mt-1 min-h-11 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-indigo-brand";
const submitCls = "min-h-11 rounded-lg bg-indigo-brand px-5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60";
const actions = "flex flex-wrap justify-end gap-2 border-t border-line pt-4";

/** Names the service hands out; nobody may choose one. */
const SYSTEM_NAME = /^user\d+$/;
const vnDay = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });

/** The day three months from today in Vietnam, as the server counts it. */
function dayInThreeMonths() {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()).split("-").map(Number);
  const last = new Date(Date.UTC(y, m + 3, 0)).getUTCDate(); // 30/11 + 3 months is the end of February
  return vnDay.format(new Date(Date.UTC(y, m + 2, Math.min(d, last), 5)));
}

/** Name and password together: one button saves whichever of them was changed. */
function AccountForm({ current, changeableAt, admin, onSaved }: { current: string | null; changeableAt: string | null; admin: boolean; onSaved: () => Promise<void> }) {
  const [username, setUsername] = useState(current ?? "");
  const [password, setPassword] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [st, setSt] = useState(IDLE);
  const wait = changeableAt ? vnDay.format(new Date(changeableAt)) : null;
  const name = username.trim().toLowerCase();
  const renaming = !wait && name !== (current ?? "");
  useEffect(() => setUsername(current ?? ""), [current]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (st.busy) return;
    const repassing = !!(next || again);
    if (!renaming && !repassing) { setSt({ ...IDLE, info: "Bạn chưa thay đổi gì." }); return; }
    const error = renaming && !USERNAME.test(name) ? USERNAME_HINT
      : renaming && SYSTEM_NAME.test(name) ? "Tên dạng \"user\" kèm số dành cho hệ thống, hãy chọn tên khác."
      : !password ? "Vui lòng nhập mật khẩu hiện tại."
      : !repassing ? null
      : passwordProblem(next, admin) ?? (next === password ? "Mật khẩu mới trùng mật khẩu đang dùng."
        : next !== again ? "Hai lần nhập mật khẩu mới không giống nhau."
        : null);
    if (error) { setSt({ ...IDLE, error }); return; }

    setSt({ ...IDLE, busy: true });
    let renamed = false;
    try {
      // the name first: if it is refused, nothing at all has changed
      if (renaming) { await api.auth.changeUsername({ username: name, currentPassword: password }); renamed = true; }
      if (repassing) await api.auth.changePassword({ currentPassword: password, newPassword: next });
      setPassword(""); setNext(""); setAgain("");
      setSt({ ...IDLE, info: repassing ? "Đã lưu. Các thiết bị khác sẽ phải đăng nhập lại." : "Đã lưu. Bạn đăng nhập được bằng tên này hoặc bằng email." });
    } catch (err) {
      // an older server has no address for names: say that, not a bare "not found"
      const why = renaming && !renamed && err instanceof ApiError && (err.status === 404 || err.status === 405) ? "Máy chủ chưa hỗ trợ tên đăng nhập." : messageOf(err);
      setSt({ ...IDLE, error: renamed ? `Đã đổi tên đăng nhập, nhưng chưa đổi được mật khẩu: ${why}` : why });
    }
    if (renamed) await onSaved();
  };

  return (
    <form onSubmit={submit} noValidate className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 [&_label]:mb-1 [&_label]:text-xs [&_label]:font-semibold [&_label]:text-slate-600 [&_input]:h-11 [&_input]:rounded-lg [&_input]:bg-white">
      <div className="sm:col-span-2">
        <label htmlFor="username" className="block">Tên đăng nhập</label>
        <input id="username" value={username} onChange={(e) => setUsername(e.target.value)} readOnly={!!wait} aria-describedby="username-note" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={30} placeholder="vd: an.nguyen12"
          className={field.replace("mt-1 ", "") + " read-only:bg-slate-50 read-only:text-slate-500"} />
        <p id="username-note" className="mt-1 text-xs text-slate-500">
          Chỉ được đổi 3 tháng một lần.
          {wait ? <> Bạn đổi lại được từ ngày <b>{wait}</b>.</> : renaming && <> Nếu lưu, đến ngày <b>{dayInThreeMonths()}</b> bạn mới đổi lại được.</>}
        </p>
      </div>
      <div className="sm:col-span-2"><PasswordField id="current-password" label="Mật khẩu hiện tại" value={password} onChange={setPassword} autoComplete="current-password" placeholder="Cần nhập khi có thay đổi" /></div>
      <PasswordField id="new-password" label="Mật khẩu mới" value={next} onChange={setNext} autoComplete="new-password" placeholder="Bỏ trống nếu không đổi" />
      <PasswordField id="new-password-again" label="Nhập lại mật khẩu mới" value={again} onChange={setAgain} autoComplete="new-password" placeholder="Nhập lại mật khẩu mới" />
      <PasswordChecklist value={next} admin={admin} className="sm:col-span-2" />
      <p className="text-xs text-slate-500 sm:col-span-2">Không được trùng mật khẩu đang dùng và mật khẩu ngay trước đó.</p>
      <div className="space-y-3 sm:col-span-2">
        <FormMessage error={st.error} info={st.info} />
        <div className={actions}><button type="submit" disabled={st.busy} className={submitCls}>{st.busy ? "Đang lưu…" : "Lưu thông tin"}</button></div>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const { user, loading, refresh } = useAuth();
  if (!user) return <SignInFirst title="Cài đặt chung" loading={loading} />;
  return (
    <Page title="Cài đặt chung">
      <Crumbs items={[["Trang chủ", "#/"], ["Cài đặt chung"]]} />
      <h1 className="sr-only">Cài đặt chung</h1>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[18rem_1fr]">
        <AccountSidebar user={user} current={ROUTES.settings} />
        <div className="min-w-0 space-y-4">
          <Card as="section" className="p-5 md:px-12 md:py-7">
            <h2 className="text-lg">Tài khoản và mật khẩu</h2>
            <AccountForm current={user.username ?? null} changeableAt={user.usernameChangeableAt ?? null} admin={user.role === "ADMIN"} onSaved={refresh} />
          </Card>
        </div>
      </div>
    </Page>
  );
}
