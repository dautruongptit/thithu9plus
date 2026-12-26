import { useEffect, useSyncExternalStore } from "react";
import { ApiError, request } from "@/lib/api";

/** The signed-in student's picture, shared by the header and the account pages. */
type State = { owner: number | null; image: string | null };
let state: State = { owner: null, image: null };
const listeners = new Set<() => void>();
const publish = (next: State) => { state = next; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

// A server from before pictures: the preview keeps them in this browser. Never in a production build.
const localKey = (userId: number) => `st9_avatar_${userId}`;
export function keptAvatar(userId: number): string | null {
  if (!import.meta.env.DEV) return null;
  try { return localStorage.getItem(localKey(userId)); } catch { return null; }
}
const unsupported = (e: unknown) => e instanceof ApiError && (e.status === 404 || e.status === 405);

export function useAvatar(userId: number | undefined): string | null {
  const current = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (userId === undefined || state.owner === userId) return;
    publish({ owner: userId, image: null });
    request<{ image: string | null }>("/auth/avatar")
      .then((r) => { if (state.owner === userId) publish({ owner: userId, image: r.image }); })
      .catch((e) => { // no picture, or a server without pictures: the initials stay
        if (unsupported(e) && state.owner === userId) publish({ owner: userId, image: keptAvatar(userId) });
      });
  }, [userId]);
  return current.owner === userId ? current.image : null;
}

/** False when the server cannot keep pictures yet and it was kept in this browser instead. */
export async function saveAvatar(userId: number, image: string | null): Promise<boolean> {
  try {
    const r = await request<{ image: string | null }>("/auth/avatar", image ? { method: "PUT", body: { image } } : { method: "DELETE" });
    publish({ owner: userId, image: r.image });
    return true;
  } catch (e) {
    if (!import.meta.env.DEV || !unsupported(e)) throw e;
    if (image) localStorage.setItem(localKey(userId), image);
    else localStorage.removeItem(localKey(userId));
    publish({ owner: userId, image });
    return false;
  }
}

/** A square 256px JPEG cut from the middle of the chosen file; redrawing it also drops the photo's location data. */
export async function shrink(file: File): Promise<string> {
  const picture = await createImageBitmap(file);
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // a transparent PNG would turn black as JPEG
  ctx.fillRect(0, 0, 256, 256);
  ctx.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, 256, 256);
  picture.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}
