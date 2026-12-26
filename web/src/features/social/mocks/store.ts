import { useEffect, useSyncExternalStore } from "react";
import { SOCIAL_KEY } from "../config";
import type { Db } from "../types";
import socialSeed from "./seed";
import users from "./users";

/** The only place that touches the preview's localStorage. Services read db() and write through commit(). */
const VERSION = 1;
let current: Db | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const ARRAYS = ["users", "notifications", "follows", "blocks", "friendships", "conversations", "conversationSettings", "messages"] as const;

function parse(raw: string | null): Db | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Db;
    const ok = d?.version === VERSION && ARRAYS.every((k) => Array.isArray(d[k])) && !!d.privacy;
    return ok ? d : null;
  } catch {
    return null;
  }
}

const read = () => { try { return localStorage.getItem(SOCIAL_KEY); } catch { return null; } };
const keep = (d: Db) => { try { localStorage.setItem(SOCIAL_KEY, JSON.stringify(d)); } catch { /* private mode: kept until reload */ } };

function seeded(): Db {
  const d: Db = {
    version: VERSION, users: structuredClone(users), notifications: [], ...socialSeed(),
    blocks: [], privacy: {}, conversations: [], conversationSettings: [], messages: [],
  };
  keep(d);
  return d;
}

export async function load(): Promise<Db> {
  if (!current) {
    current = parse(read()) ?? seeded();
    emit();
  }
  return current;
}

export function db(): Db {
  if (!current) throw new Error("Dữ liệu chưa tải xong.");
  return current;
}

/** Applies a change to a copy, stores it, then shows it. Nothing changes if storing fails. */
export function commit<T>(change: (draft: Db) => T): T {
  const draft = structuredClone(db());
  const result = change(draft);
  try {
    localStorage.setItem(SOCIAL_KEY, JSON.stringify(draft));
  } catch (e) {
    if (e instanceof DOMException && e.name === "QuotaExceededError") throw new Error("Bộ nhớ trình duyệt đã đầy. Hãy bỏ bớt ảnh.");
  }
  current = draft;
  emit();
  return result;
}

addEventListener("storage", (e) => {
  if (e.key !== SOCIAL_KEY) return;
  const next = parse(e.newValue);
  if (next) { current = next; emit(); }
});

/** The whole preview database, or null while it loads. */
export function useDb(): Db | null {
  const snapshot = useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => current);
  useEffect(() => { if (!snapshot) load().catch(() => {}); }, [snapshot]);
  return snapshot;
}

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const now = () => new Date().toISOString();
