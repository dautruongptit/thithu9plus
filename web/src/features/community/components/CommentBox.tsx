import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/common";
import { CONFIG } from "../config";
import type { Attachment, Member } from "../types";
import { toAttachment } from "./files";
import { Avatar } from "./MemberLine";

export const EMOJI = "😀 😄 😂 😊 😍 🤔 😅 😭 😴 😎 🥳 😬 👍 👏 🙏 💪 🤝 ✌️ ❤️ 🔥 🎉 ✅ 📚 ✏️".split(" ");
const tool = "grid min-h-11 min-w-11 place-items-center rounded-full text-slate-500 hover:bg-slate-200 lg:min-h-8 lg:min-w-8";

type Props = {
  me: Member; label: string; max: number;
  /** True, or a promise of true, once it is sent: the box then empties. */
  onSend: (text: string, files: Attachment[]) => boolean | Promise<boolean>;
  id?: string; initial?: string; images?: boolean; autoFocus?: boolean; onCancel?: () => void; small?: boolean; children?: ReactNode;
};

/**
 * The writer's picture beside a rounded box: words on top, tools and the send arrow below.
 * Enter sends and Shift+Enter breaks the line; on a touch screen Enter only breaks the line.
 */
export default function CommentBox({ me, label, max, onSend, id, initial = "", images = false, autoFocus, onCancel, small, children }: Props) {
  const [text, setText] = useState(initial);
  const [files, setFiles] = useState<Attachment[]>([]);
  const [emoji, setEmoji] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const sending = useRef(false);
  const empty = !text.trim() && !files.length;

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    // Enter may be pressed again before the server has answered
    if (busy || empty || sending.current) return;
    sending.current = true;
    setBusy(true);
    try {
      if (await onSend(text, files)) { setText(""); setFiles([]); setEmoji(false); }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  /** Puts marks or a symbol where the cursor is, around what is selected. */
  const put = (before: string, after = "") => {
    const t = box.current!;
    const a = t.selectionStart, b = t.selectionEnd;
    setText(text.slice(0, a) + before + text.slice(a, b) + after + text.slice(b));
    requestAnimationFrame(() => { t.focus(); t.setSelectionRange(a + before.length, b + before.length); });
  };
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!picked.length) return;
    setError(null);
    if (files.length + picked.length > CONFIG.files.maxCount) { setError(`Tối đa ${CONFIG.files.maxCount} ảnh.`); return; }
    setBusy(true);
    try {
      const added: Attachment[] = [];
      for (const f of picked) {
        if (!CONFIG.files.imageTypes.includes(f.type)) throw new Error("Chỉ gửi được ảnh JPG, PNG hoặc WEBP.");
        added.push(await toAttachment(f));
      }
      setFiles((old) => [...old, ...added]);
    } catch (x) {
      setError(x instanceof Error ? x.message : "Không đọc được ảnh.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-start gap-2">
      <Avatar user={me} className={small ? "size-6 text-[10px]" : "size-8 text-xs"} />
      <form onSubmit={submit} className="min-w-0 flex-1 rounded-2xl bg-slate-100 px-2 pb-1 focus-within:ring-2 focus-within:ring-indigo-200">
        <textarea id={id} ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={max} aria-label={label} placeholder={label + "…"} autoFocus={autoFocus}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia("(pointer: coarse)").matches) submit(e); }}
          className="block max-h-40 min-h-10 w-full resize-none bg-transparent px-1 py-2.5 text-sm outline-none [field-sizing:content]" />
        {files.length > 0 && (
          <ul className="flex flex-wrap gap-2 pb-1">
            {files.map((f) => (
              <li key={f.id} className="relative">
                <img src={f.url} alt={f.name} className="size-16 rounded-lg border border-line object-cover" />
                <button type="button" onClick={() => setFiles(files.filter((x) => x.id !== f.id))} aria-label={`Bỏ ảnh ${f.name}`} className="absolute -right-1 -top-1 grid size-7 place-items-center rounded-full bg-white shadow"><Icon n="x" className="size-3.5" /></button>
              </li>
            ))}
          </ul>
        )}
        {error && <p role="alert" className="px-1 text-xs font-semibold text-red-600">{error}</p>}
        {emoji && (
          <div role="group" aria-label="Biểu tượng cảm xúc" className="flex flex-wrap">
            {EMOJI.map((s) => <button key={s} type="button" onClick={() => put(s)} className="grid size-11 place-items-center rounded-lg text-lg hover:bg-slate-200 lg:size-9">{s}</button>)}
          </div>
        )}
        <div className="flex items-center">
          <button type="button" onClick={() => setEmoji(!emoji)} aria-expanded={emoji} aria-label="Chọn biểu tượng cảm xúc" className={tool}><Icon n="smile" className="size-4" /></button>
          {images && (
            <label title="Thêm ảnh" className={tool + " cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-brand"}>
              <Icon n="camera" className="size-4" />
              <input type="file" multiple accept={CONFIG.files.imageTypes.join(",")} onChange={pick} disabled={busy} aria-label="Thêm ảnh" className="sr-only" />
            </label>
          )}
          <button type="button" onClick={() => put("$", "$")} title="Công thức toán" aria-label="Công thức toán" className={tool}>∑</button>
          {children}
          {onCancel && <button type="button" onClick={onCancel} className="ml-auto min-h-11 px-2 text-xs font-bold text-slate-500 lg:min-h-8">Hủy</button>}
          <button type="submit" disabled={busy || empty} aria-label={images ? "Gửi câu trả lời" : "Gửi"} className={tool + " !text-indigo-brand disabled:!text-slate-400" + (onCancel ? "" : " ml-auto")}><Icon n="send" className="size-4" /></button>
        </div>
      </form>
    </div>
  );
}
