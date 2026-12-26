import { type ReactNode } from "react";

export function Card({ children, className = "", as: T = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "article" | "aside" }) {
  return <T className={`min-w-0 rounded-xl border border-transparent bg-white ${className}`}>{children}</T>;
}
