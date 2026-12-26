import { useEffect, type ReactNode } from "react";
import { Card, btnPrimary } from "@/components/common";
import Shell, { Loading } from "@/features/community/components/ui";
import { signInThenReturn } from "@/features/community/hooks";
import { useAuth } from "@/lib/auth";
import { useDb } from "../mocks/store";
import { ensureMember, idFor, member } from "../services/members";
import type { CommunityUser, Db } from "../types";

/** A page of the preview: title, breadcrumb, loading and (unless open to visitors) the sign-in request. */
export default function Gate({ title, open = false, wide = false, trail, children }:
  { title: string; open?: boolean; wide?: boolean; trail?: [string, string?][]; children: (db: Db, me: CommunityUser | null) => ReactNode }) {
  const { user, loading } = useAuth();
  const db = useDb();
  useEffect(() => { if (db && user) ensureMember(user); }, [db, user?.id, user?.name]);
  const me = db && user ? member(db, idFor(user.id)) ?? null : null;
  return (
    <Shell title={title} wide={wide} trail={trail}>
      {loading || !db || (user && !me) ? <Loading />
        : !me && !open ? (
          <Card className="mx-auto mt-6 max-w-md p-6 text-center">
            <p className="text-sm text-slate-600">Hãy đăng nhập để xem {title.toLowerCase()}.</p>
            <button type="button" onClick={() => signInThenReturn()} className={btnPrimary + " mt-4 w-full"}>Đăng nhập</button>
          </Card>
        ) : children(db, me)}
    </Shell>
  );
}
