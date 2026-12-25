import { useEffect, useMemo, useState } from "react";
import { Card, Chip, Icon, Page } from "@/components/common";
import { api, ApiError, type School } from "@/lib/api";
import { useSaved } from "@/lib/saved";

const SCORE_BANDS = ["Mọi mức", "≥ 28", "25 - 28", "< 25"];
const METHODS = ["Tất cả", "Điểm thi THPT", "Đánh giá tư duy (TSA)"];

const fmtScore = (n: number | null) => (n == null ? "—" : n.toFixed(1).replace(".", ","));

function methodLabel(m: string | null): string {
  if (m === "THPT") return "Điểm thi tốt nghiệp THPT";
  if (m === "TSA") return "Đánh giá tư duy (TSA)";
  return "—";
}
const methodValue = (label: string) => (label === "Điểm thi THPT" ? "THPT" : label === "Đánh giá tư duy (TSA)" ? "TSA" : "");

function inBand(s: School, band: string): boolean {
  if (band === "Mọi mức") return true;
  const m = s.highestScore;
  if (m == null) return false;
  if (band === "≥ 28") return m >= 28;
  if (band === "25 - 28") return m >= 25 && m < 28;
  if (band === "< 25") return m < 25;
  return true;
}

const SampleBadge = () => (
  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-700">DỮ LIỆU MẪU</span>
);

