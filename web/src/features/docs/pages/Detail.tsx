import { useEffect, useState } from "react";
import { Card, Chip, Crumbs, Icon, Page } from "@/components/common";
import { api, ApiError } from "@/lib/api";
import { useSaved } from "@/lib/saved";
import { ROUTES } from "@/routes/routeConfig";
import { countView, fmtDate, fmtSize, getDoc, relatedDocs, type LibraryDoc } from "../api";
import PdfViewer from "../components/PdfViewer";
import Heart from "../components/SaveHeart";

const counted = new Set<number>(); // one view per document while the tab is open
const action = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold";
const num = (n: number) => n.toLocaleString("vi-VN");

export default function Detail({ id }: { id: number }) {
  const [doc, setDoc] = useState<LibraryDoc | null>(null);
  const [related, setRelated] = useState<LibraryDoc[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pages, setPages] = useState(0);
  const [copied, setCopied] = useState(false);
  const { isSaved, toggle } = useSaved();

  useEffect(() => {
    let active = true;
    getDoc(id)
      .then((d) => {
        if (!active) return;
        setDoc(d);
        if (!counted.has(id)) { counted.add(id); countView(id).catch(() => counted.delete(id)); }
      })
      .catch((e) => { if (active) setError(e instanceof ApiError && e.status === 404 ? "Tài liệu này không còn trong kho." : "Không tải được tài liệu."); });
    relatedDocs(id).then((r) => { if (active) setRelated(r); }).catch(() => {});
    return () => { active = false; };
  }, [id]);

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: doc?.title, url: location.href });
      else { await navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 2500); }
    } catch { /* the reader closed the share sheet */ }
  };

  if (!doc) {
    return (
      <Page title="Tài liệu">
        <Card className="p-10 text-center text-slate-500">
          <p>{error ?? "Đang tải tài liệu…"}</p>
          {error && <a href={`#${ROUTES.docs}`} className="mt-3 inline-flex min-h-11 items-center font-bold text-indigo-brand">Về kho tài liệu</a>}
        </Card>
      </Page>
    );
  }

  const saved = isSaved("documents", doc.id);
  const crumbs: [string, string?][] = [["Trang chủ", "#/"], ["Kho tài liệu", `#${ROUTES.docs}`]];
  if (doc.subject) crumbs.push([doc.subject, `#${ROUTES.docs}`]);
  crumbs.push([doc.title]);

  return (
    <Page title={doc.title}>
      <Crumbs items={crumbs} />
      <Card as="section" className="!rounded-2xl p-4 md:p-5 lg:flex lg:items-center lg:justify-between lg:gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-1.5">
            {doc.subject && <Chip tone="indigo">Môn {doc.subject}</Chip>}
            {doc.grade && <Chip>Lớp {doc.grade}</Chip>}
            <Chip tone="coral">PDF ({fmtSize(doc.fileSize)})</Chip>
          </div>
          <h1 className="mt-2 text-xl leading-snug [overflow-wrap:anywhere] md:text-2xl">{doc.title}</h1>
          {doc.description && <p className="mt-1 text-sm text-slate-600">{doc.description}</p>}
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
            {pages > 0 && <li className="flex items-center gap-1.5"><Icon n="file" className="size-4 text-indigo-brand" />{pages} trang</li>}
            <li className="flex items-center gap-1.5"><Icon n="cal" className="size-4 text-indigo-brand" />Ngày {fmtDate(doc.createdAt)}</li>
            {doc.views !== undefined && <li className="flex items-center gap-1.5"><Icon n="eye" className="size-4 text-indigo-brand" />{num(doc.views)} lượt xem</li>}
            <li className="flex items-center gap-1.5"><Icon n="down" className="size-4 text-indigo-brand" />{num(doc.downloads)} lượt tải xuống</li>
          </ul>
        </div>
        <div className="mt-4 flex shrink-0 flex-wrap gap-2 lg:mt-0">
          <a href={api.documents.downloadUrl(doc.id)} className={`${action} grow border-indigo-brand bg-indigo-brand text-white hover:bg-indigo-700`}>
            <Icon n="down" className="size-4" />Tải xuống PDF
          </a>
          <button type="button" onClick={() => void toggle("documents", doc.id)} aria-pressed={saved} className={`${action} grow border-line bg-white ${saved ? "text-red-500" : "hover:bg-slate-50"}`}>
            <Heart on={saved} className="size-4" />{saved ? "Đã lưu" : "Lưu yêu thích"}
          </button>
          <button type="button" onClick={() => void share()} className={`${action} grow border-line bg-white hover:bg-slate-50`} aria-live="polite">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M18 8a3 3 0 1 0-3-3 3 3 0 0 0 3 3zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4" /></svg>
            {copied ? "Đã chép liên kết" : "Chia sẻ"}
          </button>
        </div>
      </Card>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <PdfViewer url={api.documents.previewUrl(doc.id)} downloadUrl={api.documents.downloadUrl(doc.id)} title={doc.title} onPages={setPages} />
        <div className="space-y-4">
          {related.length > 0 && (
            <Card as="aside" className="!rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base"><Icon n="file" className="size-5 text-indigo-brand" />Tài liệu liên quan</h2>
                <a href={`#${ROUTES.docs}`} className="inline-flex min-h-11 items-center text-xs font-bold text-indigo-brand">Xem tất cả</a>
              </div>
              <ul className="space-y-1">
                {related.map((r) => (
                  <li key={r.id}>
                    <a href={`#${ROUTES.docs}/${r.id}`} className="flex gap-3 rounded-xl p-2 hover:bg-slate-50">
                      <span className="grid h-12 w-10 shrink-0 place-items-center rounded-lg border border-red-200 bg-red-50 text-[10px] font-extrabold text-red-600">PDF</span>
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-sm font-semibold">{r.title}</span>
                        <span className="text-xs text-slate-500">{fmtSize(r.fileSize)} • {num(r.downloads)} lượt tải</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {!!doc.tags?.length && (
            <Card as="aside" className="!rounded-2xl p-4">
              <h2 className="mb-3 flex items-center gap-2 text-base"><Icon n="bookmark" className="size-5 text-indigo-brand" />Từ khóa liên quan</h2>
              <ul className="flex flex-wrap gap-2">
                {doc.tags.map((t) => <li key={t} className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-slate-700">{t}</li>)}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </Page>
  );
}
