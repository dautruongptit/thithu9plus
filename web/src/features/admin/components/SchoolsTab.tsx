import { useEffect, useMemo, useState } from "react";
import { Card, Chip, Icon, btnPrimary } from "@/components/common";
import { api, type School, type SchoolDetail } from "@/lib/api";
import { matches } from "@/utils/text";
import SchoolForm from "./SchoolForm";
import { ConfirmDelete, Notice, btnSmall, errorText, inputCls, type Message } from "./ui";

export default function SchoolsTab() {
  const [schools, setSchools] = useState<School[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<SchoolDetail | "new" | null>(null);
  const [opening, setOpening] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<School | null>(null);

  const load = () => api.schools.list()
    .then((d) => { setSchools(d); setListError(null); })
    .catch((e) => { setSchools((old) => old ?? []); setListError(errorText(e)); });
  useEffect(() => { void load(); }, []);

  const regions = useMemo(() => [...new Set((schools ?? []).flatMap((s) => (s.region ? [s.region] : [])))].sort((a, b) => a.localeCompare(b, "vi")), [schools]);
  const shown = useMemo(() => (schools ?? []).filter((s) => matches(q, s.name, s.code)), [schools, q]);

  const edit = async (s: School) => {
    setMessage(null);
    setOpening(s.id);
    try {
      setEditing(await api.schools.detail(s.code)); // the list has no majors table
    } catch (e) {
      setMessage({ ok: false, text: errorText(e) });
    } finally {
      setOpening(null);
    }
  };

  const remove = async (s: School) => {
    await api.schools.remove(s.id);
    setMessage({ ok: true, text: `Đã xoá ${s.name}.` });
    await load();
  };

  if (editing) {
    return (
      <SchoolForm key={editing === "new" ? "new" : editing.id} school={editing === "new" ? null : editing} regions={regions}
        onCancel={() => setEditing(null)}
        onSaved={(name) => { setEditing(null); window.scrollTo(0, 0); setMessage({ ok: true, text: `Đã lưu ${name}.` }); void load(); }} />
    );
  }

  return (
    <Card as="section" className="p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl">Danh sách trường{schools && ` (${schools.length})`}</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm trường theo tên hoặc mã" placeholder="Tìm theo tên hoặc mã" className={inputCls + " sm:ml-auto sm:!w-64"} />
        <button type="button" onClick={() => { setMessage(null); setEditing("new"); }} className={btnPrimary + " !py-2.5"}><Icon n="plus" className="size-4" />Thêm trường</button>
      </div>
      <div className="mt-4 grid gap-2">
        <Notice message={message} />
        <Notice message={listError ? { ok: false, text: listError } : null} />
      </div>
      {schools === null ? <p className="py-8 text-center text-slate-500">Đang tải…</p>
        : shown.length === 0 && !listError ? <p className="py-8 text-center text-slate-500">{q.trim() ? "Không có trường nào khớp." : "Chưa có trường nào."}</p>
        : (
          <ul className="mt-2 divide-y divide-line">
            {shown.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="font-bold [overflow-wrap:anywhere]">{s.name}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <Chip tone="indigo">{s.code}</Chip>
                    {s.region && <span>{s.region}</span>}
                    <span>{s.majorsCount} dòng ngành</span>
                  </p>
                </div>
                <button type="button" disabled={opening !== null} onClick={() => edit(s)} aria-label={`Sửa ${s.name}`} className={btnSmall}>{opening === s.id ? "Đang mở…" : "Sửa"}</button>
                <button type="button" onClick={() => setDeleting(s)} aria-label={`Xoá ${s.name}`} className={btnSmall + " text-red-600"}>Xoá</button>
              </li>
            ))}
          </ul>
        )}
      {deleting && (
        <ConfirmDelete title="Xoá trường này?" onConfirm={() => remove(deleting)} onClose={() => setDeleting(null)}>
          <p><b className="text-ink">{deleting.name}</b> ({deleting.code}) và {deleting.majorsCount} dòng ngành sẽ bị xoá, không khôi phục được.</p>
        </ConfirmDelete>
      )}
    </Card>
  );
}