export default function UniversitiesPage() {
  const [schools, setSchools] = useState<School[] | null>(null); // null = loading
  const [listError, setListError] = useState<string | null>(null);

  const [region, setRegion] = useState("Tất cả");
  const [regions, setRegions] = useState<string[]>([]); // as written in the data, e.g. "Hà Nội"
  const [q, setQ] = useState("");
  const [band, setBand] = useState("Mọi mức");
  const [major, setMajor] = useState("Tất cả");
  const [method, setMethod] = useState("Tất cả");

  const { items, isSaved, toggle } = useSaved();
  const [wantFavs, setFavOnly] = useState(false);
  const favOnly = wantFavs && items !== null; // signing out turns the filter off
  const [selIds, setSelIds] = useState<number[]>([]);
  const [mode, setMode] = useState<"list" | "compare">("list");
  const [compared, setCompared] = useState<School[]>([]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setSchools(null);
      setListError(null);
      api.schools.list({ region: region !== "Tất cả" ? region : undefined, q: q.trim() || undefined })
        .then((d) => {
          if (!active) return;
          setSchools(d);
          if (region === "Tất cả" && !q.trim()) setRegions([...new Set(d.flatMap((x) => (x.region ? [x.region] : [])))].sort((a, b) => a.localeCompare(b, "vi")));
          const ids = new Set(d.map((s) => s.id));
          setSelIds((prev) => prev.filter((id) => ids.has(id)));
        })
        .catch((e) => { if (active) { setSchools([]); setListError(e instanceof ApiError ? e.message : "Không tải được danh sách trường."); } });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [region, q]);

  useEffect(() => {
    let active = true;
    if (mode !== "compare" || selIds.length === 0) { setCompared([]); return; }
    api.schools.compare(selIds).then((d) => { if (active) setCompared(d); }).catch(() => { if (active) setCompared([]); });
    return () => { active = false; };
  }, [mode, selIds]);

  // "Ngành" options are the distinct highlight majors actually present.
  const majorOptions = useMemo(() => {
    const set = new Set<string>();
    (schools ?? []).forEach((s) => { if (s.highlightMajor) set.add(s.highlightMajor); });
    return ["Tất cả", ...Array.from(set).sort((a, b) => a.localeCompare(b, "vi"))];
  }, [schools]);

  const displayed = useMemo(() => {
    const mv = methodValue(method);
    return (schools ?? []).filter((s) =>
      inBand(s, band)
      && (!favOnly || isSaved("schools", s.code))
      && (major === "Tất cả" || s.highlightMajor === major)
      && (mv === "" || s.highlightMethod === mv));
  }, [schools, band, favOnly, items, major, method]);

  const toggleSel = (id: number) => setSelIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev);
  const resetFilters = () => { setRegion("Tất cả"); setQ(""); setBand("Mọi mức"); setMajor("Tất cả"); setMethod("Tất cả"); setFavOnly(false); };

  const total = schools?.length ?? 0;
  const byId = (id: number) => (schools ?? []).find((s) => s.id === id);

  /* ---------- Compare mode (design 6b) ---------- */
  if (mode === "compare") {
    const options = schools ?? [];
    return (
      <Page title="So sánh các trường Đại học">
        <button type="button" onClick={() => setMode("list")} className="inline-flex items-center gap-2 min-h-11 rounded-xl border border-line bg-white px-4 py-2 text-sm font-bold hover:bg-slate-50">
          <Icon n="left" className="size-4" />Danh sách trường
        </button>
        <div className={`mt-6 grid gap-5 ${selIds.length < 3 ? "mx-auto max-w-4xl md:grid-cols-2" : "md:grid-cols-3"}`}>
          {selIds.map((id, slot) => {
            const s = compared.find((c) => c.id === id) ?? byId(id);
            if (!s) return null;
            return (
              <Card as="article" key={id} className="flex flex-col p-6">
                <label className="relative mb-4 block">
                  <span className="sr-only">Tìm & đổi trường</span>
                  <Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <select value={id} onChange={(e) => { const nid = Number(e.target.value); setSelIds((prev) => prev.map((x, i) => (i === slot ? nid : x))); }}
                    className="h-11 w-full appearance-none rounded-xl border border-line bg-slate-50 pl-9 pr-8 text-sm font-semibold outline-none focus:border-indigo-brand">
                    {options.map((o) => <option key={o.id} value={o.id} disabled={o.id !== id && selIds.includes(o.id)}>{o.code} — {o.name}</option>)}
                  </select>
                </label>
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="cap" /></span>
                  <Chip tone="indigo">{s.code}</Chip>
                </div>
                <h2 className="mt-3 text-lg leading-snug [overflow-wrap:anywhere]">{s.name}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><Icon n="pin" className="size-4" />{s.region ?? "—"} · {s.code}</p>
                <hr className="my-4 border-line" />
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Ngành minh họa</p>
                <p className="font-semibold">{s.highlightMajor ?? "—"}</p>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">Điểm mẫu 2025</p>
                <p className="font-mono text-4xl font-bold text-indigo-brand">{fmtScore(s.highlightScore)}</p>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">Phương thức</p>
                <p className="font-semibold">{methodLabel(s.highlightMethod)}</p>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">Tổ hợp</p>
                <div className="mt-1 flex flex-wrap gap-1">{s.highlightCombos.length ? s.highlightCombos.map((c) => <Chip key={c}>{c}</Chip>) : <span className="text-slate-400">—</span>}</div>
              </Card>
            );
          })}
        </div>
      </Page>
    );
  }

  /* ---------- List mode (design 6a) ---------- */
  return (
    <Page title="Tra cứu điểm chuẩn & so sánh trường Đại học">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl md:text-5xl">Tra cứu điểm chuẩn Đại học</h1>
        <SampleBadge />
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Tìm trường</span>
          <Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên trường, mã trường (BKA, QHI...) hoặc ngành..."
            className="h-12 w-full rounded-xl border border-line bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-indigo-brand focus:bg-white" />
        </label>
        {items && (
          <button type="button" onClick={() => setFavOnly((v) => !v)} aria-pressed={favOnly}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold ${favOnly ? "border-coral bg-red-50 text-coral" : "border-line bg-white hover:bg-slate-50"}`}>
            <Icon n="bookmark" className="size-4" fill={favOnly} />Trường yêu thích ({items.schools.length})
          </button>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 items-center gap-2 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap">
        <Select label="Khu vực" value={region} onChange={setRegion} options={["Tất cả", ...regions]} />
        <Select label="Ngành" value={major} onChange={setMajor} options={majorOptions} />
        <Select label="Phương thức" value={method} onChange={setMethod} options={METHODS} />
        <Select label="Mức điểm" value={band} onChange={setBand} options={SCORE_BANDS} />
        <span className="text-sm text-slate-500 sm:ml-auto">Hiển thị {displayed.length}/{total} trường</span>
        <button type="button" onClick={resetFilters} className="inline-flex min-h-11 items-center justify-end gap-1.5 text-sm font-bold text-indigo-brand hover:underline"><Icon n="trend" className="size-4" />Đặt lại</button>
      </div>

      {schools === null ? (
        <Card className="mt-6 p-10 text-center text-slate-500">Đang tải danh sách trường…</Card>
      ) : displayed.length === 0 ? (
        <Card className="mt-6 flex flex-col items-center gap-3 p-12 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="cap" /></span>
          <h2 className="text-xl">{favOnly && !listError && !items.schools.length ? "Chưa có trường yêu thích" : "Chưa có dữ liệu trường"}</h2>
          <p className="max-w-sm text-sm text-slate-500">
            {listError ? listError : favOnly && !items.schools.length ? "Bấm biểu tượng đánh dấu ở mỗi trường để theo dõi." : (region !== "Tất cả" || q.trim() || band !== "Mọi mức" || major !== "Tất cả" || method !== "Tất cả" || favOnly) ? "Không tìm thấy trường phù hợp. Thử bỏ bớt điều kiện lọc." : "Dữ liệu điểm chuẩn trường đại học sẽ sớm được cập nhật."}
          </p>
        </Card>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {displayed.map((s) => {
            const selected = selIds.includes(s.id);
            return (
              <Card as="article" key={s.id} className="flex flex-col p-6 transition hover:border-indigo-brand">
                <div className="flex items-start justify-between">
                  <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="cap" /></span>
                  <button type="button" onClick={() => void toggle("schools", s.code)} aria-pressed={isSaved("schools", s.code)} aria-label={`Yêu thích ${s.name}`}
                    className={`grid size-11 place-items-center rounded-xl border border-line ${isSaved("schools", s.code) ? "bg-red-50 text-coral" : "text-slate-400 hover:bg-slate-50"}`}>
                    <Icon n="bookmark" className="size-4" fill={isSaved("schools", s.code)} />
                  </button>
                </div>
                <h3 className="mt-4 text-xl leading-snug">{s.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><Icon n="pin" className="size-4" />{s.region ?? "—"} · <span className="font-bold text-ink">{s.code}</span></p>

                <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Ngành minh họa</p>
                    <p className="font-semibold">{s.highlightMajor ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Điểm mẫu 2025</p>
                    <p className="font-mono text-lg font-bold text-indigo-brand">{fmtScore(s.highlightScore)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Phương thức</p>
                    <p className="font-semibold">{methodLabel(s.highlightMethod)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Tổ hợp</p>
                    <div className="mt-0.5 flex flex-wrap gap-1">{s.highlightCombos.length ? s.highlightCombos.map((c) => <Chip key={c}>{c}</Chip>) : <span className="text-slate-400">—</span>}</div>
                  </div>
                </div>

                <div className="mt-5 flex gap-2">
                  <a href={`#/tra-cuu/${encodeURIComponent(s.code)}`} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-brand py-2.5 text-sm font-bold text-white hover:bg-indigo-700">Chi tiết <Icon n="right" className="size-4" /></a>
                  <button type="button" onClick={() => toggleSel(s.id)} aria-pressed={selected} disabled={!selected && selIds.length >= 3}
                    className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 ${selected ? "border-indigo-brand bg-indigo-50 text-indigo-brand" : "border-line bg-white hover:bg-slate-50"}`}>
                    <Icon n={selected ? "check" : "plus"} className="size-4" />So sánh
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {selIds.length > 0 && (
        <Card className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] mt-6 flex flex-wrap items-center gap-2 p-3 shadow-lg sm:gap-3 sm:p-4">
          <span className="text-sm font-bold">Đã chọn {selIds.length}/3 trường:</span>
          <div className="flex flex-wrap gap-1.5">{selIds.map((id) => <Chip key={id} tone="indigo">{byId(id)?.code ?? id}</Chip>)}</div>
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={() => setSelIds([])} className="min-h-11 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold hover:bg-slate-50">Bỏ chọn</button>
            <button type="button" onClick={() => setMode("compare")} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-indigo-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"><Icon n="trend" className="size-4" />So sánh trường</button>
          </div>
        </Card>
      )}
    </Page>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="inline-flex min-w-0">
      <span className="sr-only">{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full truncate sm:max-w-[13rem] rounded-xl border border-line bg-white px-3 text-sm font-semibold outline-none focus:border-indigo-brand">
        {options.map((o) => <option key={o} value={o}>{label}: {o}</option>)}
      </select>
    </label>
  );
}
