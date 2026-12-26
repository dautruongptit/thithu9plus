/** Centralized route paths and primary navigation for the app shell. */
export const ROUTES = {
  home: "/",
  exam: "/thi-thu",
  examResult: "/thi-thu/ket-qua",
  review: "/on-cau-sai",
  history: "/lich-su-thi",
  notifications: "/thong-bao",
  docs: "/tai-lieu",
  universities: "/tra-cuu",
  qa: "/hoi-dap",
  messages: "/tin-nhan",
  pricing: "/goi-thanh-vien",
  calendar: "/lich-hoc",
  login: "/dang-nhap",
  resetPassword: "/dat-lai-mat-khau",
  search: "/tim-kiem",
  profile: "/tai-khoan",
  settings: "/cai-dat",
  help: "/tro-giup",
  admin: "/quan-tri",
  terms: "/dieu-khoan",
  privacy: "/chinh-sach-bao-mat",
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

/** Header navigation items: [label, hash path]. Matches the "Sĩ Tử 9+" design. */
export const NAV: [string, string][] = [
  ["Thi thử", ROUTES.exam],
  ["Tài liệu", ROUTES.docs],
  ["Tra cứu điểm chuẩn", ROUTES.universities],
  ["Cộng đồng", ROUTES.qa],
];
