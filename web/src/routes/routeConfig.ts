/** Centralized route paths and primary navigation for the app shell. */
export const ROUTES = {
  home: "/",
  exam: "/thi-thu",
  docs: "/tai-lieu",
  universities: "/tra-cuu",
  leaderboard: "/bang-xep-hang",
  qa: "/hoi-dap",
  pricing: "/goi-thanh-vien",
  calendar: "/lich-hoc",
  login: "/dang-nhap",
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

/** Header navigation items: [label, hash path]. Matches the "Sĩ Tử 9+" design. */
export const NAV: [string, string][] = [
  ["Thi thử", ROUTES.exam],
  ["Tài liệu", ROUTES.docs],
  ["Tra cứu điểm chuẩn", ROUTES.universities],
  ["Bảng xếp hạng", ROUTES.leaderboard],
  ["Q&A", ROUTES.qa],
];
