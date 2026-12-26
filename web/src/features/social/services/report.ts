import { community } from "@/features/community/api";

/** Real members are reported to the server; there is nobody to report a sample member to. */
export function reportMember(id: string, reason: string, description: string): Promise<void> {
  const real = /^u(\d+)$/.exec(id)?.[1];
  return real ? community.report("user", Number(real), reason, description) : Promise.resolve();
}
