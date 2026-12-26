import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/routes/routeConfig";
import { messageOf } from "./api";
import { CONFIG } from "./config";
import type { Listing, Member, Role } from "./types";

const roleOf = (role: string): Role => (role === "ADMIN" ? "admin" : role === "TEACHER" ? "teacher" : "student");

/** The signed-in account as the community shows it, or null for a visitor. */
export function useMe(): Member | null {
  const { user } = useAuth();
  return user ? { id: user.id, name: user.name, role: roleOf(user.role), hasAvatar: false } : null;
}

/** Hash paths of the module. */
export const paths = {
  home: ROUTES.qa,
  ask: `${ROUTES.qa}/dat-cau-hoi`,
  question: (id: number | string) => `${ROUTES.qa}/cau-hoi/${id}`,
  edit: (id: number | string) => `${ROUTES.qa}/cau-hoi/${id}/sua`,
  user: (id: number | string) => `${ROUTES.qa}/thanh-vien/${id}`,
  mine: `${ROUTES.qa}/cau-hoi-cua-toi`,
  answers: `${ROUTES.qa}/tra-loi-cua-toi`,
  saved: `${ROUTES.qa}/da-luu`,
  followers: `${ROUTES.qa}/nguoi-theo-doi`,
  followingMembers: `${ROUTES.qa}/dang-theo-doi-thanh-vien`,
  friends: `${ROUTES.qa}/ban-be`,
  friendRequests: `${ROUTES.qa}/ban-be/loi-moi`,
  suggestions: `${ROUTES.qa}/ban-be/goi-y`,
  notifications: `${ROUTES.qa}/thong-bao`,
  moderation: `${ROUTES.qa}/kiem-duyet`,
};

export { signInThenReturn } from "@/lib/returnPath";

/** A short success or error message that goes away on its own. */
export function useToast() {
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  /** Runs a call, plain or asynchronous; shows its error instead of throwing. */
  function run(action: () => Promise<unknown>, done?: string): Promise<boolean>;
  function run(action: () => void, done?: string): boolean;
  function run(action: () => unknown, done?: string): boolean | Promise<boolean> {
    const ok = () => { if (done) setToast({ ok: true, text: done }); return true; };
    const failed = (e: unknown) => { setToast({ ok: false, text: messageOf(e) }); return false; };
    try {
      const result = action();
      return result instanceof Promise ? result.then(ok, failed) : ok();
    } catch (e) {
      return failed(e);
    }
  }
  return { toast, run };
}
export type Run = ReturnType<typeof useToast>["run"];

// lists kept while moving between a post and the list it was opened from
const kept = new Map<string, { items: unknown[]; total: number }>();

/**
 * A list the server hands out a page at a time. `key` names what is listed (and for whom); a new key
 * starts over. With `keep`, coming back shows the list as it was, then refreshes it.
 */
export function useFeed<T extends { id: number }>(key: string, fetch: (page: number, size: number) => Promise<Listing<T>>, keep = false) {
  const size = CONFIG.pageSize;
  const from = (k: string) => ({ key: k, items: (kept.get(k)?.items ?? null) as T[] | null, total: kept.get(k)?.total ?? 0, error: null as string | null });
  const [state, setState] = useState(() => from(key));
  const live = useRef(key);
  const busy = useRef(false);
  live.current = key;

  const load = () => {
    const shown = from(key).items?.length ?? 0;
    busy.current = true;
    fetch(0, Math.min(Math.max(size, shown), 100))
      .then((r) => { if (live.current === key) setState({ key, items: r.items, total: r.total, error: null }); })
      .catch((e) => { if (live.current === key) setState((s) => ({ ...s, error: messageOf(e) })); })
      .finally(() => { busy.current = false; });
  };
  useEffect(() => { setState(from(key)); load(); }, [key]);
  useEffect(() => { if (keep && state.items) kept.set(state.key, { items: state.items, total: state.total }); }, [state]);

  const current = state.key === key ? state : from(key);
  const change = (make: (items: T[]) => T[], count = 0) => setState((s) => (s.items ? { ...s, items: make(s.items), total: s.total + count } : s));
  return {
    items: current.items,
    total: current.total,
    error: current.error,
    hasMore: !!current.items && current.items.length < current.total,
    retry: load,
    more: () => {
      const items = current.items;
      if (busy.current || !items || items.length >= current.total) return;
      busy.current = true;
      fetch(Math.floor(items.length / size), size)
        .then((r) => {
          if (live.current !== key) return;
          setState((s) => {
            const have = new Set(s.items?.map((x) => x.id));
            const fresh = r.items.filter((x) => !have.has(x.id));
            const next = [...(s.items ?? []), ...fresh];
            // nothing new: stop asking
            return { ...s, items: next, total: fresh.length ? r.total : next.length, error: null };
          });
        })
        .catch((e) => { if (live.current === key) setState((s) => ({ ...s, error: messageOf(e) })); })
        .finally(() => { busy.current = false; });
    },
    patch: (id: number, values: Partial<T>) => change((items) => items.map((x) => (x.id === id ? { ...x, ...values } : x))),
    remove: (id: number) => change((items) => items.filter((x) => x.id !== id), -1),
    add: (item: T) => change((items) => [item, ...items.filter((x) => x.id !== item.id)], 1),
  };
}
