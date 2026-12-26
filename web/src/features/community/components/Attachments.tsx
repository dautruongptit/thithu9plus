import { Icon } from "@/components/common";
import { download, retryImage } from "../api";
import type { Attachment } from "../types";
import { isImage, sizeText } from "./files";

/** Files that are not already shown inside the text. */
export default function Attachments({ files, content }: { files: Attachment[]; content: string }) {
  const rest = files.filter((f) => !content.includes(`(att:${f.id})`));
  if (!rest.length) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {rest.map((f) => (
        <li key={f.id}>
          {isImage(f)
            ? <img src={f.url} alt={f.name} loading="lazy" onError={retryImage} className="max-h-72 max-w-full rounded-lg border border-line" />
            : <a href={f.url} download={f.name} onClick={(e) => download(e, f)} className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm hover:bg-slate-50"><Icon n="down" className="size-4" /><span className="max-w-60 truncate">{f.name}</span><span className="text-xs text-slate-500">{sizeText(f.size)}</span></a>}
        </li>
      ))}
    </ul>
  );
}
