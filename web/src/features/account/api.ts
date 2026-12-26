import { request } from "@/lib/api";

/** Optional details; name and email belong to /auth/me. */
export type Profile = { phone: string | null; birthDay: string | null; birthYear: number | null; language: string | null };

export const profileApi = {
  get: () => request<Profile>("/auth/profile"),
  save: (b: Profile) => request<Profile>("/auth/profile", { method: "PUT", body: b }),
};
