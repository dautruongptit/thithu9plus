import { ROUTES } from "@/routes/routeConfig";
import Detail from "./Detail";
import Library from "./Library";

/** #/tai-lieu is the library, #/tai-lieu/<id> one document. The router remounts this when the address changes. */
export default function DocsPage() {
  const id = location.hash.split("?")[0].slice(`#${ROUTES.docs}/`.length);
  return location.hash.startsWith(`#${ROUTES.docs}/`) && /^\d+$/.test(id) ? <Detail id={Number(id)} /> : <Library />;
}
