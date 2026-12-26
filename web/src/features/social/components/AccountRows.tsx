import { useEffect, useState } from "react";
import { Icon } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { SOCIAL_KEY } from "../config";
import { socialPaths } from "../paths";

/** "Bạn bè" and "Tin nhắn" in the account menu, with what is waiting. Their data loads only in a browser that has used them. */
export default function AccountRows({ accountId, className, onClose }: { accountId: number; className: string; onClose: () => void }) {
  const [counts, setCounts] = useState({ requests: 0, messages: 0 });
  useEffect(() => {
    let active = true;
    // spelled out like in AppRoutes, so a build without the flag emits no chunk for it
    if ((import.meta.env.DEV || import.meta.env.VITE_SOCIAL === "1") && localStorage.getItem(SOCIAL_KEY)) {
      import("../services/counts").then((m) => m.socialCounts(accountId)).then((c) => { if (active) setCounts(c); }).catch(() => {});
    }
    return () => { active = false; };
  }, [accountId]);
  const rows: [string, string, string, number, string][] = [
    ["users", "Bạn bè", counts.requests ? `${socialPaths.friends}/loi-moi` : socialPaths.friends, counts.requests, "lời mời đang chờ"],
    ["chat", "Tin nhắn", ROUTES.messages, counts.messages, "cuộc trò chuyện chưa đọc"],
  ];
  return rows.map(([icon, label, to, n, what]) => (
    <a key={label} href={"#" + to} onClick={onClose} className={className}>
      <Icon n={icon} className="size-5 text-slate-500" />{label}
      {n > 0 && <span className="ml-auto rounded-full bg-red-600 px-2 text-xs font-bold text-white">{n}<span className="sr-only"> {what}</span></span>}
    </a>
  ));
}
