import { useState, type FormEvent } from "react";
import { Card, Crumbs, Page } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { FormMessage, PasswordChecklist, PasswordField, USERNAME, USERNAME_HINT, passwordProblem } from "@/features/auth/components/fields";
import SignInFirst from "../components/SignInFirst";
import AccountSidebar from "../components/AccountSidebar";
import { SOCIAL } from "@/features/social/flag";
import { socialPaths } from "@/features/social/paths";

type State = { busy: boolean; error: string | null; info: string | null };
const IDLE: State = { busy: false, error: null, info: null };
const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : "Có lỗi xảy ra, vui lòng thử lại.");
const field = "mt-1 min-h-11 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-indigo-brand";
const submitCls = "min-h-11 rounded-lg bg-indigo-brand px-5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60";
const actions = "flex flex-wrap justify-end gap-2 border-t border-line pt-4";
const cancelCls = "min-h-11 rounded-lg border border-line bg-white px-5 text-sm font-semibold hover:bg-slate-50";

/** Names the service hands out; nobody may choose one. */
const SYSTEM_NAME = /^user\d+$/;
const vnDay = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });

/** The day three months from today in Vietnam, as the server counts it. */
function dayInThreeMonths() {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()).split("-").map(Number);
  const last = new Date(Date.UTC(y, m + 3, 0)).getUTCDate(); // 30/11 + 3 months is the end of February
  return vnDay.format(new Date(Date.UTC(y, m + 2, Math.min(d, last), 5)));
}

function EmailForm({ current, onSaved }: { current: string; onSaved: () => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [st, setSt] = useState(IDLE);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (st.busy) return;
    const next = email.trim();
    const error = !/^\S+@\S+\.\S+$/.test(next) ? "Vui lòng nhập email hợp lệ."
      : next === current ? "Email mới trùng với email đang dùng."
      : !password ? "Vui lòng nhập mật khẩu hiện tại." : null;
    if (error) { setSt({ ...IDLE, error }); return; }
    setSt({ ...IDLE, busy: true });
    try {
      await api.auth.changeEmail({ email: next, currentPassword: password });
      await onSaved();
      setEmail(""); setPassword("");
      setSt({ ...IDLE, info: "Đã đổi email. Lần sau hãy đăng nhập bằng email mới." });
    } catch (err) {
      // an older server has no such address: say that, not a bare "not found"
      setSt({ ...IDLE, error: err instanceof ApiError && (err.status === 404 || err.status === 405) ? "Máy chủ chưa hỗ trợ đổi email." : messageOf(err) });
    }
  };
  return (
    <form onSubmit={submit} noValidate className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 [&_label]:mb-1 [&_label]:text-xs [&_label]:font-semibold [&_label]:text-slate-600 [&_input]:h-11 [&_input]:rounded-lg [&_input]:bg-white">
      <p className="text-sm sm:col-span-2">Email đang dùng: <b className="[overflow-wrap:anywhere]">{current}</b></p>
      <div>
        <label htmlFor="new-email" className="block">Email mới</label>
        <input id="new-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={255} placeholder="ten@example.com" className={field.replace("mt-1 ", "")} />
      </div>
      <PasswordField id="email-password" label="Mật khẩu hiện tại" value={password} onChange={setPassword} autoComplete="current-password" placeholder="Để xác nhận đúng là bạn" />
      <div className="space-y-3 sm:col-span-2">
        <FormMessage error={st.error} info={st.info} />
        <div className={actions}><button type="submit" disabled={st.busy} className={submitCls}>{st.busy ? "Đang lưu…" : "Cập nhật email"}</button></div>
      </div>
    </form>
  );
}

