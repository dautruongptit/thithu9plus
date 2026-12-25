import { useState, type FormEvent } from "react";
import { btnPrimary } from "@/components/common";
import { api, ApiError } from "@/lib/api";
import { FormMessage, inputCls } from "./fields";

/** Administrators: make a one-time password reset link for a student and pass it on. */
export default function ResetLinkForm() {
  const [email, setEmail] = useState("");
  const [link, setLink] = useState<{ email: string; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const to = email.trim();
    setLink(null); setInfo(null);
    if (!/^\S+@\S+$/.test(to)) { setError("Vui lòng nhập email hợp lệ."); return; }
    setError(null); setBusy(true);
    try {
      const { path } = await api.auth.resetLink({ email: to });
      setLink({ email: to, url: location.origin + path });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link!.url);
      setInfo("Đã sao chép liên kết.");
    } catch {
      setInfo("Trình duyệt không cho sao chép tự động. Hãy chọn liên kết và sao chép.");
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <div>
        <label htmlFor="reset-email" className="mb-1.5 block text-sm font-bold">Email của học sinh</label>
        <input id="reset-email" type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com" />
      </div>
      <button type="submit" disabled={busy} className={btnPrimary + " justify-self-start disabled:cursor-not-allowed disabled:opacity-60"}>{busy ? "Đang tạo…" : "Tạo liên kết đặt lại"}</button>
      {link && (
        <div>
          <label htmlFor="reset-url" className="mb-1.5 block text-sm font-bold">Liên kết cho {link.email}</label>
          <div className="flex gap-2">
            <input id="reset-url" readOnly value={link.url} onFocus={(e) => e.currentTarget.select()} className={inputCls + " min-w-0 flex-1 font-mono"} />
            <button type="button" onClick={copy} className="shrink-0 rounded-xl border border-line bg-white px-4 text-sm font-bold hover:bg-slate-50">Sao chép</button>
          </div>
          <p className="mt-2 text-sm text-slate-500">Dùng được một lần, trong 30 phút. Ai có liên kết này đều đổi được mật khẩu, nên chỉ gửi cho đúng học sinh. Liên kết tạo trước đó không còn dùng được.</p>
        </div>
      )}
      <FormMessage error={error} info={info} />
    </form>
  );
}
