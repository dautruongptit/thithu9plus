import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Icon } from "@/components/common";
import { loadEngine } from "./pdfEngine";

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];
const tool = "grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-40 lg:size-9";

/** Opens the print dialog for the PDF without leaving the page. */
function printPdf(url: string) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  frame.src = url;
  frame.onload = () => {
    try { frame.contentWindow!.print(); }
    catch { window.open(url, "_blank", "noopener"); }
  };
  document.body.appendChild(frame);
  setTimeout(() => frame.remove(), 60_000);
}

export default function PdfViewer({ url, downloadUrl, title, onPages }: { url: string; downloadUrl: string; title: string; onPages: (n: number) => void }) {
  const shell = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    let active = true;
    let close: (() => void) | undefined;
    loadEngine()
      .then(({ pdfjs, worker }) => {
        if (!active) return;
        const task = pdfjs.getDocument({ url, worker });
        close = () => void task.destroy();
        return task.promise.then((doc) => {
          if (!active) return;
          setPdf(doc);
          onPages(doc.numPages);
        });
      })
      .catch((e) => { console.warn("PDF failed", url, e); if (active) setFailed(true); });
    return () => { active = false; close?.(); };
  }, [url]);

  // Draw at the width of the reading area, so the page follows rotation and full screen.
  useEffect(() => {
    if (!area.current) return;
    const watch = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    watch.observe(area.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!pdf || !width) return;
    let active = true;
    let drawing: { cancel: () => void } | undefined;
    pdf.getPage(page).then(async (p) => {
      if (!active || !canvas.current) return;
      const shown = Math.min(width, 900) * zoom;
      const sharp = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = p.getViewport({ scale: (shown / p.getViewport({ scale: 1 }).width) * sharp });
      // Draw aside first: a canvas cannot take a second drawing while one is running.
      const next = document.createElement("canvas");
      next.width = Math.ceil(viewport.width);
      next.height = Math.ceil(viewport.height);
      const job = p.render({ canvas: next, viewport });
      drawing = job;
      await job.promise;
      if (!active || !canvas.current) return;
      canvas.current.width = next.width;
      canvas.current.height = next.height;
      canvas.current.style.width = `${shown}px`;
      canvas.current.getContext("2d")!.drawImage(next, 0, 0);
    }).catch((e) => { if (active && e?.name !== "RenderingCancelledException") setFailed(true); });
    return () => { active = false; drawing?.cancel(); };
  }, [pdf, page, zoom, width]);

  const pages = pdf?.numPages ?? 0;
  const go = (n: number) => { setPage(Math.max(1, Math.min(n, pages))); area.current?.scrollTo({ top: 0 }); };
  const zoomBy = (step: number) => setZoom((z) => ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + step))]);
  const fullScreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void shell.current?.requestFullscreen();
  };

  return (
    <div ref={shell} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-indigo-50">
      <div className="flex flex-wrap items-center justify-between gap-x-3 bg-slate-800 px-2 py-1.5 text-white">
        <div className="flex items-center gap-1">
          <button type="button" className={tool} onClick={() => go(page - 1)} disabled={page <= 1} aria-label="Trang trước"><Icon n="left" className="size-4" /></button>
          <span className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm tabular-nums" aria-live="polite">Trang {page} / {pages || "…"}</span>
          <button type="button" className={tool} onClick={() => go(page + 1)} disabled={page >= pages} aria-label="Trang sau"><Icon n="right" className="size-4" /></button>
        </div>
        <div className="flex items-center rounded-lg bg-slate-900">
          <button type="button" className={tool} onClick={() => zoomBy(-1)} disabled={zoom === ZOOMS[0]} aria-label="Thu nhỏ">−</button>
          <span className="w-12 text-center text-sm tabular-nums">{zoom * 100}%</span>
          <button type="button" className={tool} onClick={() => zoomBy(1)} disabled={zoom === ZOOMS[ZOOMS.length - 1]} aria-label="Phóng to">+</button>
        </div>
        <div className="flex items-center">
          {document.fullscreenEnabled && (
            <button type="button" className={tool} onClick={fullScreen} aria-label="Toàn màn hình" title="Toàn màn hình">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></svg>
            </button>
          )}
          <button type="button" className={tool} onClick={() => printPdf(url)} aria-label="In tài liệu" title="In">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M7 9V3h10v6M7 18H3v-7h18v7h-4M7 15h10v6H7z" /></svg>
          </button>
          <a href={downloadUrl} className={tool} aria-label="Tải PDF" title="Tải PDF"><Icon n="down" className="size-4" /></a>
        </div>
      </div>
      <div ref={area} className="h-[70dvh] min-h-80 flex-1 overflow-auto p-3 md:p-6 lg:h-[calc(100dvh-10rem)]">
        {failed ? (
          <p className="p-6 text-center text-sm text-slate-600">
            Không hiển thị được tài liệu ở đây. <a className="font-bold text-indigo-brand underline" href={url} target="_blank" rel="noopener noreferrer">Mở tệp PDF</a>
          </p>
        ) : (
          <>
            {!pdf && <p className="p-6 text-center text-sm text-slate-500">Đang tải tài liệu…</p>}
            <canvas ref={canvas} role="img" aria-label={`${title}, trang ${page}`} className={`mx-auto h-auto rounded bg-white shadow-lg ${pdf ? "" : "hidden"}`} />
          </>
        )}
      </div>
    </div>
  );
}
