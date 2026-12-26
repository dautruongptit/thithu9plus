import { useEffect, useRef, useState, type ReactNode } from "react";
import { loadEngine } from "./pdfEngine";

const WIDTH = 520;
const rendered = new Map<string, string>(); // url -> image, kept while the tab is open

async function renderFirstPage(url: string): Promise<string> {
  const { pdfjs, worker } = await loadEngine();
  const task = pdfjs.getDocument({ url, worker });
  try {
    const page = await (await task.promise).getPage(1);
    const viewport = page.getViewport({ scale: WIDTH / page.getViewport({ scale: 1 }).width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport }).promise;
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    await task.destroy();
  }
}

/** Picture of a PDF's first page; shows `fallback` until it is ready, or if it cannot be drawn. */
export default function PdfThumb({ url, fallback }: { url: string; fallback: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState(() => rendered.get(url) ?? null);

  useEffect(() => {
    if (image || !box.current) return;
    let active = true;
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      renderFirstPage(url)
        .then((data) => { rendered.set(url, data); if (active) setImage(data); })
        .catch((e) => console.warn("PDF preview failed", url, e));
    }, { rootMargin: "200px" });
    seen.observe(box.current);
    return () => { active = false; seen.disconnect(); };
  }, [url, image]);

  return (
    <div ref={box} className="size-full">
      {image ? <img src={image} alt="" className="size-full object-cover object-top" /> : fallback}
    </div>
  );
}
