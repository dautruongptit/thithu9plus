import { useEffect, useState, type FormEvent } from "react";
import { Card, Icon, btnGhost, btnPrimary } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import authBg from "@/assets/auth-bg.webp";

type Mode = "login" | "register";

const REMEMBER_KEY = "st9_remember_email";

const inputCls =
  "h-12 w-full rounded-xl border border-line bg-slate-50 px-3.5 text-sm outline-none transition focus:border-indigo-brand focus:bg-white";

const Brand = () => (
  <div className="flex items-center justify-between">
    <span className="flex items-center gap-2 font-extrabold tracking-tight">
      <span className="grid size-9 place-items-center rounded-xl bg-indigo-brand text-sm font-extrabold text-white">9+</span>
      <span className="text-lg">Sĩ Tử <span className="text-indigo-brand">9+</span></span>
    </span>
    <span className="rounded-full bg-mint/15 px-3 py-1 text-xs font-bold text-emerald-700">Luyện thi THPT 2027</span>
  </div>
);

/** Social provider button (display only until OAuth is wired). */
function Social({ label, letter, color, onClick }: { label: string; letter: string; color: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center justify-center gap-2 rounded-xl border border-line bg-white py-2.5 text-sm font-bold text-ink transition hover:bg-slate-50">
      <span className="grid size-5 place-items-center rounded-full text-[11px] font-black text-white" style={{ background: color }}>{letter}</span>
      {label}
    </button>
  );
}

/** Full-screen sign-in / sign-up (design 9a-V3): card on a soft background. */
export default function AuthPage() {
  const { user, login, register, logout } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPw, setShowPw] = useState(false);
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
    // Same rules as the API, so the user sees a readable message before any request.
    const invalid =
      mode === "register" && !name.trim() ? "Vui lòng nhập họ và tên."
      : !/^\S+@\S+$/.test(email.trim()) ? "Vui lòng nhập email hợp lệ."
      : !password.trim() ? "Vui lòng nhập mật khẩu."
      : mode === "register" && password.length < 6 ? "Mật khẩu cần ít nhất 6 ký tự."
      : null;
    setError(invalid);
    if (invalid) return;
    setBusy(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password, name.trim());
      }
      if (remember) localStorage.setItem(REMEMBER_KEY, email.trim());
      else localStorage.removeItem(REMEMBER_KEY);
      location.hash = ROUTES.home; // back to home on success
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const isLogin = mode === "login";

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <img src={authBg} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_28%]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/75 via-white/45 to-white/70" />

      <div className="relative z-10 w-full max-w-md">
        <Card className="p-7 shadow-xl md:p-8">
          <Brand />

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
              <div className="mt-6 inline-flex w-full rounded-2xl border border-line bg-slate-50 p-1" role="group" aria-label="Chọn đăng nhập hoặc đăng ký">
                <button type="button" aria-pressed={isLogin} onClick={() => { setMode("login"); setError(null); setInfo(null); }}
                  className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-bold transition ${isLogin ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>Đăng nhập</button>
                <button type="button" aria-pressed={!isLogin} onClick={() => { setMode("register"); setError(null); setInfo(null); }}
                  className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-bold transition ${!isLogin ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>Tạo tài khoản</button>
              </div>

              <h1 className="mt-6 text-2xl">{isLogin ? "Chào mừng trở lại!" : "Tạo tài khoản mới"}</h1>
              <p className="mt-1 text-sm text-slate-500">
                {isLogin ? "Đăng nhập để tiếp tục hành trình chinh phục điểm 9+." : "Bắt đầu hành trình luyện thi cùng Sĩ Tử 9+."}
              </p>

              <form className="mt-5 grid gap-4" onSubmit={onSubmit} noValidate>
                {!isLogin && (
                  <div>
                    <label htmlFor="name" className="mb-1.5 block text-sm font-bold">Họ và tên</label>
                    <input id="name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)}
                      autoComplete="name" placeholder="Nguyễn Văn A" />
                  </div>
                )}
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-sm font-bold">Email hoặc tên đăng nhập</label>
                  <div className="relative">
                    <Icon n="mail" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <input id="email" type="email" className={inputCls + " pl-9"} value={email}
                      onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="email@example.com" />
                  </div>
                </div>
                <div>
                  <label htmlFor="password" className="mb-1.5 block text-sm font-bold">Mật khẩu</label>
                  <div className="relative">
                    <input id="password" type={showPw ? "text" : "password"} className={inputCls + " pr-10"} value={password}
                      onChange={(e) => setPassword(e.target.value)} autoComplete={isLogin ? "current-password" : "new-password"} placeholder="Nhập mật khẩu" />
                    <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                      className="absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"><Icon n="eye" className="size-4" /></button>
                  </div>
                </div>

                {isLogin && (
                  <div className="flex items-center justify-between text-sm">
                    <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-600">
                      <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 rounded border-line accent-indigo-brand" />
                      Ghi nhớ đăng nhập
                    </label>
                    <button type="button" onClick={() => soon("Khôi phục mật khẩu")} className="font-bold text-indigo-brand hover:underline">Quên mật khẩu?</button>
                  </div>
                )}

                {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
                {info && <p role="status" className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-sm font-semibold text-indigo-700">{info}</p>}

                <button type="submit" disabled={busy} className={btnPrimary + " mt-1 w-full disabled:cursor-not-allowed disabled:opacity-60"}>
                  {busy ? "Đang xử lý…" : isLogin ? "Đăng nhập" : "Tạo tài khoản"}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3 text-xs font-semibold text-slate-400">
                <span className="h-px flex-1 bg-line" />Hoặc tiếp tục với<span className="h-px flex-1 bg-line" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Social label="Google" letter="G" color="#ea4335" onClick={() => soon("Đăng nhập bằng Google")} />
                <Social label="Facebook" letter="f" color="#1877f2" onClick={() => soon("Đăng nhập bằng Facebook")} />
              </div>

              <div className="mt-5 flex justify-center gap-4 text-xs font-semibold text-slate-400">
                <button type="button" onClick={() => soon("Trang Điều khoản sử dụng")} className="hover:text-slate-600">Điều khoản sử dụng</button>
                <button type="button" onClick={() => soon("Trang Chính sách bảo mật")} className="hover:text-slate-600">Chính sách bảo mật</button>
                <button type="button" onClick={() => soon("Trang Trợ giúp")} className="hover:text-slate-600">Trợ giúp</button>
              </div>
            </>
          )}
        </Card>
        <p className="mt-4 text-center text-sm">
          <a href="#/" className="font-semibold text-slate-500 hover:text-indigo-brand">← Về trang chủ</a>
        </p>
      </div>
    </div>
  );
}
