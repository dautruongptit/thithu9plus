import { useEffect, useState } from "react";

export function useCountdown(seconds: number) {
  const [s, set] = useState(seconds);
  useEffect(() => {
    const id = setInterval(() => set((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  return s;
}
