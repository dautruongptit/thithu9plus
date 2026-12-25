import { Card, Crumbs, Icon, Page, btnPrimary } from "@/components/common";

export default function LoginPrompt() {
  return (
    <Page title="Thi thử Online">
      <Crumbs items={[["Trang chủ", "#/"], ["Thi thử Online"]]} />
      <Card className="mx-auto mt-10 max-w-md p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="cap" /></span>
        <h1 className="mt-4 text-2xl">Cần đăng nhập để thi thử</h1>
        <p className="mt-2 text-slate-600">Đăng nhập để tạo đề, làm bài và lưu kết quả của bạn.</p>
        <a href="#/dang-nhap" className={btnPrimary + " mt-6 w-full"}>Đăng nhập / Đăng ký</a>
      </Card>
    </Page>
  );
}
