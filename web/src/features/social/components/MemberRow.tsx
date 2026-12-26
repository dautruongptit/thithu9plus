import { type ReactNode } from "react";
import { Card } from "@/components/common";
import { Avatar } from "@/features/community/components/MemberLine";
import { ROLE_NAME } from "@/features/community/config";
import { paths } from "@/features/community/hooks";
import type { Member } from "@/features/community/types";

/** One member in a list, with whatever can be done about them on the right. */
export default function MemberRow({ member, note, children }: { member: Member; note?: ReactNode; children?: ReactNode }) {
  return (
    <Card className="flex flex-wrap items-center gap-3 p-3">
      <Avatar user={member} className="size-11 text-sm" />
      <div className="min-w-0 flex-1 basis-40">
        <a href={"#" + paths.user(member.id)} className="block text-sm font-bold [overflow-wrap:anywhere] hover:text-indigo-brand">{member.name}</a>
        <p className="text-xs text-slate-500">{ROLE_NAME[member.role]}</p>
        {note && <p className="text-xs text-slate-500">{note}</p>}
      </div>
      {children && <div className="ml-auto flex flex-wrap justify-end gap-2">{children}</div>}
    </Card>
  );
}
