import { Empty } from "@/features/community/components/ui";
import { ROUTES } from "@/routes/routeConfig";
import Gate from "./components/Gate";
import BlockedPage from "./pages/BlockedPage";
import FriendsPage from "./pages/FriendsPage";
import MessagesPage from "./pages/MessagesPage";
import MockMemberPage from "./pages/MockMemberPage";
import PrivacyPage from "./pages/PrivacyPage";
import { socialPaths } from "./paths";

/** The addresses of the preview. Loaded only when one is opened, and only with the preview on. */
export default function SocialRoutes({ route }: { route: string }) {
  const [path, query] = route.split("?");
  if (path === socialPaths.privacy) return <PrivacyPage />;
  if (path === socialPaths.blocked) return <BlockedPage />;
  if (path === ROUTES.messages || path.startsWith(ROUTES.messages + "/")) return <MessagesPage id={path.slice(ROUTES.messages.length + 1) || null} />;
  if (path === socialPaths.friends || path.startsWith(socialPaths.friends + "/")) {
    const tab = path.slice(socialPaths.friends.length + 1);
    return <FriendsPage tab={tab === "loi-moi" ? "requests" : tab === "goi-y" ? "suggestions" : "friends"} ownerId={new URLSearchParams(query).get("u")} />;
  }
  if (path.startsWith(ROUTES.qa + "/thanh-vien/")) return <MockMemberPage id={path.slice(ROUTES.qa.length + "/thanh-vien/".length)} />;
  return <Gate title="Không tìm thấy" open>{() => <Empty ask>Không có trang này.</Empty>}</Gate>;
}
