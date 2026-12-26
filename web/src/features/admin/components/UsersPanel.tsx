import { useEffect, useRef, useState, type FormEvent } from "react";
import { Card, Chip, Pagination, btnGhost, btnPrimary } from "@/components/common";
import { api, ApiError, type AdminUser, type UserStatus } from "@/lib/api";
import { Field, Notice, btnDanger, btnSmall, errorText, inputCls, type Message } from "./ui";

const SIZE = 20;
const MAX_REASON = 300;
const DAYS = [1, 3, 7, 30, 90];
const STATUSES: Record<UserStatus, { label: string; tone: "mint" | "slate" | "coral" }> = {
  ACTIVE: { label: "Hoạt động", tone: "mint" },
  SUSPENDED: { label: "Tạm ngưng", tone: "slate" },
  LOCKED: { label: "Đã khóa", tone: "coral" },
};

const when = (iso: string) => new Date(iso).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const problem = (e: unknown) =>
  e instanceof ApiError && e.status === 404 && e.code !== "USER_NOT_FOUND" ? "Máy chủ chưa hỗ trợ quản lý người dùng." : errorText(e);

type Action = { user: AdminUser; status: UserStatus };

/** Asks for the reason (and, for a suspension, how long) before changing an account's state. */
function StatusDialog({ action, onDone, onClose }: { action: Action; onDone: (u: AdminUser) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);

  const { user, status } = action;
  const title = status === "SUSPENDED" ? "Tạm ngưng tài khoản" : status === "LOCKED" ? "Khóa tài khoản" : "Mở lại tài khoản";
  const verb = status === "SUSPENDED" ? "Tạm ngưng" : status === "LOCKED" ? "Khóa" : "Mở lại";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (status !== "ACTIVE" && !reason.trim()) return setError("Hãy ghi rõ lý do vi phạm.");
    setBusy(true);
    setError(null);
    try {
      onDone(await api.auth.setUserStatus(user.id, {
        status,
        ...(status !== "ACTIVE" && { reason: reason.trim() }),
        ...(status === "SUSPENDED" && { until: new Date(Date.now() + days * 86_400_000).toISOString() }),
      }));
    } catch (err) {
      setError(problem(err));
      setBusy(false);
    }
  };

  return (
    <dialog ref={dialog} aria-labelledby="status-title" onCancel={(e) => { e.preventDefault(); if (!busy) onClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-line bg-white p-6 text-ink backdrop:bg-ink/60">
      <form onSubmit={submit} noValidate>
        <h2 id="status-title" className="text-xl">{title}</h2>
        <p className="mt-1 text-sm text-slate-600 [overflow-wrap:anywhere]">{user.name} · {user.email}</p>
        <div className="mt-4 space-y-4">
          {status === "SUSPENDED" && (
            <Field label="Thời gian tạm ngưng">
              <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={inputCls}>
                {DAYS.map((d) => <option key={d} value={d}>{d} ngày</option>)}
              </select>
            </Field>
          )}
          {status === "ACTIVE" ? (
            <p className="text-sm text-slate-600">Người này sẽ đăng nhập lại được ngay.</p>
          ) : (
            <Field label="Lý do" hint="Người bị xử lý sẽ đọc được lý do này khi đăng nhập." required>
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={MAX_REASON} rows={3}
                className={inputCls + " h-auto py-2"} />
            </Field>
          )}
          <Notice message={error ? { ok: false, text: error } : null} />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" disabled={busy} onClick={onClose} className={btnGhost}>Hủy</button>
          <button type="submit" disabled={busy} className={status === "ACTIVE" ? btnPrimary : btnDanger}>{busy ? "Đang lưu…" : verb}</button>
        </div>
      </form>
    </dialog>
  );
}

/** Search accounts, and suspend, lock or reopen them. The server checks the administrator role again. */
export default function UsersPanel() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<UserStatus | "">("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{ items: AdminUser[]; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [action, setAction] = useState<Action | null>(null);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      api.auth.users({ q: q.trim(), status, page: page - 1, size: SIZE })
        .then((r) => { if (current) { setResult(r); setError(null); } })
        .catch((e) => { if (current) { setResult(null); setError(problem(e)); } });
    }, 300);
    return () => { current = false; clearTimeout(timer); };
  }, [q, status, page]);

  const done = (user: AdminUser) => {
    setResult((r) => r && { ...r, items: r.items.map((u) => (u.id === user.id ? user : u)) });
    setMessage({ ok: true, text: `${user.name}: ${STATUSES[user.status].label.toLowerCase()}.` });
    setAction(null);
  };

  const pages = result ? Math.max(1, Math.ceil(result.total / SIZE)) : 1;

  return (
    <Card as="section" className="p-5 md:p-6">
      <h2 className="text-xl">Người dùng</h2>
      <p className="mt-1 text-sm text-slate-500">Tạm ngưng hoặc khóa tài khoản vi phạm chính sách và quy tắc cộng đồng.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_12rem]">
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Tìm người dùng"
          placeholder="Tìm theo tên, email, tên đăng nhập" className={inputCls} />
        <select value={status} onChange={(e) => { setStatus(e.target.value as UserStatus | ""); setPage(1); }} aria-label="Lọc trạng thái" className={inputCls}>
          <option value="">Mọi trạng thái</option>
          {Object.entries(STATUSES).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
        </select>
      </div>
      <div className="mt-3"><Notice message={error ? { ok: false, text: error } : message} /></div>

      {!result && !error && <p className="py-8 text-center text-sm text-slate-500">Đang tải…</p>}
      {result?.items.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Không tìm thấy người dùng nào.</p>}
      {result && result.items.length > 0 && (
        <ul aria-label="Danh sách người dùng" className="mt-2 divide-y divide-line">
          {result.items.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  {u.name}
                  <Chip tone={STATUSES[u.status].tone}>{STATUSES[u.status].label}</Chip>
                  {u.role === "ADMIN" && <Chip tone="indigo">Quản trị</Chip>}
                </p>
                <p className="text-xs text-slate-500">{u.username ? `@${u.username} · ` : ""}{u.email}</p>
                {u.status !== "ACTIVE" && (
                  <p className="mt-0.5 text-xs text-slate-600">
                    {u.status === "SUSPENDED" && u.suspendedUntil ? `Đến ${when(u.suspendedUntil)}. ` : ""}
                    {u.statusReason ? `Lý do: ${u.statusReason}` : ""}
                  </p>
                )}
              </div>
              {u.role !== "ADMIN" && (
                <div className="flex shrink-0 flex-wrap gap-2">
                  {u.status !== "ACTIVE" && <button type="button" className={btnSmall} onClick={() => setAction({ user: u, status: "ACTIVE" })}>Mở lại</button>}
                  {u.status === "ACTIVE" && <button type="button" className={btnSmall} onClick={() => setAction({ user: u, status: "SUSPENDED" })}>Tạm ngưng</button>}
                  {u.status !== "LOCKED" && <button type="button" className={btnSmall + " text-red-600"} onClick={() => setAction({ user: u, status: "LOCKED" })}>Khóa</button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {result && result.total > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm text-slate-500">{result.total} người dùng</p>
          {pages > 1 && <Pagination page={page} pages={pages} onPage={setPage} />}
        </div>
      )}

      {action && <StatusDialog action={action} onDone={done} onClose={() => setAction(null)} />}
    </Card>
  );
}
