import type { User } from "@/lib/api";
import { commit, db, now } from "../mocks/store";
import type { CommunityUser, Db, Role } from "../types";

export const idFor = (accountId: number) => `u${accountId}`;
const roleOf = (role: string): Role => (role === "ADMIN" ? "admin" : role === "TEACHER" ? "teacher" : "student");

/** The preview's record of a real member: same person, same name, no second sign-up. */
function keep(id: string, name: string, role: Role): CommunityUser {
  const found = db().users.find((u) => u.id === id);
  if (found && found.name === name && found.role === role) return found;
  return commit((d) => {
    let u = d.users.find((x) => x.id === id);
    if (!u) {
      u = { id, name, role, grade: null, communityBio: "", joinedAt: now() };
      d.users.push(u);
    }
    u.name = name;
    u.role = role;
    return u;
  });
}

export const ensureMember = (account: User) => keep(idFor(account.id), account.name, roleOf(account.role));
/** Another real member the signed-in one is looking at. */
export const ensureOther = (other: { id: number; name: string; role: Role }) => keep(idFor(other.id), other.name, other.role);

export const member = (d: Db, id: string) => d.users.find((u) => u.id === id);
