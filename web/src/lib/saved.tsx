// The signed-in student's bookmarks (documents and schools), kept on the server.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, api, type SavedItems } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/routes/routeConfig";

type Kind = keyof SavedItems;
type SavedState = {
  /** Null while signed out, loading, or when the list could not be loaded. */
  items: SavedItems | null;
  isSaved: (kind: Kind, key: number | string) => boolean;
  /** Shows at once and is undone if the server refuses. Signed out: goes to the sign-in page. */
  toggle: (kind: Kind, key: number | string) => Promise<void>;
};

const SavedContext = createContext<SavedState | null>(null);

const put = (items: SavedItems, kind: Kind, key: number | string, on: boolean): SavedItems => {
  const rest = (items[kind] as (number | string)[]).filter((x) => x !== key);
  return { ...items, [kind]: on ? [key, ...rest] : rest };
};

export function SavedProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<SavedItems | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(new Set<string>());

  useEffect(() => {
    setItems(null);
    setError(null);
    if (!user) return;
    let active = true;
    api.saved.list().then((d) => { if (active) setItems(d); }).catch(() => { /* toggle() tries again */ });
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    if (!error) return;
    const id = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(id);
  }, [error]);

  const isSaved = (kind: Kind, key: number | string) => (items?.[kind] as (number | string)[] | undefined)?.includes(key) ?? false;

  const toggle = async (kind: Kind, key: number | string) => {
    if (!user) {
      location.hash = ROUTES.login;
      return;
    }
    const id = `${kind}/${key}`;
    if (busy.current.has(id)) return; // a second click before the server answered
    busy.current.add(id);
    setError(null);
    let on: boolean | null = null;
    try {
      const list = items ?? (await api.saved.list());
      on = !(list[kind] as (number | string)[]).includes(key);
      setItems((now) => put(now ?? list, kind, key, on!));
      await api.saved.set(kind, key, on);
    } catch (e) {
      if (on !== null) setItems((now) => now && put(now, kind, key, !on));
      setError(e instanceof ApiError && e.status === 400 ? e.message
        : e instanceof ApiError && e.status === 401 ? "Phiên đăng nhập đã hết. Hãy đăng nhập lại."
        : "Chưa lưu được. Kiểm tra mạng rồi thử lại.");
    } finally {
      busy.current.delete(id);
    }
  };

  return (
    <SavedContext.Provider value={{ items, isSaved, toggle }}>
      {children}
      {error && <p role="alert" className="fixed inset-x-4 bottom-24 z-[70] mx-auto max-w-sm rounded-2xl bg-ink px-4 py-3 text-center text-sm font-bold text-white shadow-xl">{error}</p>}
    </SavedContext.Provider>
  );
}

export function useSaved(): SavedState {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error("useSaved must be used within <SavedProvider>");
  return ctx;
}
