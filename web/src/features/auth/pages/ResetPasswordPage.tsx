import { useEffect, useState, type FormEvent } from "react";
import { btnPrimary } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import AuthShell from "../components/AuthShell";
import { FormMessage, PasswordChecklist, PasswordField, passwordProblem } from "../components/fields";

/** Opened from the reset link: #/dat-lai-mat-khau?token=... */
export default function ResetPasswordPage() {
  const [token] = useState(() => new URLSearchParams(location.hash.split("?")[1] ?? "").get("token") ?? "");
  const { logout } = useAuth();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // The link works once; do not leave it in the address bar or the history.
  useEffect(() => { history.replaceState(null, "", "#" + ROUTES.resetPassword); }, []);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const invalid = passwordProblem(password) ?? (password !== again ? "Hai lần nhập mật khẩu không giống nhau."
      : null);
    setError(invalid);
    if (invalid) return;
    setBusy(true);
    try {
      await api.auth.resetPassword({ token, password });
      setDone(true);
      await logout().catch(() => {}); // the server has already ended every session
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <h1 className="mt-6 text-2xl">{done ? "Đã đổi mật khẩu" : "Đặt lại mật khẩu"}</h1>
      {done ? (
        <>
          <p role="status" className="mt-1 text-sm text-slate-500">Tài khoản đã được đăng xuất trên mọi thiết bị. Hãy đăng nhập bằng mật khẩu mới.</p>
          <a href={"#" + ROUTES.login} className={btnPrimary + " mt-6 w-full"}>Đăng nhập</a>
        </>
      ) : !token ? (
        <>
          <p role="alert" className="mt-1 text-sm text-slate-500">Liên kết này thiếu mã đặt lại. Hãy mở lại liên kết đầy đủ, hoặc yêu cầu liên kết mới.</p>
          <a href={"#" + ROUTES.login} className={btnPrimary + " mt-6 w-full"}>Về trang đăng nhập</a>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-slate-500">Chọn mật khẩu mới, không trùng mật khẩu đang dùng và mật khẩu trước đó.</p>
          <form className="mt-5 grid gap-4" onSubmit={onSubmit} noValidate>
            <PasswordField id="new-password" label="Mật khẩu mới" value={password} onChange={setPassword} autoComplete="new-password" placeholder="Nhập mật khẩu mới" />
            <PasswordChecklist value={password} className="-mt-2" />
            <PasswordField id="new-password-again" label="Nhập lại mật khẩu mới" value={again} onChange={setAgain} autoComplete="new-password" placeholder="Nhập lại mật khẩu" />
            <FormMessage error={error} />
            <button type="submit" disabled={busy} className={btnPrimary + " mt-1 w-full disabled:cursor-not-allowed disabled:opacity-60"}>{busy ? "Đang xử lý…" : "Đổi mật khẩu"}</button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
