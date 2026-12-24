/** Centralized route paths and primary navigation for the app shell. */
export const ROUTES = {
  home: "/",
  exam: "/thi-thu",
  docs: "/tai-lieu",
  universities: "/tra-cuu",
  qa: "/hoi-dap",
  pricing: "/goi-thanh-vien",
  calendar: "/lich-hoc",
  login: "/dang-nhap",
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

/** Header navigation items: [label, hash path]. */
export const NAV: [string, string][] = [
  ["Thi thử Online", ROUTES.exam],
  ["Kho tài liệu PDF", ROUTES.docs],
  ["Tra cứu & So sánh trường", ROUTES.universities],
  ["Cộng đồng Q&A", ROUTES.qa],
  ["Gói thành viên", ROUTES.pricing],
];
