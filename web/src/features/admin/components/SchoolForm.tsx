import { useEffect, useRef, useState, type FormEvent } from "react";
import { Card, Icon, btnGhost, btnPrimary } from "@/components/common";
import { api, type SchoolDetail, type SchoolInput } from "@/lib/api";
import { METHODS } from "@/features/universities/api";
import { Field, Notice, btnSmall, errorText, inputCls } from "./ui";

type Row = { key: number; code: string; name: string; combos: string; method: string; score2024: string; score2025: string; score2026: string };

const TYPES = ["Công lập", "Tư thục"];
const cell = "h-10 w-full rounded-lg border border-line bg-white px-2 text-sm outline-none focus:border-indigo-brand";
const show = (n: number | null) => (n == null ? "" : String(n).replace(".", ","));

/** "28,75" or "28.75" -> 28.75; blank -> null; anything else -> NaN. */
function parseScore(s: string): number | null {
  const t = s.trim().replace(",", ".");
  if (!t) return null;
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

export default function SchoolForm({ school, regions, onSaved, onCancel }: { school: SchoolDetail | null; regions: string[]; onSaved: (name: string) => void; onCancel: () => void }) {
  const nextKey = useRef(0);
  const blank = (): Row => ({ key: nextKey.current++, code: "", name: "", combos: "", method: "THPT", score2024: "", score2025: "", score2026: "" });
  const [f, setF] = useState({
    code: school?.code ?? "", name: school?.name ?? "", type: school?.type ?? "Công lập",
    region: school?.region ?? "", address: school?.address ?? "", website: school?.website ?? "",
  });
  const [rows, setRows] = useState<Row[]>(() => (school?.majors ?? []).map((m) => ({
    key: nextKey.current++, code: m.code, name: m.name, combos: m.combos.join(", "), method: m.method, score2024: show(m.score2024), score2025: show(m.score2025), score2026: show(m.score2026 ?? null),
  })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { window.scrollTo(0, 0); }, []); // it replaces a list that may be scrolled down

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const setCell = (key: number, k: keyof Row) => (e: { target: { value: string } }) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [k]: e.target.value } : r)));
  const types = TYPES.includes(f.type) || !f.type ? TYPES : [...TYPES, f.type];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    // Everything else is checked by the server, which names the row; it cannot receive a non-number.
    const bad = rows.findIndex((r) => Number.isNaN(parseScore(r.score2024)) || Number.isNaN(parseScore(r.score2025)) || Number.isNaN(parseScore(r.score2026)));
    if (bad >= 0) {
      setError(`Ngành dòng ${bad + 1}: điểm phải là số, ví dụ 28,75`);
      return;
    }
    const body: SchoolInput = {
      ...f,
      // Not on this form; sent back unchanged because saving replaces the whole record.
      scores: school?.scores ?? [], tuition: school?.tuition ?? null, employmentRate: school?.employmentRate ?? null,
      rating: school?.rating ?? null, review: school?.review ?? null, description: school?.description ?? null,
      majors: rows.map((r) => ({
        code: r.code, name: r.name, method: r.method,
        combos: r.combos.split(/[,;\s]+/).filter(Boolean),
        score2024: parseScore(r.score2024), score2025: parseScore(r.score2025), score2026: parseScore(r.score2026),
      })),
    };
    setError(null);
    setBusy(true);
    try {
      const saved = school ? await api.schools.update(school.id, body) : await api.schools.create(body);
      onSaved(saved.name);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <Card as="section" className="p-5 md:p-6">
        <h2 className="text-xl">{school ? `Sửa ${school.name}` : "Thêm trường"}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Mã trường" required hint="Chữ không dấu và số, ví dụ BKA."><input value={f.code} onChange={set("code")} maxLength={20} className={inputCls + " uppercase"} /></Field>
          <Field label="Tên trường" required><input value={f.name} onChange={set("name")} maxLength={255} className={inputCls} /></Field>
          <Field label="Loại">
            <select value={f.type} onChange={set("type")} className={inputCls}>
              <option value="">Không rõ</option>
              {types.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Khu vực" hint="Chọn tên có sẵn để bộ lọc không bị tách đôi.">
            <input value={f.region} onChange={set("region")} list="admin-regions" maxLength={100} className={inputCls} />
            <datalist id="admin-regions">{regions.map((r) => <option key={r} value={r} />)}</datalist>
          </Field>
          <Field label="Địa chỉ"><input value={f.address} onChange={set("address")} maxLength={255} className={inputCls} /></Field>
          <Field label="Website" hint="Ví dụ hust.edu.vn."><input value={f.website} onChange={set("website")} maxLength={255} inputMode="url" className={inputCls} /></Field>
        </div>
      </Card>

      <Card as="section" className="mt-5 p-5 md:p-6">
        <h2 className="text-xl">Bảng ngành ({rows.length})</h2>
        <p className="mt-1 text-sm text-slate-500">Điểm THPT từ 0 đến 30, THPT40 đến 40, TSA và TONGHOP đến 100; chưa có thì để trống. Nhiều tổ hợp thì cách nhau bằng dấu phẩy. Dòng đầu tiên hiện trên thẻ của trường.</p>
        {rows.length > 0 && (
          <div className="relative mt-4 overflow-x-auto">{/* relative: keeps the sr-only header inside the scroll area */}
            <table className="w-full min-w-[820px] border-separate border-spacing-x-1.5 border-spacing-y-1 text-left text-sm">
              <thead><tr className="text-xs text-slate-500">
                <th scope="col" className="w-8">#</th><th scope="col" className="w-28">Mã ngành</th><th scope="col">Tên ngành</th><th scope="col" className="w-36">Tổ hợp</th>
                <th scope="col" className="w-28">Phương thức</th><th scope="col" className="w-20">2024</th><th scope="col" className="w-20">2025</th><th scope="col" className="w-20">2026</th><th scope="col" className="w-12"><span className="sr-only">Xoá</span></th>
              </tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.key}>
                    <td className="text-slate-400">{i + 1}</td>
                    <td><input aria-label={`Mã ngành dòng ${i + 1}`} value={r.code} onChange={setCell(r.key, "code")} maxLength={20} className={cell + " uppercase"} /></td>
                    <td><input aria-label={`Tên ngành dòng ${i + 1}`} value={r.name} onChange={setCell(r.key, "name")} maxLength={255} className={cell} /></td>
                    <td><input aria-label={`Tổ hợp dòng ${i + 1}`} value={r.combos} onChange={setCell(r.key, "combos")} placeholder="A00, A01" className={cell + " uppercase placeholder:normal-case"} /></td>
                    <td><select aria-label={`Phương thức dòng ${i + 1}`} value={r.method} onChange={setCell(r.key, "method")} className={cell}>{METHODS.map((m) => <option key={m.code}>{m.code}</option>)}</select></td>
                    <td><input aria-label={`Điểm 2024 dòng ${i + 1}`} value={r.score2024} onChange={setCell(r.key, "score2024")} inputMode="decimal" className={cell} /></td>
                    <td><input aria-label={`Điểm 2025 dòng ${i + 1}`} value={r.score2025} onChange={setCell(r.key, "score2025")} inputMode="decimal" className={cell} /></td>
                    <td><input aria-label={`Điểm 2026 dòng ${i + 1}`} value={r.score2026} onChange={setCell(r.key, "score2026")} inputMode="decimal" className={cell} /></td>
                    <td><button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} aria-label={`Bỏ dòng ${i + 1}`} className="grid size-10 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Icon n="x" className="size-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button type="button" onClick={() => setRows((rs) => [...rs, blank()])} className={btnSmall + " mt-3 inline-flex items-center gap-2"}><Icon n="plus" className="size-4" />Thêm dòng ngành</button>
      </Card>

      <div className="mt-5 grid gap-3">
        <Notice message={error ? { ok: false, text: error } : null} />
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onCancel} disabled={busy} className={btnGhost}>Huỷ</button>
          <button type="submit" disabled={busy} className={btnPrimary + " disabled:opacity-60"}>{busy ? "Đang lưu…" : school ? "Lưu thay đổi" : "Thêm trường"}</button>
        </div>
      </div>
    </form>
  );
}
