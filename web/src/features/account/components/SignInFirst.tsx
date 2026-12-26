import { Card, Crumbs, Icon, Page, btnPrimary } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";

/** Shown by account pages while the session is loading or when nobody is signed in. */
export default function SignInFirst({ title, loading }: { title: string; loading: boolean }) {
  return (
    <Page title={title}>
      <Crumbs items={[["Trang chủ", "#/"], [title]]} />
      {loading ? <p className="py-16 text-center text-slate-500">Đang tải…</p> : (
        <Card className="mx-auto mt-10 max-w-md p-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="user" /></span>
          <h1 className="mt-4 text-2xl">{title}</h1>
          <p className="mt-2 text-slate-600">Hãy đăng nhập để xem trang này.</p>
          <a href={"#" + ROUTES.login} className={btnPrimary + " mt-6 w-full"}>Đăng nhập</a>
        </Card>
      )}
    </Page>
  );
}
