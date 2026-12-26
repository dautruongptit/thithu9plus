import { useState, type ChangeEvent } from "react";
import { Avatar, Card, Icon } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import type { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { saveAvatar, shrink, useAvatar } from "@/lib/avatar";
import { SOCIAL } from "@/features/social/flag";
import { socialPaths } from "@/features/social/paths";

const MENU: [string, string, string?][] = [
  ["user", "Thông tin cá nhân", ROUTES.profile],
  ["settings", "Bảo mật", ROUTES.settings],
  ...(SOCIAL ? [["users", "Bạn bè", socialPaths.friends], ["chat", "Tin nhắn", ROUTES.messages], ["user", "Quyền riêng tư", socialPaths.privacy]] as [string, string, string][] : []),
  ["clock", "Lịch sử thi", ROUTES.history],
  ["trend", "Học tập", `${ROUTES.profile}?tab=hoc-tap`],
  ["bookmark", "Tài liệu yêu thích", ROUTES.docs],
  ["cap", "Nguyện vọng đại học", ROUTES.universities],
  ["bell", "Cài đặt thông báo"],
];

/** The picture itself is the button that changes it; the camera badge says so. */
function Picture({ userId, name }: { userId: number; name: string }) {
  const image = useAvatar(userId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [here, setHere] = useState(false);

  const keep = async (make: () => Promise<string | null>) => {
    setBusy(true);
    setError(null);
    try {
      setHere(!(await saveAvatar(userId, await make())));
    } catch (e) {
      setError(e instanceof ApiError ? (e.status === 404 || e.status === 405 ? "Máy chủ chưa hỗ trợ ảnh đại diện." : e.message) : "Không đọc được ảnh này.");
    } finally {
      setBusy(false);
    }
  };
  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // the same file can be chosen again
    if (file) void keep(() => shrink(file));
  };

  return (
    <div className="shrink-0">
      <label title="Đổi ảnh đại diện" className="relative block w-fit cursor-pointer rounded-full has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-brand lg:mx-auto">
        <Avatar name={name} image={image} className="size-14 text-xl lg:size-20 lg:text-2xl" />
        <span className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full border-2 border-white bg-indigo-brand text-white">
          <Icon n="camera" className="size-3.5" />
        </span>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} disabled={busy} aria-label="Đổi ảnh đại diện" className="sr-only" />
      </label>
      {busy && <p role="status" className="mt-1 text-center text-xs text-slate-500">Đang lưu…</p>}
      {!busy && image && <button type="button" onClick={() => void keep(async () => null)} className="mt-1 block min-h-8 w-full text-xs font-semibold text-slate-500 hover:text-red-600">Xóa ảnh</button>}
      {here && image && <p role="status" className="mt-1 max-w-40 text-center text-xs text-slate-500 lg:mx-auto">Mới lưu trên trình duyệt này: máy chủ chưa hỗ trợ.</p>}
      {error && <p role="alert" className="mt-1 max-w-40 text-center text-xs font-semibold text-red-600 lg:mx-auto">{error}</p>}
    </div>
  );
}

/** Who is signed in, and the account pages: the left column of those pages. */
export default function AccountSidebar({ user, current }: { user: NonNullable<ReturnType<typeof useAuth>["user"]>; current: string }) {
  return (
    <div className="min-w-0 space-y-3">
      <Card className="flex items-center gap-3 p-3 lg:block lg:p-5 lg:text-center">
        <Picture userId={user.id} name={user.name} />
        <div className="min-w-0">
          <p className="font-bold [overflow-wrap:anywhere] lg:mt-3">{user.name}</p>
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800">
            <Icon n="cap" className="size-3.5" />{user.role === "ADMIN" ? "Quản trị viên" : "Học sinh"}
          </span>
        </div>
      </Card>
      <Card as="section" className="p-2">
        <nav aria-label="Tài khoản" className="flex overflow-x-auto [scrollbar-width:none] lg:block">
          {MENU.map(([icon, label, to]) => to ? (
            <a key={label} href={"#" + to} aria-current={to === current ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm lg:gap-3 ${to === current ? "bg-indigo-100 font-semibold text-indigo-brand" : "hover:bg-slate-50"}`}>
              <Icon n={icon} className="size-4" />{label}
            </a>
          ) : (
            <span key={label} className="hidden min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-slate-400 lg:flex">
              <Icon n={icon} className="size-4" />{label}<span className="ml-auto text-xs">Sắp có</span>
            </span>
          ))}
        </nav>
      </Card>
    </div>
  );
}
