import { useEffect, useRef, useState, type FormEvent } from "react";
import { Card, Chip, btnPrimary } from "@/components/common";
import { api, type DocumentItem } from "@/lib/api";
import { DOC_SUBJECTS } from "@/features/docs/subjects";
import { ConfirmDelete, Field, Notice, btnSmall, errorText, inputCls, type Message } from "./ui";

const MAX_MB = 25; // same limit as document-service
const EMPTY = { title: "", subject: "", topic: "", description: "" };

const fmtSize = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB`);

/** Quick check before a long upload; the server checks again. */
async function fileProblem(file: File | null): Promise<string | null> {
  if (!file) return "Bạn chưa chọn tệp PDF.";
  if (file.size > MAX_MB * 1024 * 1024) return `Tệp nặng ${fmtSize(file.size)}, vượt mức tối đa ${MAX_MB} MB.`;
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  return String.fromCharCode(...head) === "%PDF-" ? null : "Tệp này không phải PDF. Hãy chọn một tệp PDF thật.";
}

export default function DocumentsTab() {
  const [docs, setDocs] = useState<DocumentItem[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [deleting, setDeleting] = useState<DocumentItem | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = () => api.documents.list()
    .then((d) => { setDocs(d); setListError(null); })
    .catch((e) => { setDocs((old) => old ?? []); setListError(errorText(e)); });
  useEffect(() => { void load(); }, []);

  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setMessage(null);
    setBusy(true);
    try {
      const problem = !form.title.trim() ? "Bạn chưa nhập tiêu đề." : !form.subject ? "Bạn chưa chọn môn." : await fileProblem(file);
      if (problem || !file) {
        setMessage({ ok: false, text: problem ?? "Bạn chưa chọn tệp PDF." });
        return;
      }
      const doc = await api.documents.upload({ file, ...form });
      setForm(EMPTY);
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setMessage({ ok: true, text: `Đã tải lên "${doc.title}".` });
      await load();
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (doc: DocumentItem) => {
    await api.documents.remove(doc.id);
    setMessage({ ok: true, text: `Đã xoá "${doc.title}".` });
    await load();
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <Card as="section" className="p-5 md:p-6">
        <h2 className="text-xl">Tải tài liệu lên</h2>
        <form onSubmit={submit} noValidate className="mt-4 grid gap-4">
          <Field label="Tệp PDF" required hint={`Tối đa ${MAX_MB} MB.`}>
            <input ref={fileInput} type="file" accept="application/pdf,.pdf" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setMessage(null); }}
              className="block w-full text-sm file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-4 file:py-2.5 file:font-bold file:text-indigo-brand" />
          </Field>
          <Field label="Tiêu đề" required><input value={form.title} onChange={set("title")} maxLength={255} className={inputCls} /></Field>
          <Field label="Môn" required>
            <select value={form.subject} onChange={set("subject")} className={inputCls}>
              <option value="">Chọn môn</option>
              {DOC_SUBJECTS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Chủ đề" hint="Ví dụ: Bài tập tự luyện."><input value={form.topic} onChange={set("topic")} maxLength={255} className={inputCls} /></Field>
          <Field label="Mô tả"><textarea value={form.description} onChange={set("description")} maxLength={2000} rows={3} className={inputCls + " h-auto py-2.5"} /></Field>
          <Notice message={message} />
          <button type="submit" disabled={busy} className={btnPrimary + " disabled:opacity-60"}>{busy ? "Đang tải lên…" : "Tải lên"}</button>
        </form>
      </Card>

      <Card as="section" className="p-5 md:p-6">
        <h2 className="text-xl">Danh sách tài liệu{docs && ` (${docs.length})`}</h2>
        <div className="mt-4"><Notice message={listError ? { ok: false, text: listError } : null} /></div>
        {docs === null ? <p className="py-8 text-center text-slate-500">Đang tải…</p>
          : docs.length === 0 && !listError ? <p className="py-8 text-center text-slate-500">Chưa có tài liệu nào.</p>
          : (
            <ul className="divide-y divide-line">
              {docs.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="font-bold [overflow-wrap:anywhere]">{d.title}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      {d.subject && <Chip tone="indigo">{d.subject}</Chip>}
                      {d.topic && <span>{d.topic}</span>}
                      <span>{fmtSize(d.fileSize)}</span>
                      <span>{d.downloads} lượt tải</span>
                    </p>
                  </div>
                  <a href={api.documents.previewUrl(d.id)} target="_blank" rel="noopener noreferrer" className={btnSmall}>Xem</a>
                  <button type="button" onClick={() => setDeleting(d)} aria-label={`Xoá ${d.title}`} className={btnSmall + " text-red-600"}>Xoá</button>
                </li>
              ))}
            </ul>
          )}
      </Card>

      {deleting && (
        <ConfirmDelete title="Xoá tài liệu này?" onConfirm={() => remove(deleting)} onClose={() => setDeleting(null)}>
          <p><b className="text-ink">{deleting.title}</b> ({deleting.subject}, {fmtSize(deleting.fileSize)}) sẽ biến mất khỏi Kho tài liệu. Tệp bị xoá hẳn, không khôi phục được.</p>
        </ConfirmDelete>
      )}
    </div>
  );
}
