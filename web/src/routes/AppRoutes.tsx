import { useEffect, useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { ROUTES } from "./routeConfig";
import HomePage from "@/features/home";
import ExamPage, { ExamResultPage, ReviewPage } from "@/features/exam";
import DocsPage from "@/features/docs";
import QaPage from "@/features/qa";
import UniversitiesPage, { UniversityDetailPage } from "@/features/universities";
import CalendarPage from "@/features/calendar";
import PricingPage from "@/features/pricing";
import AuthPage, { ResetPasswordPage } from "@/features/auth";
import SearchPage from "@/features/search";
import { HistoryPage, NotificationsPage, ProfilePage, SettingsPage } from "@/features/account";
import HelpPage from "@/features/help";
import AdminPage from "@/features/admin";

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
  // Full-screen routes control their own layout (no site header/footer).
  if (route.split("?")[0] === ROUTES.exam) return <ExamPage Shell={MainLayout} />;
  if (route.startsWith(ROUTES.examResult + "/")) {
    const id = route.slice(ROUTES.examResult.length + 1);
    return <MainLayout route={route}><ExamResultPage key={id} id={id} /></MainLayout>;
  }
  if (route === ROUTES.login) return <AuthPage />;
  if (route.split("?")[0] === ROUTES.resetPassword) return <ResetPasswordPage />;
  // Document detail lives at /tai-lieu/<id>; DocsPage reads the id from the address.
  if (route.startsWith(ROUTES.docs + "/")) return <MainLayout route={route}><DocsPage key={route} /></MainLayout>;
  // School detail lives at /tra-cuu/<code>, inside the normal shell.
  if (route.startsWith(ROUTES.universities + "/")) {
    return <MainLayout route={route}><UniversityDetailPage /></MainLayout>;
  }
  if (route.split("?")[0] === ROUTES.review) return <MainLayout route={route}><ReviewPage route={route} /></MainLayout>;
  if (route.split("?")[0] === ROUTES.search) return <MainLayout route={route}><SearchPage route={route} /></MainLayout>;
  const page = {
    [ROUTES.home]: <HomePage />,
    [ROUTES.docs]: <DocsPage />,
    [ROUTES.qa]: <QaPage />,
    [ROUTES.universities]: <UniversitiesPage />,
    [ROUTES.calendar]: <CalendarPage />,
    [ROUTES.pricing]: <PricingPage />,
    [ROUTES.profile]: <ProfilePage />,
    [ROUTES.history]: <HistoryPage />,
    [ROUTES.notifications]: <NotificationsPage />,
    [ROUTES.settings]: <SettingsPage />,
    [ROUTES.help]: <HelpPage />,
    [ROUTES.admin]: <AdminPage />,
  }[route] ?? <HomePage />;
  return <MainLayout route={route}>{page}</MainLayout>;
}
