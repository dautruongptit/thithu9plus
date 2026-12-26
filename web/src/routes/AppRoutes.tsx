import { Suspense, lazy, useEffect, useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { ROUTES } from "./routeConfig";
import HomePage from "@/features/home";
import DocsPage from "@/features/docs";
import CalendarPage from "@/features/calendar";
import PricingPage from "@/features/pricing";
import AuthPage, { ResetPasswordPage } from "@/features/auth";
import SearchPage from "@/features/search";
import { HistoryPage, NotificationsPage, ProfilePage, SettingsPage } from "@/features/account";
import HelpPage from "@/features/help";
import { SOCIAL } from "@/features/social/flag";
import LegalPage from "@/features/legal/pages/LegalPage";
import MembersOnly from "@/features/auth/components/MembersOnly";

// heavier screens (formulas, tables, administration) are fetched when first opened
const ExamPage = lazy(() => import("@/features/exam/pages/ExamPage"));
const ExamResultPage = lazy(() => import("@/features/exam/pages/ExamResultPage"));
const ReviewPage = lazy(() => import("@/features/exam/pages/ReviewPage"));
const UniversitiesPage = lazy(() => import("@/features/universities/pages/UniversitiesPage"));
const UniversityDetailPage = lazy(() => import("@/features/universities/pages/DetailRoute"));
const AdminPage = lazy(() => import("@/features/admin/pages/AdminPage"));
const CommunityRoutes = lazy(() => import("@/features/community/CommunityRoutes"));
// preview only: not even downloadable when the flag is off
// the flag is spelled out (see social/flag.ts) so a build without it emits no social chunk
const SocialRoutes = import.meta.env.DEV || import.meta.env.VITE_SOCIAL === "1" ? lazy(() => import("@/features/social/SocialRoutes")) : null;

function useHashRoute() {
  const get = () => location.hash.replace(/^#/, "") || "/";
  const [r, set] = useState(get);
  useEffect(() => {
    const f = () => set(get());
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return r;
}

export default function AppRoutes() {
  const route = useHashRoute();
  // only the full-screen exam relies on this one: pages inside the layout wait within it
  return <Suspense fallback={<p role="status" className="py-16 text-center text-slate-500">Đang tải…</p>}>{screen(route)}</Suspense>;
}

function screen(route: string) {
  // Full-screen routes control their own layout (no site header/footer).
  if (route.split("?")[0] === ROUTES.exam) return <ExamPage Shell={MainLayout} />;
  if (route.startsWith(ROUTES.examResult + "/")) {
    const id = route.slice(ROUTES.examResult.length + 1);
    return <MainLayout route={route}><ExamResultPage key={id} id={id} /></MainLayout>;
  }
  if (route.split("?")[0] === ROUTES.login) return <AuthPage />;
  if (route.split("?")[0] === ROUTES.resetPassword) return <ResetPasswordPage />;
  // Document detail lives at /tai-lieu/<id>; DocsPage reads the id from the address.
  if (route.startsWith(ROUTES.docs + "/")) return <MainLayout route={route}><DocsPage key={route} /></MainLayout>;
  // School detail lives at /tra-cuu/<code>, inside the normal shell.
  if (route.startsWith(ROUTES.universities + "/")) {
    return <MainLayout route={route}><UniversityDetailPage /></MainLayout>;
  }
  if (route.split("?")[0] === ROUTES.qa || route.startsWith(ROUTES.qa + "/")) {
    // nothing of the community is loaded or shown before signing in
    return <MainLayout route={route}><MembersOnly title="Cộng đồng"><Suspense fallback={<p role="status" className="py-16 text-center text-slate-500">Đang tải cộng đồng…</p>}><CommunityRoutes route={route} /></Suspense></MembersOnly></MainLayout>;
  }
  const path = route.split("?")[0];
  if (SocialRoutes && (path === ROUTES.messages || path.startsWith(ROUTES.messages + "/") || path.startsWith(ROUTES.settings + "/"))) {
    return <MainLayout route={route}><Suspense fallback={<p role="status" className="py-16 text-center text-slate-500">Đang tải…</p>}><SocialRoutes route={route} /></Suspense></MainLayout>;
  }
  if (route.split("?")[0] === ROUTES.review) return <MainLayout route={route}><ReviewPage route={route} /></MainLayout>;
  if (route.split("?")[0] === ROUTES.profile) return <MainLayout route={route}><ProfilePage tab={new URLSearchParams(route.split("?")[1]).get("tab")} /></MainLayout>;
  if (route.split("?")[0] === ROUTES.search) return <MainLayout route={route}><SearchPage route={route} /></MainLayout>;
  const page = {
    [ROUTES.home]: <HomePage />,
    [ROUTES.docs]: <DocsPage />,
    [ROUTES.universities]: <UniversitiesPage />,
    [ROUTES.calendar]: <CalendarPage />,
    [ROUTES.pricing]: <PricingPage />,
    [ROUTES.history]: <HistoryPage />,
    [ROUTES.notifications]: <NotificationsPage />,
    [ROUTES.settings]: <SettingsPage />,
    [ROUTES.help]: <HelpPage />,
    [ROUTES.admin]: <AdminPage />,
    [ROUTES.terms]: <LegalPage kind="terms" />,
    [ROUTES.privacy]: <LegalPage kind="privacy" />,
  }[route] ?? <HomePage />;
  return <MainLayout route={route}>{page}</MainLayout>;
}
