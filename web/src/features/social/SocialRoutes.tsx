import Shell, { Empty } from "@/features/community/components/ui";
import { ROUTES } from "@/routes/routeConfig";
import BlockedPage from "./pages/BlockedPage";
import FriendsPage from "./pages/FriendsPage";
import MessagesPage from "./pages/MessagesPage";
import PrivacyPage from "./pages/PrivacyPage";
import { socialPaths } from "./paths";

const TABS = { "loi-moi": "requests", "goi-y": "suggestions", tim: "find" } as const;

/** Friends, messages and privacy. Every address here is for signed-in members. */
export default function SocialRoutes({ route }: { route: string }) {
  const [path, query] = route.split("?");
  if (path === socialPaths.privacy) return <PrivacyPage />;
  if (path === socialPaths.blocked) return <BlockedPage />;
  if (path === ROUTES.messages || path.startsWith(ROUTES.messages + "/")) return <MessagesPage id={Number(path.slice(ROUTES.messages.length + 1)) || null} />;
  if (path === socialPaths.friends || path.startsWith(socialPaths.friends + "/")) {
    const tab = path.slice(socialPaths.friends.length + 1) as keyof typeof TABS;
    return <FriendsPage tab={TABS[tab] ?? "friends"} ownerId={Number(new URLSearchParams(query).get("u")) || null} />;
  }
  return <Shell title="Không tìm thấy"><Empty ask>Không có trang này.</Empty></Shell>;
}
