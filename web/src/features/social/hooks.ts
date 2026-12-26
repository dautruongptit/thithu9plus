import { useEffect, useRef, useState } from "react";
import { messageOf } from "@/features/community/api";

/**
 * Something from the server, asked for again every `every` milliseconds while the page is in view.
 * What is on screen stays there while a newer answer is on its way.
 */
export function useData<T>(key: string, fetch: () => Promise<T>, every = 0) {
  const [state, setState] = useState<{ key: string; data: T | null; error: string | null }>({ key, data: null, error: null });
  const live = useRef(key);
  const latest = useRef(fetch);
  const asked = useRef(0);
  const waiting = useRef(0);
  live.current = key;
  latest.current = fetch;

  // only the answer to the newest question counts
  const reload = () => {
    const turn = ++asked.current;
    const forKey = live.current;
    const current = () => turn === asked.current && forKey === live.current;
    waiting.current++;
    return latest.current()
      .then((data) => { if (current()) setState({ key: forKey, data, error: null }); })
      .catch((e) => { if (current()) setState((s) => ({ key: forKey, data: s.key === forKey ? s.data : null, error: messageOf(e) })); })
      .finally(() => { waiting.current--; });
  };

  useEffect(() => {
    void reload();
    if (!every) return;
    const timer = setInterval(() => { if (!document.hidden && !waiting.current) void reload(); }, every);
    return () => clearInterval(timer);
  }, [key, every]);

  const current = state.key === key ? state : { data: null, error: null };
  return { data: current.data, error: current.error, reload };
}
