import { Icon } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { social } from "../api";
import { plain, type Run } from "./buttons";

export default function MessageButton({ userId, run }: { userId: number; run: Run }) {
  const open = () => void run(async () => {
    const { id } = await social.open(userId);
    location.hash = `${ROUTES.messages}/${id}`;
  });
  return <button type="button" onClick={open} className={plain}><Icon n="chat" className="size-3.5" />Nhắn tin</button>;
}
