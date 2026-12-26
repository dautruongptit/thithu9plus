import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Icon } from "@/components/common";
import { EMOJI } from "@/features/community/components/CommentBox";
import { ACCEPT, toAttachment } from "@/features/community/components/files";
import type { Attachment } from "@/features/community/types";
import { MESSAGE } from "../config";

export type Outgoing = { text: string; image: Attachment | null; replyToId: number | null };

const IMAGES = ACCEPT.split(",").filter((t) => t.startsWith("image/")).join(",");
const tool = "grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full hover:bg-slate-100";

/** Text, one picture and a few emoji. Enter sends, Shift+Enter starts a new line. */
export default function Composer({ replyTo, onCancelReply, onSend }: { replyTo: { id: number; text: string } | null; onCancelReply: () => void; onSend: (out: Outgoing) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [image, setImage] = useState<Attachment | null>(null);
  const [emoji, setEmoji] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // kept apart, so reading a picture cannot open the way to a second send of the same message
  const [reading, setReading] = useState(false);
  const [sending, setSending] = useState(false);
  const busy = reading || sending;
  const box = useRef<HTMLTextAreaElement>(null);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy || (!text.trim() && !image)) return;
    setSending(true);
    const sent = await onSend({ text, image, replyToId: replyTo?.id ?? null });
    setSending(false);
    if (!sent) return; // what was typed stays in the box when it could not be sent
    // only what went out is cleared: the box stays open while sending, so more may have been typed since
    setText((now) => (now.startsWith(text) ? now.slice(text.length) : now));
    setImage((now) => (now === image ? null : now));
    setEmoji(false);
    box.current?.focus();
  };
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    if (!IMAGES.includes(file.type) || !file.type) { setError("Chỉ gửi được ảnh JPG, PNG hoặc WEBP."); return; }
    setReading(true);
    try { setImage(await toAttachment(file)); }
    catch (err) { setError(err instanceof Error ? err.message : "Không đọc được ảnh."); }
    finally { setReading(false); }
  };
  const insert = (symbol: string) => {
    const t = box.current!;
    const at = t.selectionStart, end = t.selectionEnd;
    setText(text.slice(0, at) + symbol + text.slice(end));
    requestAnimationFrame(() => { t.focus(); t.setSelectionRange(at + symbol.length, at + symbol.length); });
  };

  return (
    <form onSubmit={submit} className="border-t border-line p-2">
      {replyTo && (
        <p className="mb-1 flex items-center gap-2 rounded-lg bg-slate-100 pl-3 text-xs">
          <span className="min-w-0 flex-1 truncate">Trả lời: {replyTo.text}</span>
          <button type="button" onClick={onCancelReply} aria-label="Bỏ trả lời" className={tool}><Icon n="x" className="size-4" /></button>
        </p>
      )}
      {image && (
        <p className="mb-1 flex items-center gap-2">
          <img src={image.url} alt="Ảnh sắp gửi" className="h-16 rounded-lg border border-line" />
          <button type="button" onClick={() => setImage(null)} aria-label="Bỏ ảnh" className={tool}><Icon n="x" className="size-4" /></button>
        </p>
      )}
      {error && <p role="alert" className="mb-1 text-xs font-semibold text-red-600">{error}</p>}
      {emoji && (
        <div className="mb-1 flex flex-wrap" role="group" aria-label="Biểu tượng cảm xúc">
          {EMOJI.map((s) => <button key={s} type="button" onClick={() => insert(s)} className="grid size-11 place-items-center rounded-lg text-lg hover:bg-slate-100 lg:size-9">{s}</button>)}
        </div>
      )}
      <div className="flex items-end gap-1">
        <label title="Gửi ảnh" className={tool + " cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-brand"}>
          <Icon n="camera" className="size-5" />
          <input type="file" accept={IMAGES} onChange={pick} disabled={busy} aria-label="Gửi ảnh" className="sr-only" />
        </label>
        <button type="button" onClick={() => setEmoji(!emoji)} aria-expanded={emoji} aria-label="Chọn biểu tượng cảm xúc" className={tool + " text-lg"}>🙂</button>
        <textarea ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={MESSAGE.max} aria-label="Tin nhắn" placeholder="Nhập tin nhắn…"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) void submit(e); }}
          className="max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-2xl border border-line px-3 py-2.5 text-sm [field-sizing:content]" />
        <button type="submit" disabled={busy || (!text.trim() && !image)} className="min-h-11 shrink-0 rounded-full bg-indigo-brand px-4 text-sm font-bold text-white disabled:opacity-40">Gửi</button>
      </div>
    </form>
  );
}
