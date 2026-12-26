/** The library and its worker load once, the first time a PDF is drawn. */
let engine: Promise<{ pdfjs: typeof import("pdfjs-dist"); worker: import("pdfjs-dist").PDFWorker }> | null = null;

export function loadEngine() {
  return (engine ??= Promise.all([
    // The legacy build also runs on older phones.
    import("pdfjs-dist/legacy/build/pdf.mjs") as Promise<typeof import("pdfjs-dist")>,
    // ?worker ships the worker as .js, which every server serves with a script type.
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker"),
  ]).then(([pdfjs, w]) => ({ pdfjs, worker: pdfjs.PDFWorker.create({ port: new w.default() as never }) })));
}
