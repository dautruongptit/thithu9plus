import { useEffect, useRef, useState, type Ref } from "react";

/** How much of a list already here to show: `step` more each time its end comes near the screen. */
export function useAutoMore(total: number, step: number, start = step) {
  const [shown, setShown] = useState(start);
  const end = useRef<HTMLParagraphElement>(null);
  // watched again after every step, so a tall screen keeps filling until the end is out of sight
  useEffect(() => {
    const mark = end.current;
    if (!mark || shown >= total) return;
    const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setShown((n) => n + step); }, { rootMargin: "300px" });
    watch.observe(mark);
    return () => watch.disconnect();
  }, [shown, total, step]);
  return { shown, setShown, end };
}

/** The same for a list the server pages: `more` is asked whenever the mark comes near the screen. */
export function useMoreFromServer(hasMore: boolean, count: number, more: () => void) {
  const end = useRef<HTMLParagraphElement>(null);
  const ask = useRef(more);
  ask.current = more;
  useEffect(() => {
    const mark = end.current;
    if (!mark || !hasMore) return;
    const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) ask.current(); }, { rootMargin: "300px" });
    watch.observe(mark);
    return () => watch.disconnect();
  }, [hasMore, count]);
  return end;
}

/** The end of what is shown so far; render it while there is more. */
export default function MoreMark({ ref }: { ref: Ref<HTMLParagraphElement> }) {
  return <p ref={ref} className="py-4 text-center text-xs text-slate-500">Đang tải thêm…</p>;
}
