import { useEffect, useRef, type ReactNode } from "react";
import { Card, Icon, Page, btnGhost, btnPrimary } from "@/components/common";
import { useAuth } from "@/lib/auth";
import { signInThenReturn } from "@/lib/returnPath";
import { ROUTES } from "@/routes/routeConfig";

/** Shows its content to signed-in members only; others get a popup asking them to sign in or register. */
export default function MembersOnly({ title, children }: { title: string; children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p role="status" className="py-16 text-center text-slate-500">Đang tải…</p>;
  return user ? <>{children}</> : <SignInPopup title={title} />;
}

function SignInPopup({ title }: { title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);

  const go = (register: boolean) => {
    const back = location.hash.replace(/^#/, "");
    signInThenReturn(back);
    if (register) location.hash = ROUTES.login + "?che-do=dang-ky";
  };

  return (
    <Page title={title}>
      {/* what remains on the page once the popup is closed */}
      <Card className="mx-auto max-w-md p-8 text-center">
        <h1 className="text-xl">{title} dành cho thành viên</h1>
        <p className="mt-1 text-sm text-slate-500">Đăng nhập để xem và tham gia trao đổi.</p>
        <button type="button" onClick={() => dialog.current?.showModal()} className={btnPrimary + " mt-4"}>Đăng nhập hoặc tạo tài khoản</button>
      </Card>
      <dialog ref={dialog} aria-labelledby="members-title"
        className="m-auto w-[min(92vw,26rem)] rounded-2xl border border-line bg-white p-6 text-center text-ink shadow-2xl backdrop:bg-ink/50">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="users" /></span>
        <h2 id="members-title" className="mt-4 text-xl">Tham gia cộng đồng Sĩ Tử 9+</h2>
        <p className="mt-1 text-sm text-slate-500">Bạn cần đăng nhập để xem câu hỏi và câu trả lời của mọi người.</p>
        <div className="mt-5 grid gap-2.5">
          <button type="button" onClick={() => go(true)} className={btnPrimary + " justify-center"}>Tạo tài khoản</button>
          <button type="button" onClick={() => go(false)} className={btnGhost + " justify-center"}>Đăng nhập</button>
          <a href="#/" className="inline-flex min-h-11 items-center justify-center text-sm font-semibold text-slate-500 hover:text-indigo-brand">Để sau</a>
        </div>
      </dialog>
    </Page>
  );
}
