import { useEffect, useState } from "react";
import { Icon } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { social } from "../api";
import { socialPaths } from "../paths";

/** "Bạn bè" and "Tin nhắn" in the account menu, with what is waiting. */
export default function AccountRows({ className, onClose }: { className: string; onClose: () => void }) {
  const [counts, setCounts] = useState({ requests: 0, messages: 0 });
  useEffect(() => {
    let active = true;
    social.counts().then((c) => { if (active) setCounts(c); }).catch(() => {});
    return () => { active = false; };
  }, []);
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