function UsernameForm({ current, changeableAt, onSaved }: { current: string | null; changeableAt: string | null; onSaved: () => Promise<void> }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  const [st, setSt] = useState(IDLE);
  const wait = changeableAt ? vnDay.format(new Date(changeableAt)) : null;

  // the first press checks and asks; only the confirmation saves
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (st.busy || wait) return;
    const next = username.trim().toLowerCase();
    const error = !USERNAME.test(next) ? USERNAME_HINT
      : next === current ? "Tên mới trùng với tên đang dùng."
      : SYSTEM_NAME.test(next) ? "Tên dạng \"user\" kèm số dành cho hệ thống, hãy chọn tên khác."
      : !password ? "Vui lòng nhập mật khẩu hiện tại." : null;
    setSt({ ...IDLE, error });
    setAsking(error ? null : next);
  };
  const save = async () => {
    if (!asking || st.busy) return;
    setSt({ ...IDLE, busy: true });
    try {
      await api.auth.changeUsername({ username: asking, currentPassword: password });
      await onSaved();
      setUsername(""); setPassword("");
      setSt({ ...IDLE, info: "Đã lưu. Bạn đăng nhập được bằng tên này hoặc bằng email." });
    } catch (err) {
      // an older server has no such address: say that, not a bare "not found"
      setSt({ ...IDLE, error: err instanceof ApiError && (err.status === 404 || err.status === 405) ? "Máy chủ chưa hỗ trợ tên đăng nhập." : messageOf(err) });
    }
    setAsking(null);
  };

  return (
    <form onSubmit={submit} noValidate className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 [&_label]:mb-1 [&_label]:text-xs [&_label]:font-semibold [&_label]:text-slate-600 [&_input]:h-11 [&_input]:rounded-lg [&_input]:bg-white">
      <p className="text-sm sm:col-span-2">{current ? <>Tên đang dùng: <b className="[overflow-wrap:anywhere]">{current}</b></> : "Chưa đặt tên đăng nhập."}</p>
      <p className="text-xs text-slate-500 sm:col-span-2">
        {wait ? <>Bạn đổi lại được từ ngày <b className="text-ink">{wait}</b>.</>
          : current && SYSTEM_NAME.test(current) ? "Đây là tên hệ thống tạo sẵn, bạn đổi được ngay. Sau đó 3 tháng mới đổi lại được."
          : "Sau mỗi lần đổi, 3 tháng sau mới đổi lại được."}
      </p>
      {!wait && (
        <>
          <div>
            <label htmlFor="new-username" className="block">Tên đăng nhập mới</label>
            <input id="new-username" value={username} onChange={(e) => { setUsername(e.target.value); setAsking(null); }} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={30} placeholder="vd: an.nguyen12" className={field.replace("mt-1 ", "")} />
          </div>
          <PasswordField id="username-password" label="Mật khẩu hiện tại" value={password} onChange={setPassword} autoComplete="current-password" placeholder="Để xác nhận đúng là bạn" />
        </>
      )}
      <div className="space-y-3 sm:col-span-2">
        <FormMessage error={st.error} info={st.info} />
        {asking && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">Đổi thành <b className="[overflow-wrap:anywhere]">{asking}</b>? Sau khi lưu, đến ngày <b>{dayInThreeMonths()}</b> bạn mới đổi lại được.</p>}
        {!wait && (
          <div className={actions}>
            {/* separate keys: reusing the "Hủy" element as the submit button would submit the form on that same click */}
            {asking ? (
              <>
                <button key="cancel" type="button" onClick={() => setAsking(null)} className={cancelCls}>Hủy</button>
                <button key="confirm" type="button" onClick={save} disabled={st.busy} className={submitCls}>{st.busy ? "Đang lưu…" : "Xác nhận đổi"}</button>
              </>
            ) : <button key="ask" type="submit" disabled={st.busy} className={submitCls}>Lưu tên đăng nhập</button>}
          </div>
        )}
      </div>
    </form>
  );
}

function PasswordForm({ admin }: { admin: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [st, setSt] = useState(IDLE);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (st.busy) return;
    const error = !current ? "Vui lòng nhập mật khẩu hiện tại."
      : passwordProblem(next, admin) ?? (next === current ? "Mật khẩu mới trùng mật khẩu đang dùng."
        : next !== again ? "Hai lần nhập mật khẩu mới không giống nhau."
        : null);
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
    <form onSubmit={submit} noValidate className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 [&_label]:mb-1 [&_label]:text-xs [&_label]:font-semibold [&_label]:text-slate-600 [&_input]:h-11 [&_input]:rounded-lg [&_input]:bg-white">
      <div className="sm:col-span-2"><PasswordField id="current-password" label="Mật khẩu hiện tại" value={current} onChange={setCurrent} autoComplete="current-password" placeholder="Nhập mật khẩu hiện tại" /></div>
      <PasswordField id="new-password" label="Mật khẩu mới" value={next} onChange={setNext} autoComplete="new-password" placeholder="Nhập mật khẩu mới" />
      <PasswordField id="new-password-again" label="Nhập lại mật khẩu mới" value={again} onChange={setAgain} autoComplete="new-password" placeholder="Nhập lại mật khẩu mới" />
      <PasswordChecklist value={next} admin={admin} className="sm:col-span-2" />
      <p className="text-xs text-slate-500 sm:col-span-2">Không được trùng mật khẩu đang dùng và mật khẩu ngay trước đó.</p>
      <div className="space-y-3 sm:col-span-2">
        <FormMessage error={st.error} info={st.info} />
        <div className={actions}><button type="submit" disabled={st.busy} className={submitCls}>{st.busy ? "Đang lưu…" : "Đổi mật khẩu"}</button></div>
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
          <Card as="section" className="p-5 md:px-12 md:py-7"><h2 className="text-lg">Email</h2><EmailForm current={user.email} onSaved={refresh} /></Card>
          <Card as="section" className="p-5 md:px-12 md:py-7"><h2 className="text-lg">Tên đăng nhập</h2><UsernameForm current={user.username ?? null} changeableAt={user.usernameChangeableAt ?? null} onSaved={refresh} /></Card>
          <Card as="section" className="p-5 md:px-12 md:py-7"><h2 className="text-lg">Đổi mật khẩu</h2><PasswordForm admin={user.role === "ADMIN"} /></Card>
          {SOCIAL && (
            <Card as="section" className="p-5 md:px-12 md:py-7">
              <h2 className="text-lg">Quyền riêng tư</h2>
              <p className="mt-1 text-sm text-slate-500">Hồ sơ cộng đồng, người theo dõi, kết bạn và tin nhắn. Bản xem thử trên trình duyệt này.</p>
              <div className="mt-3 flex flex-wrap gap-x-5">
                <a href={"#" + socialPaths.privacy} className="inline-flex min-h-11 items-center text-sm font-bold text-indigo-brand hover:underline">Cài đặt quyền riêng tư</a>
                <a href={"#" + socialPaths.blocked} className="inline-flex min-h-11 items-center text-sm font-bold text-indigo-brand hover:underline">Danh sách đã chặn</a>
              </div>
            </Card>
          )}
        </div>
      </div>
    </Page>
  );
}
