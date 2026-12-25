import { useEffect, useState } from "react";
import { Card, Chip, Crumbs, Icon, Page } from "@/components/common";
import { api, ApiError, type DocumentItem } from "@/lib/api";
import { useSaved } from "@/lib/saved";
import { DOC_SUBJECTS } from "../subjects";

const fmtCount = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1) + "k" : String(n));

function fmtSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function fmtDate(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString("vi-VN");
}

export default function DocsPage() {
  const [subject, setSubject] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [docs, setDocs] = useState<DocumentItem[] | null>(null); // null = loading
  const [error, setError] = useState<string | null>(null);
  const { items, isSaved, toggle } = useSaved();
  const [savedOnly, setSavedOnly] = useState(false);
  const [fo, setFo] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setDocs(null);
      setError(null);
      api.documents
        .list({ subject: subject ?? undefined, q: q.trim() || undefined })
        .then((d) => { if (active) setDocs(d); })
        .catch((e) => {
          if (!active) return;
          setDocs([]);
          setError(e instanceof ApiError ? e.message : "Không tải được danh sách tài liệu.");
        });
    }, 250); // debounce the search box
    return () => { active = false; clearTimeout(timer); };
  }, [subject, q]);

  const onlySaved = savedOnly && items !== null; // signing out turns the filter off
  const shown = onlySaved ? (docs ?? []).filter((d) => isSaved("documents", d.id)) : docs ?? [];

  const Filters = (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Môn</legend>
        <div className="flex flex-wrap gap-2">
          {DOC_SUBJECTS.map((o) => (
            <button key={o} aria-pressed={subject === o} onClick={() => setSubject(subject === o ? null : o)}
              className={`min-h-11 rounded-full border px-3.5 py-1.5 text-sm font-semibold lg:min-h-9 transition ${subject === o ? "border-indigo-brand bg-indigo-brand text-white" : "border-line bg-white hover:border-indigo-300"}`}>
              {o}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );

  return (
    <Page title="Kho tài liệu PDF">
      <Crumbs items={[["Trang chủ", "#/"], ["Kho tài liệu PDF"]]} />
      <h1 className="text-3xl md:text-5xl">Kho tài liệu PDF</h1>
      <p className="mt-2 text-slate-600">Tổng hợp kiến thức và bài tập có đáp án cho 5 môn thi thử. Tài liệu tự soạn, chưa được giáo viên thẩm định.</p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Tìm tài liệu</span>
          <Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên tài liệu..."
            className="h-11 w-full rounded-xl border border-line bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-indigo-brand focus:bg-white" />
        </label>
        {items && (
          <button type="button" onClick={() => setSavedOnly((v) => !v)} aria-pressed={onlySaved}
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold ${onlySaved ? "border-indigo-brand bg-indigo-50 text-indigo-brand" : "border-line bg-white hover:bg-slate-50"}`}>
            <Icon n="bookmark" className="size-4" fill={onlySaved} />Đã lưu ({items.documents.length})
          </button>
        )}
        <button onClick={() => setFo(!fo)} className="flex items-center justify-center gap-2 min-h-11 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold lg:hidden">
          <Icon n="filter" className="size-4" />Bộ lọc{subject ? " (1)" : ""}
        </button>
      </div>
      {fo && <Card className="mt-3 p-5 lg:hidden">{Filters}</Card>}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <Card as="aside" className="hidden h-fit p-6 lg:sticky lg:top-24 lg:col-span-3 lg:block">
          <h2 className="mb-5 text-lg">Bộ lọc</h2>{Filters}
        </Card>
        <section className="lg:col-span-9" aria-label="Danh sách tài liệu">
          {docs === null ? (
            <Card className="p-10 text-center text-slate-500">Đang tải tài liệu…</Card>
          ) : shown.length === 0 ? (
            <Card className="flex flex-col items-center gap-3 p-12 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="file" /></span>
              <h2 className="text-xl">{onlySaved && !error ? "Chưa có tài liệu đã lưu" : "Chưa có tài liệu nào"}</h2>
              <p className="max-w-sm text-sm text-slate-500">
                {error ? error : onlySaved && !subject && !q.trim() ? "Bấm biểu tượng đánh dấu ở mỗi tài liệu để lưu lại và mở nhanh lần sau." : (subject || q.trim()) ? "Không tìm thấy tài liệu phù hợp với bộ lọc. Thử bỏ bớt điều kiện." : "Kho tài liệu sẽ sớm được cập nhật. Quay lại sau nhé!"}
              </p>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((doc) => (
                <Card as="article" key={doc.id} className="group flex flex-col p-4 transition hover:border-indigo-brand">
                  <div className="relative aspect-[1/1.2] max-sm:aspect-[1.5/1] overflow-hidden rounded-xl border border-line bg-white p-4">
                    <div className="space-y-1.5">
                      <div className="h-2 w-2/3 rounded bg-indigo-brand" />
                      {Array.from({ length: 9 }).map((_, k) => <div key={k} className="h-1 rounded bg-slate-200" style={{ width: `${95 - ((k * 17) % 40)}%` }} />)}
                      <div className="my-2 rounded bg-indigo-50 px-2 py-2 text-center text-[11px] font-bold text-indigo-800">{doc.topic ?? "Tài liệu PDF"}</div>
                      {Array.from({ length: 6 }).map((_, k) => <div key={k} className="h-1 rounded bg-slate-200" style={{ width: `${90 - ((k * 23) % 45)}%` }} />)}
                    </div>
                    <span className="absolute left-3 top-3 rounded bg-coral px-1.5 py-0.5 text-[9px] font-extrabold text-white">PDF</span>
                    {doc.subject && <span className="absolute right-3 top-3"><Chip tone="indigo">{doc.subject}</Chip></span>}
                  </div>
                  <h3 className="mt-4 text-base leading-snug [overflow-wrap:anywhere]">{doc.title}</h3>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                    {doc.topic && <span>{doc.topic}</span>}
                    {doc.createdAt && <span>· {fmtDate(doc.createdAt)}</span>}
                  </p>
                  <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Icon n="down" className="size-4" />{fmtCount(doc.downloads)}</span>
                    <span className="flex items-center gap-1"><Icon n="file" className="size-4" />{fmtSize(doc.fileSize)}</span>
                    <button type="button" onClick={() => void toggle("documents", doc.id)}
                      aria-pressed={isSaved("documents", doc.id)} aria-label={`Lưu tài liệu ${doc.title}`}
                      className={`ml-auto grid size-11 place-items-center rounded-xl border border-line ${isSaved("documents", doc.id) ? "bg-indigo-brand text-white" : "hover:bg-slate-50"}`}>
                      <Icon n="bookmark" className="size-4" fill={isSaved("documents", doc.id)} />
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <a href={api.documents.previewUrl(doc.id)} target="_blank" rel="noopener noreferrer"
                      className="flex min-h-11 items-center justify-center rounded-xl border border-line py-2.5 text-center text-sm font-bold hover:bg-slate-50">Xem trước</a>
                    <a href={api.documents.downloadUrl(doc.id)}
                      className="flex min-h-11 items-center justify-center rounded-xl bg-indigo-brand py-2.5 text-center text-sm font-bold text-white hover:bg-indigo-700">Tải PDF</a>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}
