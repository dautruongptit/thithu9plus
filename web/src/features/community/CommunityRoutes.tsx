import { Suspense, lazy } from "react";
import { Card, Page } from "@/components/common";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/routes/routeConfig";
import { signInThenReturn } from "./hooks";
import AskPage from "./pages/AskPage";
import HomePage from "./pages/HomePage";
import ModerationPage from "./pages/ModerationPage";
import MyAnswersPage from "./pages/MyAnswersPage";
import MyQuestionsPage from "./pages/MyQuestionsPage";
import NotificationsPage from "./pages/NotificationsPage";
import QuestionPage from "./pages/QuestionPage";
import SavedPage from "./pages/SavedPage";
import UserProfilePage from "./pages/UserProfilePage";

// the friends preview; spelled out so a build without the flag emits no chunk for it
const Social = import.meta.env.DEV || import.meta.env.VITE_SOCIAL === "1" ? lazy(() => import("@/features/social/SocialRoutes")) : null;

/** Every address under /hoi-dap. Loaded only when the community is opened; all of it is for members. */
export default function CommunityRoutes({ route }: { route: string }) {
  const { user, loading } = useAuth();
  const [first, id, last] = route.split("?")[0].slice(ROUTES.qa.length).split("/").filter(Boolean);
  // friends and the sample members of the preview have their own pages
  if (Social && (first === "ban-be" || (first === "thanh-vien" && /^m\d+$/.test(id ?? "")))) {
    return <Suspense fallback={<Page title="Cộng đồng"><p role="status" className="py-12 text-center text-sm text-slate-500">Đang tải…</p></Page>}><Social route={route} /></Suspense>;
  }
  if (!user) return <SignIn loading={loading} />;
  if (first === "cau-hoi" && id) return <QuestionPage key={id} id={id} editing={last === "sua"} />;
  const member = first === "thanh-vien" ? /^u?(\d+)$/.exec(id ?? "")?.[1] : undefined;
  if (member) return <UserProfilePage key={member} userId={Number(member)} />;
  if (first === "dat-cau-hoi") return <AskPage />;
  if (first === "cau-hoi-cua-toi") return <MyQuestionsPage />;
  if (first === "tra-loi-cua-toi") return <MyAnswersPage />;
  if (first === "da-luu") return <SavedPage />;
  if (first === "thong-bao") return <NotificationsPage />;
  if (first === "kiem-duyet") return <ModerationPage />;
  return <HomePage />;
}

/** Visitors are asked to sign in, and come back to this address afterwards. */
function SignIn({ loading }: { loading: boolean }) {
  return (
    <Page title="Cộng đồng">
      <Card className="mx-auto mt-10 max-w-md p-8 text-center text-sm">
        {loading ? <p role="status">Đang tải…</p> : (
          <>
            <h1 className="text-xl">Cần đăng nhập</h1>
            <p className="mt-2 text-slate-500">Đăng nhập để vào Cộng đồng. Bạn sẽ được đưa trở lại ngay sau đó.</p>
            <button type="button" onClick={() => signInThenReturn()} className="mt-4 min-h-11 w-full rounded-2xl bg-indigo-brand text-sm font-bold text-white">Đăng nhập</button>
          </>
        )}
      </Card>
    </Page>
  );
}
