import { useRef, useState, type ChangeEvent } from "react";
import { Icon } from "@/components/common";
import { CONFIG } from "../config";
import type { Attachment } from "../types";
import { ACCEPT, isImage, sizeText, toAttachment } from "./files";
import RichContent from "./RichContent";

type Props = { id: string; value: string; onChange: (v: string) => void; files: Attachment[]; onFiles: (f: Attachment[]) => void; placeholder?: string; rows?: number; invalid?: boolean };

const tool = "grid min-h-11 min-w-11 place-items-center rounded-lg px-2 text-sm hover:bg-slate-100 lg:min-h-9 lg:min-w-9";

export default function Editor({ id, value, onChange, files, onFiles, placeholder, rows = 8, invalid }: Props) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** Puts marks around the selection, or around a sample word, and selects what to type over. */
  const wrap = (before: string, after: string, sample: string) => {
    const t = box.current!;
    const { selectionStart: a, selectionEnd: b } = t;
    const inner = value.slice(a, b) || sample;
    onChange(value.slice(0, a) + before + inner + after + value.slice(b));
    requestAnimationFrame(() => { t.focus(); t.setSelectionRange(a + before.length, a + before.length + inner.length); });
  };
  const lines = (mark: (i: number) => string) => {
    const t = box.current!;
    const a = value.lastIndexOf("\n", t.selectionStart - 1) + 1, b = t.selectionEnd;
    onChange(value.slice(0, a) + value.slice(a, b).split("\n").map((l, i) => mark(i) + l).join("\n") + value.slice(b));
    requestAnimationFrame(() => t.focus());
  };

  const add = async (e: ChangeEvent<HTMLInputElement>, inline: boolean) => {
    const picked = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!picked.length) return;
    setError(null);
    if (files.length + picked.length > CONFIG.files.maxCount) { setError(`Tối đa ${CONFIG.files.maxCount} tệp đính kèm.`); return; }
    setBusy(true);
    try {
      const added: Attachment[] = [];
      for (const f of picked) added.push(await toAttachment(f));
      onFiles([...files, ...added]);
      if (inline) onChange(value + added.map((a) => `\n![${a.name.replace(/[\][()]/g, "")}](att:${a.id})`).join("") + "\n");
    } catch (x) {
      setError(x instanceof Error ? x.message : "Không thêm được tệp.");
    } finally {
      setBusy(false);
    }
  };
  const drop = (a: Attachment) => {
    onFiles(files.filter((f) => f.id !== a.id));
    onChange(value.replace(new RegExp(`\\n?!\\[[^\\]]*\\]\\(att:${a.id}\\)`, "g"), ""));
  };

  const button = (label: string, shown: React.ReactNode, act: () => void) => (
    <button key={label} type="button" title={label} aria-label={label} disabled={preview} onClick={act} className={tool + " disabled:opacity-40"}>{shown}</button>
  );

  return (
    <div>
      <div className={`overflow-hidden rounded-lg border bg-white focus-within:border-indigo-brand ${invalid ? "border-red-500" : "border-line"}`}>
        <div className="flex flex-wrap items-center gap-0.5 border-b border-line px-1">
          {button("Đậm", <b>B</b>, () => wrap("**", "**", "chữ đậm"))}
          {button("Nghiêng", <i>I</i>, () => wrap("*", "*", "chữ nghiêng"))}
          {button("Danh sách chấm", "•—", () => lines(() => "- "))}
          {button("Danh sách số", "1.", () => lines((i) => `${i + 1}. `))}
          {button("Công thức toán", "∑", () => wrap("$", "$", "x^2 - 5x + 6 = 0"))}
          {button("Chỉ số trên", <span>x<sup>2</sup></span>, () => wrap("^{", "}", "2"))}
          {button("Chỉ số dưới", <span>x<sub>2</sub></span>, () => wrap("_{", "}", "2"))}
          {button("Chèn liên kết", <span className="text-xs font-bold">URL</span>, () => wrap("[", "](https://)", "tên liên kết"))}
          <label title="Chèn hình ảnh" className={tool + " cursor-pointer"}><Icon n="camera" className="size-4" />
            <input type="file" accept={CONFIG.files.imageTypes.join(",")} disabled={preview || busy} onChange={(e) => add(e, true)} aria-label="Chèn hình ảnh" className="sr-only" /></label>
          <label title="Đính kèm tệp" className={tool + " cursor-pointer"}><Icon n="file" className="size-4" />
            <input type="file" multiple accept={ACCEPT} disabled={busy} onChange={(e) => add(e, false)} aria-label="Đính kèm tệp" className="sr-only" /></label>
          <button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)} className="ml-auto min-h-11 px-3 text-xs font-bold text-indigo-brand lg:min-h-9">{preview ? "Soạn tiếp" : "Xem trước"}</button>
        </div>
        {preview
          ? <div className="min-h-40 p-3">{value.trim() ? <RichContent text={value} files={files} /> : <p className="text-sm text-slate-500">Chưa có nội dung.</p>}</div>
          : <textarea id={id} ref={box} value={value} onChange={(e) => onChange(e.target.value)} rows={rows} placeholder={placeholder} aria-invalid={invalid} className="block w-full resize-y bg-transparent p-3 text-sm outline-none" />}
      </div>
      <p className="mt-1 text-xs text-slate-500">Công thức viết giữa hai dấu $, ví dụ $x^2 - 5x + 6 = 0$. Ảnh tự thu nhỏ; tài liệu tối đa {sizeText(CONFIG.files.maxDocument)}.</p>
      {busy && <p role="status" className="mt-1 text-xs text-slate-500">Đang xử lý tệp…</p>}
      {error && <p role="alert" className="mt-1 text-xs font-semibold text-red-600">{error}</p>}
      {files.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {files.map((a) => (
            <li key={a.id} className="flex items-center gap-2 rounded-lg border border-line bg-white py-1 pl-2 text-xs">
              {isImage(a) ? <img src={a.url} alt="" className="size-8 rounded object-cover" /> : <Icon n="file" className="size-4" />}
              <span className="max-w-40 truncate">{a.name}</span><span className="text-slate-500">{sizeText(a.size)}</span>
              <button type="button" onClick={() => drop(a)} aria-label={`Bỏ tệp ${a.name}`} className="grid size-9 place-items-center"><Icon n="x" className="size-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
