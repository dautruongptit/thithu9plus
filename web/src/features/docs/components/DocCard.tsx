import { Card, Chip, Icon } from "@/components/common";
import { api } from "@/lib/api";
import { useSaved } from "@/lib/saved";
import { ROUTES } from "@/routes/routeConfig";
import { fmtCount, fmtSize, type LibraryDoc } from "../api";
import PdfThumb from "./PdfThumb";
import Heart from "./SaveHeart";

export default function DocCard({ doc, row }: { doc: LibraryDoc; row: boolean }) {
  const { isSaved, toggle } = useSaved();
  const saved = isSaved("documents", doc.id);
  const href = `#${ROUTES.docs}/${doc.id}`;

  return (
    <Card as="article" className={`relative flex overflow-hidden !rounded-2xl transition hover:border-indigo-brand ${row ? "flex-col sm:flex-row" : "flex-col"}`}>
      <a href={href} tabIndex={-1} aria-hidden="true"
        className={`relative block shrink-0 overflow-hidden bg-slate-50 ${row ? "aspect-[2.25/1] sm:aspect-auto sm:w-60" : "aspect-[2.25/1]"}`}>
        <PdfThumb url={api.documents.previewUrl(doc.id)} fallback={
          <div className="grid size-full place-items-center p-4 text-center text-sm font-bold text-indigo-800">{doc.topic ?? "Tài liệu PDF"}</div>
        } />
        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-red-600 shadow">
          <Icon n="file" className="size-3.5" />PDF
        </span>
      </a>
      <button type="button" onClick={() => void toggle("documents", doc.id)} aria-pressed={saved} aria-label={`Lưu tài liệu ${doc.title}`} title="Lưu yêu thích"
        className={`absolute top-2 grid size-11 place-items-center rounded-full bg-white shadow lg:size-9 ${row ? "right-2" : "right-2.5"} ${saved ? "text-red-500" : "text-slate-600 hover:text-red-500"}`}>
        <Heart on={saved} />
      </button>

      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className={`flex flex-wrap gap-1.5 ${row ? "sm:pr-10" : ""}`}>
          {doc.subject && <Chip tone="indigo">{doc.subject}</Chip>}
          {doc.grade && <Chip>Lớp {doc.grade}</Chip>}
          {doc.type && <Chip tone="mint">{doc.type}</Chip>}
        </div>
        <h2 className="mt-2 text-base leading-snug [overflow-wrap:anywhere]">
          <a href={href} className="line-clamp-2 hover:text-indigo-brand max-lg:min-h-11">{doc.title}</a>
        </h2>
        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1"><Icon n="file" className="size-3.5" />{fmtSize(doc.fileSize)}</span>
            {doc.views !== undefined && <span className="inline-flex items-center gap-1"><Icon n="eye" className="size-3.5" />{fmtCount(doc.views)}<span className="sr-only"> lượt xem</span></span>}
            <span className="inline-flex items-center gap-1"><Icon n="down" className="size-3.5" />{fmtCount(doc.downloads)}<span className="sr-only"> lượt tải</span></span>
            <a href={api.documents.downloadUrl(doc.id)} aria-label={`Tải về ${doc.title}`}
              className="ml-auto inline-flex min-h-11 items-center gap-1 text-sm font-bold text-indigo-brand hover:underline lg:min-h-8">
              Tải về<Icon n="down" className="size-4" />
            </a>
          </div>
        </div>
      </div>
    </Card>
  );
}
