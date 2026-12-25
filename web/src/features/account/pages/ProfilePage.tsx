import { Card, Crumbs, Page, btnGhost } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { useAuth } from "@/lib/auth";
import ExamHistory from "../components/ExamHistory";
import ProgressOverview from "../components/ProgressOverview";
import SignInFirst from "../components/SignInFirst";

export default function ProfilePage() {
  const { user, loading } = useAuth();
  if (!user) return <SignInFirst title="Thông tin của tôi" loading={loading} />;

  const rows: [string, string][] = [
    ["Họ và tên", user.name],
    ["Email", user.email],
    ["Loại tài khoản", user.role === "ADMIN" ? "Quản trị viên" : "Học sinh"],
  ];
  return (
    <Page title="Thông tin của tôi">
      <div className="mx-auto max-w-4xl">
      <Crumbs items={[["Trang chủ", "#/"], ["Thông tin của tôi"]]} />
      <h1 className="text-3xl md:text-4xl">Thông tin của tôi</h1>
      <Card as="section" className="mt-5 p-5 md:p-6">
        <dl className="divide-y divide-line">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-1 py-3 first:pt-0 sm:grid-cols-[10rem_1fr]">
              <dt className="text-sm text-slate-500">{k}</dt>
              <dd className="font-bold [overflow-wrap:anywhere]">{v}</dd>
            </div>
          ))}
        </dl>
        <a href={"#" + ROUTES.settings} className={btnGhost + " mt-2"}>Đổi tên hoặc mật khẩu</a>
      </Card>
      <div className="mt-5 space-y-5"><ProgressOverview /><ExamHistory /></div>
      </div>
    </Page>
  );
}
