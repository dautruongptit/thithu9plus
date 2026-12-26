import { Avatar as Face } from "@/components/common";
import { keptAvatar, useAvatar } from "@/lib/avatar";
import { useAuth } from "@/lib/auth";
import { avatarUrl } from "../api";

/** A member of the community, or of the social preview whose ids look like "u12" and "m3". */
type Person = { id: number | string; name: string; hasAvatar?: boolean };

export function Avatar({ user, className }: { user: Person | undefined; className?: string }) {
  const { user: account } = useAuth();
  const own = !!account && !!user && (user.id === account.id || user.id === `u${account.id}`);
  const image = useAvatar(own ? account!.id : undefined);
  const number = user ? Number(String(user.id).replace(/^u/, "")) : NaN;
  // otherwise the server's picture, or the one the preview kept in this browser
  const other = !user || Number.isNaN(number) ? null : user.hasAvatar ? avatarUrl(number) : typeof user.id === "string" ? keptAvatar(number) : null;
  return <Face name={user?.name ?? "?"} image={own ? image : other} className={className} />;
}
