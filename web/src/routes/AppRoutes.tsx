import { useEffect, useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { ROUTES } from "./routeConfig";
import HomePage from "@/features/home";
import ExamPage from "@/features/exam";
import DocsPage from "@/features/docs";
import QaPage from "@/features/qa";
import UniversitiesPage, { UniversityDetailPage } from "@/features/universities";
import LeaderboardPage from "@/features/leaderboard";
import CalendarPage from "@/features/calendar";
import PricingPage from "@/features/pricing";
import AuthPage from "@/features/auth";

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
  if (route === ROUTES.exam) return <ExamPage Shell={MainLayout} />;
  if (route === ROUTES.login) return <AuthPage />;
  // School detail lives at /tra-cuu/<code>, inside the normal shell.
  if (route.startsWith(ROUTES.universities + "/")) {
    return <MainLayout route={route}><UniversityDetailPage /></MainLayout>;
  }
  const page = {
    [ROUTES.home]: <HomePage />,
    [ROUTES.docs]: <DocsPage />,
    [ROUTES.qa]: <QaPage />,
    [ROUTES.universities]: <UniversitiesPage />,
    [ROUTES.leaderboard]: <LeaderboardPage />,
    [ROUTES.calendar]: <CalendarPage />,
    [ROUTES.pricing]: <PricingPage />,
  }[route] ?? <HomePage />;
  return <MainLayout route={route}>{page}</MainLayout>;
}
