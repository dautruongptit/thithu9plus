import { useState, type FormEvent } from "react";
import { Card, Crumbs, Icon, Page, btnGhost, btnPrimary } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";

type Mode = "login" | "register";

const inputCls =
  "h-11 w-full rounded-xl border border-line bg-slate-50 px-3.5 text-sm outline-none transition focus:border-indigo-brand focus:bg-white";

/** Combined sign-in / sign-up page (toggle). Lives under MainLayout. */
export default function AuthPage() {
  const { user, login, register, logout } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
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
      location.hash = ROUTES.home; // back to home on success
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };

  // Already signed in: show a short account card instead of the form.
  if (user) {
    return (
      <Page title="Tài khoản">
        <Crumbs items={[["Trang chủ", "#/"], ["Tài khoản"]]} />
        <Card className="mx-auto mt-6 max-w-md p-7 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand">
            <Icon n="users" />
          </div>
          <h1 className="mt-4 text-2xl">Xin chào, {user.name}</h1>
          <p className="mt-1 text-sm text-slate-500">{user.email}</p>
          <div className="mt-6 flex flex-col gap-3">
            <a href="#/" className={btnPrimary}>Về trang chủ</a>
            <button type="button" onClick={() => logout()} className={btnGhost}>Đăng xuất</button>
          </div>
        </Card>
      </Page>
    );
  }

  const isLogin = mode === "login";

  return (
    <Page title={isLogin ? "Đăng nhập" : "Đăng ký"}>
      <Crumbs items={[["Trang chủ", "#/"], [isLogin ? "Đăng nhập" : "Đăng ký"]]} />
      <Card className="mx-auto mt-6 max-w-md p-7">
        <div className="text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-brand text-mint">
            <Icon n="cap" />
          </div>
          <h1 className="mt-4 text-2xl">{isLogin ? "Đăng nhập" : "Tạo tài khoản"}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {isLogin ? "Chào mừng bạn quay lại LuyenThi24" : "Bắt đầu luyện thi cùng LuyenThi24"}
          </p>
        </div>

        <div className="mt-6 inline-flex w-full rounded-2xl border border-line bg-slate-50 p-1" role="group" aria-label="Chọn đăng nhập hoặc đăng ký">
          <button type="button" aria-pressed={isLogin} onClick={() => { setMode("login"); setError(null); }}
            className={`flex-1 rounded-xl px-4 py-2 text-sm font-bold transition ${isLogin ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>
            Đăng nhập
          </button>
          <button type="button" aria-pressed={!isLogin} onClick={() => { setMode("register"); setError(null); }}
            className={`flex-1 rounded-xl px-4 py-2 text-sm font-bold transition ${!isLogin ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>
            Đăng ký
          </button>
        </div>

        <form className="mt-5 grid gap-4" onSubmit={onSubmit} noValidate>
          {!isLogin && (
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-bold">Họ và tên</label>
              <input id="name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)}
                autoComplete="name" required placeholder="Nguyễn Văn A" />
            </div>
          )}
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-bold">Email</label>
            <div className="relative">
              <Icon n="mail" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input id="email" type="email" className={inputCls + " pl-9"} value={email}
                onChange={(e) => setEmail(e.target.value)} autoComplete="email" required placeholder="ban@email.com" />
            </div>
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-bold">Mật khẩu</label>
            <div className="relative">
              <input id="password" type={showPw ? "text" : "password"} className={inputCls + " pr-10"} value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isLogin ? "current-password" : "new-password"} required placeholder="••••••••" />
              <button type="button" onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                <Icon n="eye" className="size-4" />
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-600">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy}
            className={btnPrimary + " mt-1 w-full disabled:cursor-not-allowed disabled:opacity-60"}>
            {busy ? "Đang xử lý…" : isLogin ? "Đăng nhập" : "Đăng ký"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          {isLogin ? "Chưa có tài khoản? " : "Đã có tài khoản? "}
          <button type="button" onClick={() => { setMode(isLogin ? "register" : "login"); setError(null); }}
            className="font-bold text-indigo-brand hover:underline">
            {isLogin ? "Đăng ký ngay" : "Đăng nhập"}
          </button>
        </p>
      </Card>
    </Page>
  );
}
