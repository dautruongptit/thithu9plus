import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Icon, btnPrimary } from "@/components/common";
import { community, messageOf, uploadAll } from "../api";
import { CONFIG } from "../config";
import type { Attachment, Member, Post } from "../types";
import { isImage, toAttachment } from "./files";
import { Avatar } from "./MemberLine";

/** "Nguyễn Văn An" -> "An", the way a Vietnamese name is called. */
export const calledName = (name: string) => name.trim().split(/\s+/).pop() ?? name;

type Draft = { content: string; files: Attachment[] };
// a new post not sent yet, kept until the page is reloaded and only for the member who wrote it
let unsent: (Draft & { owner: number }) | null = null;

/** The box a post is written in: words, pictures, "Đăng". With `post`, it edits that one. */
export default function PostDialog({ me, post, onClose, onDone }: { me: Member; post?: Post; onClose: () => void; onDone: (saved: Post) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const words = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState<Draft>(() => (post
    ? { content: post.content, files: post.files }
    : unsent?.owner === me.id ? unsent : { content: "", files: [] }));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sent = useRef(false);
  // the dialog puts focus on its first button as it opens: move it to the words
  useEffect(() => { ref.current?.showModal(); words.current?.focus(); }, []);

  const empty = !draft.content.trim() && !draft.files.length;
  const set = (patch: Partial<Draft>) => { setError(null); setDraft((d) => ({ ...d, ...patch })); };

  // what was typed for a new post waits for the next time the box is opened
  const close = () => {
    if (!post && !sent.current) unsent = empty ? null : { ...draft, owner: me.id };
    onClose();
  };
  const add = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!picked.length) return;
    setError(null);
    if (draft.files.length + picked.length > CONFIG.files.maxCount) return setError(`Tối đa ${CONFIG.files.maxCount} ảnh mỗi bài.`);
    setBusy("Đang xử lý ảnh…");
    try {
      const added: Attachment[] = [];
      for (const f of picked) {
        if (!CONFIG.files.imageTypes.includes(f.type)) throw new Error(`"${f.name}": chỉ nhận ảnh JPG, PNG hoặc WEBP.`);
        added.push(await toAttachment(f));
      }
      setDraft((d) => ({ ...d, files: [...d.files, ...added] }));
    } catch (x) {
      setError(x instanceof Error ? x.message : "Không thêm được ảnh.");
    } finally {
      setBusy(null);
    }
  };
  const drop = (a: Attachment) => set({
    files: draft.files.filter((f) => f.id !== a.id),
    content: draft.content.replace(new RegExp(`\\n?!\\[[^\\]]*\\]\\(att:${a.id}\\)`, "g"), ""),
  });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || empty) return;
    setBusy("Đang đăng…");
    setError(null);
    try {
      const ready = await uploadAll(draft.content, draft.files);
      const saved = post ? await community.update(post.id, ready.content, ready.fileIds) : await community.create(ready.content, ready.fileIds);
      sent.current = true;
      if (!post) unsent = null;
      onDone(saved);
    } catch (x) {
      setError(messageOf(x));
      setBusy(null);
    }
  };

  const heading = post ? "Sửa bài viết" : "Tạo bài viết";
  return (
    <dialog ref={ref} onClose={close} aria-label={heading} className="m-auto w-[min(32rem,calc(100vw-1rem))] rounded-2xl p-0 backdrop:bg-black/40">
      <form onSubmit={submit} className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <div className="relative border-b border-line px-14 py-3 text-center">
          <h2 className="text-base">{heading}</h2>
          <button type="button" aria-label="Đóng" onClick={() => ref.current?.close()} className="absolute right-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full hover:bg-slate-100 lg:size-9"><Icon n="x" className="size-4" /></button>
        </div>
        <div className="min-h-0 overflow-y-auto px-4 pt-3">
          <p className="flex items-center gap-2 text-sm font-bold"><Avatar user={me} className="size-10 text-sm" />{me.name}</p>
          <textarea ref={words} value={draft.content} onChange={(e) => set({ content: e.target.value })} maxLength={CONFIG.content.max} rows={5}
            aria-label="Nội dung bài viết" placeholder={`${calledName(me.name)} ơi, bạn đang nghĩ gì thế?`} className="mt-3 block w-full resize-none bg-transparent text-lg outline-none" />
          {draft.files.length > 0 && (
            <ul className="mb-3 grid grid-cols-3 gap-2">
              {draft.files.map((a) => (
                <li key={a.id} className="relative">
                  {isImage(a)
                    ? <img src={a.url} alt={a.name} className="aspect-square w-full rounded-lg border border-line object-cover" />
                    : <span className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-lg border border-line p-2 text-xs"><Icon n="file" /><span className="max-w-full truncate">{a.name}</span></span>}
                  <button type="button" onClick={() => drop(a)} aria-label={`Bỏ ${a.name}`} className="absolute right-1 top-1 grid size-9 place-items-center rounded-full bg-white shadow"><Icon n="x" className="size-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="p-4">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-line py-1 pl-4 pr-2">
            <span className="text-sm font-semibold">Thêm vào bài viết của bạn</span>
            <label title="Thêm ảnh" className="grid size-11 cursor-pointer place-items-center rounded-full text-emerald-600 hover:bg-slate-100 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-300">
              <Icon n="camera" />
              <input type="file" multiple accept={CONFIG.files.imageTypes.join(",")} onChange={add} disabled={!!busy} aria-label="Thêm ảnh" className="sr-only" />
            </label>
          </div>
          {busy && <p role="status" className="mt-2 text-xs text-slate-500">{busy}</p>}
          {error && <p role="alert" className="mt-2 text-xs font-semibold text-red-600">{error}</p>}
          <button type="submit" disabled={!!busy || empty} className={btnPrimary + " mt-3 w-full !rounded-lg !py-2 disabled:opacity-50"}>{post ? "Lưu" : "Đăng"}</button>
        </div>
      </form>
    </dialog>
  );
}
