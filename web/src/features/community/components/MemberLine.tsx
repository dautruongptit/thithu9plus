import { Avatar as Face } from "@/components/common";
import { useAvatar } from "@/lib/avatar";
import { useAuth } from "@/lib/auth";
import { avatarUrl } from "../api";

type Person = { id: number; name: string; hasAvatar?: boolean };

export function Avatar({ user, className }: { user: Person | undefined; className?: string }) {
  const { user: account } = useAuth();
  const own = !!account && !!user && user.id === account.id;
  const image = useAvatar(own ? account!.id : undefined);
  const other = user?.hasAvatar ? avatarUrl(user.id) : null;
  return <Face name={user?.name ?? "?"} image={own ? image : other} className={className} />;
}
