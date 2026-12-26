import { useState } from "react";
import { Card, Crumbs, Icon, Page, btnPrimary } from "@/components/common";
import { useAuth } from "@/lib/auth";
import AccountsTab from "../components/AccountsTab";
import DocumentsTab from "../components/DocumentsTab";
import SchoolsTab from "../components/SchoolsTab";

const TABS = [
  { key: "docs", label: "Tài liệu", Panel: DocumentsTab },
  { key: "schools", label: "Trường", Panel: SchoolsTab },
  { key: "accounts", label: "Tài khoản", Panel: AccountsTab },
];

/** Hiding this page is only a convenience: every write is checked again by the server. */
export default function AdminPage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState(TABS[0].key);

  if (loading) {
    return <Page title="Quản trị"><p className="py-16 text-center text-slate-500">Đang tải…</p></Page>;
  }
  if (user?.role !== "ADMIN") {
    return (
      <Page title="Quản trị">
        <Card className="mx-auto mt-10 max-w-md p-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="users" /></span>
          <h1 className="mt-4 text-2xl">Chỉ dành cho quản trị viên</h1>
          <p className="mt-2 text-slate-600">
            {user ? "Tài khoản của bạn không có quyền vào trang này." : "Hãy đăng nhập bằng tài khoản quản trị."}
          </p>
          <a href={user ? "#/" : "#/dang-nhap"} className={btnPrimary + " mt-6 w-full"}>{user ? "Về trang chủ" : "Đăng nhập"}</a>
        </Card>
      </Page>
    );
  }

  return (
    <Page title="Quản trị">
      <Crumbs items={[["Trang chủ", "#/"], ["Quản trị"]]} />
      <h1 className="text-3xl md:text-4xl">Quản trị</h1>
      <div className="mt-5 inline-flex rounded-2xl border border-line bg-slate-50 p-1" role="tablist" aria-label="Mục quản trị">
        {TABS.map((t) => (
          <button key={t.key} id={`tab-${t.key}`} role="tab" type="button" aria-selected={tab === t.key} aria-controls={`panel-${t.key}`} onClick={() => setTab(t.key)}
            className={`rounded-xl px-5 py-2 text-sm font-bold transition ${tab === t.key ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>
            {t.label}
          </button>
        ))}
      </div>
      {/* All stay mounted, so switching tabs does not lose a half-filled form. */}
      {TABS.map(({ key, Panel }) => (
        <div key={key} id={`panel-${key}`} role="tabpanel" aria-labelledby={`tab-${key}`} hidden={tab !== key} className="mt-6"><Panel /></div>
      ))}
    </Page>
  );
}
