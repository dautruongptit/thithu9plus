import { Card, Chip, Icon } from "@/components/common";
import { api } from "@/lib/api";
import { useSaved } from "@/lib/saved";
import { ROUTES } from "@/routes/routeConfig";
import { fmtCount, fmtSize, type LibraryDoc } from "../api";
import FileIcon from "./FileIcon";
import PdfThumb from "./PdfThumb";
import Heart from "./SaveHeart";

/** Size, views and downloads. The file itself is downloaded from the document's own page. */
function Stats({ doc, className = "" }: { doc: LibraryDoc; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 ${className}`}>
      <span><span className="sr-only">Dung lượng </span>{fmtSize(doc.fileSize)}</span>
      {doc.views !== undefined && <span className="inline-flex items-center gap-1" title="Lượt xem"><Icon n="eye" className="size-3.5" />{fmtCount(doc.views)}<span className="sr-only"> lượt xem</span></span>}
      <span className="inline-flex items-center gap-1" title="Lượt tải"><Icon n="down" className="size-3.5" />{fmtCount(doc.downloads)}<span className="sr-only"> lượt tải</span></span>
    </div>
  );
}

export default function DocCard({ doc, row }: { doc: LibraryDoc; row: boolean }) {
  const { isSaved, toggle } = useSaved();
  const saved = isSaved("documents", doc.id);
  const href = `#${ROUTES.docs}/${doc.id}`;
  const save = (className: string) => (
    <button type="button" onClick={() => void toggle("documents", doc.id)} aria-pressed={saved} aria-label={`Lưu tài liệu ${doc.title}`} title="Lưu yêu thích"
      className={`grid size-11 shrink-0 place-items-center rounded-full bg-white lg:size-9 ${saved ? "text-red-500" : "text-slate-600 hover:text-red-500"} ${className}`}>
      <Heart on={saved} />
    </button>
  );

  if (row) {
    return (
      <Card as="article" className="flex items-start gap-3 p-3 transition hover:border-indigo-brand">
        <FileIcon type={doc.contentType} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base leading-snug [overflow-wrap:anywhere]">
            <a href={href} title={doc.title} className="line-clamp-2 hover:text-indigo-brand max-lg:min-h-11">{doc.title}</a>
          </h2>
          <Stats doc={doc} className="mt-1" />
        </div>
        {save("")}
      </Card>
    );
  }

  return (
    <Card as="article" className="relative flex flex-row overflow-hidden transition hover:border-indigo-brand sm:flex-col">
      <a href={href} tabIndex={-1} aria-hidden="true"
        className="relative block w-24 shrink-0 overflow-hidden border-r border-line bg-slate-50 max-sm:[&_div]:text-xs sm:aspect-[2.25/1] sm:w-auto sm:border-r-0 tiny:hidden lg:aspect-auto lg:h-[min(140px,calc(50dvh-396px))] short:h-[calc(50dvh-337px)]">
        <PdfThumb url={api.documents.previewUrl(doc.id)} fallback={
          <div className="grid size-full place-items-center p-4 text-center text-sm font-bold text-indigo-800">{doc.topic ?? "Tài liệu PDF"}</div>
        } />
        <span className="absolute left-1.5 top-1.5 inline-flex sm:left-2.5 sm:top-2.5 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-red-600 shadow">
          <Icon n="file" className="size-3.5" />PDF
        </span>
      </a>
      {save("absolute right-2.5 top-2 shadow")}

      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4 short:px-3 short:py-1.5">
        <h2 className="pr-10 text-base leading-snug [overflow-wrap:anywhere] sm:pr-0 tiny:pr-10">
          <a href={href} title={doc.title} className="line-clamp-2 short:line-clamp-1 hover:text-indigo-brand max-lg:min-h-11">{doc.title}</a>
        </h2>
        <div className="mt-1.5 flex flex-wrap gap-1.5 short:mt-1 short:flex-nowrap short:overflow-hidden short:whitespace-nowrap">
          {doc.subject && <Chip tone="indigo">{doc.subject}</Chip>}
          {doc.grade && <Chip>Lớp {doc.grade}</Chip>}
          {doc.type && <Chip tone="mint">{doc.type}</Chip>}
        </div>
        <div className="mt-auto pt-1 sm:pt-3 short:pt-1">
          <Stats doc={doc} className="border-t border-line pt-2 short:pt-0" />
        </div>
      </div>
    </Card>
  );
}
