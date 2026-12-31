import { useState } from "react";
import { Icon } from "@/components/common";
import { SHORT_NAMES } from "../brand";

/** The school's own emblem from public/logos, or the cap icon when there is none. */
export default function SchoolLogo({ code, className = "size-10" }: { code: string; className?: string }) {
  const [failed, setFailed] = useState("");
  if (!SHORT_NAMES[code] || failed === code) {
    return <span className={`grid shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-brand ${className}`}><Icon n="cap" /></span>;
  }
  return <img src={`/logos/${code}.png`} alt="" onError={() => setFailed(code)} className={`shrink-0 object-contain ${className}`} />;
}
