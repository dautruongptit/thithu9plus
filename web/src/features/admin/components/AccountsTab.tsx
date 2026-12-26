import { Card } from "@/components/common";
import { ResetLinkForm } from "@/features/auth";
import UsersPanel from "./UsersPanel";

export default function AccountsTab() {
  return (
    <div className="grid gap-4">
      <UsersPanel />
      <Card as="section" className="max-w-2xl p-5 md:p-6">
        <h2 className="text-xl">Đặt lại mật khẩu cho học sinh</h2>
        <p className="mb-4 mt-1 text-sm text-slate-500">Dùng khi học sinh quên mật khẩu mà không nhận được email. Tài khoản quản trị chỉ đặt lại được bằng lệnh trên máy chủ.</p>
        <ResetLinkForm />
      </Card>
    </div>
  );
}
