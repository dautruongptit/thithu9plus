import { Icon } from "@/components/common";

/** Small file mark the size of the other icons: red for PDF, blue for Word. */
export default function FileIcon({ type, className = "" }: { type?: string | null; className?: string }) {
  const word = /msword|wordprocessing/i.test(type ?? "");
  const label = word ? "Tệp Word" : "Tệp PDF";
  return (
    <span title={label} className={`inline-flex shrink-0 ${word ? "text-blue-600" : "text-red-600"} ${className}`}>
      <Icon n="file" className="size-5" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
