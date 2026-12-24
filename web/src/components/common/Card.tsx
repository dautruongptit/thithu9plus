import { type ReactNode } from "react";

export function Card({ children, className = "", as: T = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "article" | "aside" }) {
  return <T className={`rounded-3xl border border-line bg-white ${className}`}>{children}</T>;
}
