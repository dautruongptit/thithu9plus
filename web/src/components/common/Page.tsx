import { useEffect, type ReactNode } from "react";

export function Page({ children, title }: { children: ReactNode; title: string }) {
  useEffect(() => { document.title = title + " | LuyenThi24"; window.scrollTo(0, 0); }, [title]);
  return <main className="mx-auto w-full max-w-[1320px] px-4 py-6 md:px-8 md:py-10">{children}</main>;
}
