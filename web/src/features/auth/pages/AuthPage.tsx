import { useEffect, useState, type FormEvent } from "react";
import { Icon, btnGhost, btnPrimary } from "@/components/common";
import { takeReturnPath } from "@/lib/returnPath";
import { ROUTES } from "@/routes/routeConfig";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { remembersPreferences } from "@/lib/consent";
import AuthShell from "../components/AuthShell";
import { FormMessage, PasswordChecklist, PasswordField, inputCls, passwordProblem } from "../components/fields";

type Mode = "login" | "register" | "forgot";

const REMEMBER_KEY = "st9_remember_email";

/** Social provider button (display only until OAuth is wired). */
function Social({ label, letter, color, onClick }: { label: string; letter: string; color: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center justify-center min-h-11 gap-2 rounded-xl border border-line bg-white py-2.5 text-sm font-bold text-ink transition hover:bg-slate-50">
      <span className="grid size-5 place-items-center rounded-full text-[11px] font-black text-white" style={{ background: color }}>{letter}</span>
      {label}
    </button>
  );
}

/** Full-screen sign-in / sign-up (design 9a-V3): card on a soft background. */
export default function AuthPage() {
  const { user, login, register, logout } = useAuth();
  // "#/dang-nhap?che-do=dang-ky" opens straight on the sign-up form
  const [mode, setMode] = useState<Mode>(() => (new URLSearchParams(location.hash.split("?")[1]).get("che-do") === "dang-ky" ? "register" : "login"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [again, setAgain] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) setEmail(saved);
  }, []);

  const soon = (what: string) => { setError(null); setInfo(what + " sắp có."); };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setInfo(null);
    // signing in also takes a username, which never contains "@"
    const id = email.trim();
    // Same rules as the API, so the user sees a readable message before any request.
    const invalid =
      mode === "register" && !name.trim() ? "Vui lòng nhập họ và tên."
      : mode === "login" && !id ? "Vui lòng nhập email hoặc tên đăng nhập."
      : (mode !== "login" || id.includes("@")) && !/^\S+@\S+$/.test(id) ? "Vui lòng nhập email hợp lệ."
      : mode === "forgot" ? null
      : !password.trim() ? "Vui lòng nhập mật khẩu."
      : mode !== "register" ? null
      : passwordProblem(password) ?? (password !== again ? "Hai lần nhập mật khẩu không giống nhau."
        : !agreed ? "Bạn cần đồng ý với Điều khoản sử dụng và Chính sách bảo mật." : null);
    setError(invalid);
    if (invalid) return;
    setBusy(true);
    try {
      if (mode === "forgot") {
        setInfo((await api.auth.forgotPassword({ email: id })).message);
        return;
      }
      if (mode === "login") {
        await login(id, password);
      } else {
        await register(id, password, name.trim());
      }
      if (remember && remembersPreferences()) localStorage.setItem(REMEMBER_KEY, id);
      else localStorage.removeItem(REMEMBER_KEY);
      location.hash = takeReturnPath() ?? ROUTES.home; // back to where sign-in was asked for
    } catch (err) {
      // the older server takes only an email address and answers a username with a validation error
      const unsupported = mode === "login" && !id.includes("@") && err instanceof ApiError && err.status === 400;
      setError(unsupported ? "Máy chủ chưa hỗ trợ đăng nhập bằng tên đăng nhập. Hãy đăng nhập bằng email."
        : err instanceof ApiError ? err.message : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const isLogin = mode === "login";
  const isForgot = mode === "forgot";
  const show = (m: Mode) => { setMode(m); setError(null); setInfo(null); setAgain(""); };

  return (
    <AuthShell>
          {user ? (
            <div className="mt-6 text-center">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="users" /></div>
              <h1 className="mt-4 text-2xl">Xin chào, {user.name}</h1>
              <p className="mt-1 text-sm text-slate-500">{user.email}</p>
              <div className="mt-6 flex flex-col gap-3">
                <a href="#/" className={btnPrimary}>Về trang chủ</a>
                <button type="button" onClick={() => logout()} className={btnGhost}>Đăng xuất</button>
              </div>
            </div>
          ) : (
            <>
              {!isForgot && <div className="mt-6 inline-flex w-full rounded-2xl border border-line bg-slate-50 p-1" role="group" aria-label="Chọn đăng nhập hoặc đăng ký">
                <button type="button" aria-pressed={isLogin} onClick={() => show("login")}
                  className={`min-h-11 flex-1 rounded-xl px-4 py-2.5 text-sm font-bold transition ${isLogin ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>Đăng nhập</button>
                <button type="button" aria-pressed={mode === "register"} onClick={() => show("register")}
                  className={`min-h-11 flex-1 rounded-xl px-4 py-2.5 text-sm font-bold transition ${!isLogin ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>Tạo tài khoản</button>
              </div>}

              <h1 className="mt-6 text-2xl">{isForgot ? "Quên mật khẩu" : isLogin ? "Chào mừng trở lại!" : "Tạo tài khoản mới"}</h1>
              <p className="mt-1 text-sm text-slate-500">
                {isForgot ? "Nhập email của tài khoản, chúng tôi sẽ gửi liên kết để đặt mật khẩu mới."
                  : isLogin ? "Đăng nhập để tiếp tục hành trình chinh phục điểm 9+." : "Bắt đầu hành trình luyện thi cùng Sĩ Tử 9+."}
              </p>

              <form className="mt-5 grid gap-4" onSubmit={onSubmit} noValidate>
                {mode === "register" && (
                  <div>
                    <label htmlFor="name" className="mb-1.5 block text-sm font-bold">Họ và tên</label>
                    <input id="name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)}
                      autoComplete="name" placeholder="Nguyễn Văn A" />
                  </div>
                )}
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-sm font-bold">{isLogin ? "Email hoặc tên đăng nhập" : "Email"}</label>
                  <div className="relative">
                    <Icon n={isLogin ? "user" : "mail"} className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <input id="email" type={isLogin ? "text" : "email"} className={inputCls + " pl-9"} value={email} maxLength={255}
                      onChange={(e) => setEmail(e.target.value)} autoComplete={isLogin ? "username" : "email"} autoCapitalize="none" spellCheck={false}
                      placeholder={isLogin ? "email@example.com hoặc tên đăng nhập" : "email@example.com"} />
                  </div>
                </div>
                {!isForgot && (
                  <PasswordField id="password" label="Mật khẩu" value={password} onChange={setPassword}
                    autoComplete={isLogin ? "current-password" : "new-password"} placeholder="Nhập mật khẩu" />
                )}
                {mode === "register" && (
                  <>
                    <PasswordChecklist value={password} className="-mt-2" />
                    <div>
                      <PasswordField id="password-again" label="Nhập lại mật khẩu" value={again} onChange={setAgain} autoComplete="new-password" placeholder="Nhập lại mật khẩu" />
                      {again && <p role="status" className={"mt-1 text-xs font-semibold " + (again === password ? "text-emerald-700" : "text-red-600")}>{again === password ? "Mật khẩu đã khớp." : "Chưa khớp với mật khẩu ở trên."}</p>}
                    </div>
                    <div className="flex items-start gap-2.5">
                      <input id="agree" type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-indigo-brand" />
                      <p className="text-sm leading-relaxed text-slate-600">
                        <label htmlFor="agree" className="cursor-pointer">Tôi đã đọc và đồng ý với</label>{" "}
                        {/* a new tab, so what was typed here stays */}
                        <a href={"#" + ROUTES.terms} target="_blank" rel="noopener" className="font-bold text-indigo-brand hover:underline">Điều khoản sử dụng</a> và{" "}
                        <a href={"#" + ROUTES.privacy} target="_blank" rel="noopener" className="font-bold text-indigo-brand hover:underline">Chính sách bảo mật</a>.
                      </p>
                    </div>
                  </>
                )}

                {isLogin && (
                  <div className="flex items-center justify-between text-sm">
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-slate-600">
                      <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 rounded border-line accent-indigo-brand" />
                      Ghi nhớ đăng nhập
                    </label>
                    <button type="button" onClick={() => show("forgot")} className="min-h-11 font-bold text-indigo-brand hover:underline">Quên mật khẩu?</button>
                  </div>
                )}

                <FormMessage error={error} info={info} />

                <button type="submit" disabled={busy} className={btnPrimary + " mt-1 w-full disabled:cursor-not-allowed disabled:opacity-60"}>
                  {busy ? "Đang xử lý…" : isForgot ? "Gửi liên kết đặt lại" : isLogin ? "Đăng nhập" : "Tạo tài khoản"}
                </button>
              </form>

              {isForgot ? (
                <button type="button" onClick={() => show("login")} className="mt-3 min-h-11 w-full text-center text-sm font-bold text-indigo-brand hover:underline">Quay lại đăng nhập</button>
              ) : (
                <>
              <div className="my-5 flex items-center gap-3 text-xs font-semibold text-slate-400">
                <span className="h-px flex-1 bg-line" />Hoặc tiếp tục với<span className="h-px flex-1 bg-line" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Social label="Google" letter="G" color="#ea4335" onClick={() => soon("Đăng nhập bằng Google")} />
                <Social label="Facebook" letter="f" color="#1877f2" onClick={() => soon("Đăng nhập bằng Facebook")} />
              </div>
                </>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 text-xs font-semibold text-slate-400">
                <a href={"#" + ROUTES.terms} className="inline-flex min-h-11 items-center hover:text-slate-600">Điều khoản sử dụng</a>
                <a href={"#" + ROUTES.privacy} className="inline-flex min-h-11 items-center hover:text-slate-600">Chính sách bảo mật</a>
                <a href={"#" + ROUTES.help} className="inline-flex min-h-11 min-w-11 items-center justify-center hover:text-slate-600">Trợ giúp</a>
              </div>
            </>
          )}
    </AuthShell>
  );
}
