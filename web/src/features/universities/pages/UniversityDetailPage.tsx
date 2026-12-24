import { useEffect, useState } from "react";
import { Card, Chip, Icon, Page } from "@/components/common";
import { api, ApiError, type School } from "@/lib/api";

/** Reads the school code from the hash: #/tra-cuu/BKA -> "BKA". */
function useCodeFromHash(): string {
  const parse = () => decodeURIComponent((location.hash.replace(/^#/, "").split("/")[2] ?? "").trim());
  const [code, setCode] = useState(parse);
  useEffect(() => {
    const f = () => setCode(parse());
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return code;
}

const SAMPLE = (
  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-700">DỮ LIỆU MẪU</span>
);

function Stat({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <Card className="flex items-center justify-between p-5">
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-1 font-mono text-3xl font-bold">{value}</p>
      </div>
      <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n={icon} /></span>
    </Card>
  );
}

export default function UniversityDetailPage() {
  const code = useCodeFromHash();
  const [school, setSchool] = useState<School | null | undefined>(undefined); // undefined=loading, null=not found
  const [error, setError] = useState<string | null>(null);
  const [fav, setFav] = useState(false);
  const [tab, setTab] = useState<"thpt" | "tsa">("thpt");

  useEffect(() => {
    let active = true;
    setSchool(undefined);
    setError(null);
    api.schools.list({ q: code || undefined })
      .then((list) => {
        if (!active) return;
        const found = list.find((s) => s.code.toLowerCase() === code.toLowerCase()) ?? null;
        setSchool(found);
      })
      .catch((e) => { if (active) { setSchool(null); setError(e instanceof ApiError ? e.message : "Không tải được dữ liệu trường."); } });
    return () => { active = false; };
  }, [code]);

  const scores = school?.scores ?? [];
  const highest = scores.length ? Math.max(...scores).toFixed(1).replace(".", ",") : "—";
  const popular = scores.length ? `${Math.min(...scores).toFixed(1).replace(".", ",")} – ${Math.max(...scores).toFixed(1).replace(".", ",")}` : "—";

  return (
    <Page title={school ? `Chi tiết ${school.name}` : "Chi tiết trường"}>
      <div className="flex items-center justify-between">
        <a href="#/tra-cuu" className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-sm font-bold hover:bg-slate-50">
          <Icon n="left" className="size-4" />Danh sách trường
        </a>
        {SAMPLE}
      </div>

      {school === undefined ? (
        <Card className="mt-6 p-10 text-center text-slate-500">Đang tải dữ liệu trường…</Card>
      ) : school === null ? (
        <Card className="mt-6 flex flex-col items-center gap-3 p-12 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="cap" /></span>
          <h1 className="text-xl">Chưa có dữ liệu cho trường {code ? `"${code}"` : "này"}</h1>
          <p className="max-w-md text-sm text-slate-500">{error ?? "Dữ liệu điểm chuẩn các trường sẽ sớm được cập nhật. Quay lại danh sách để xem các trường khác."}</p>
        </Card>
      ) : (
        <>
          {/* Header */}
          <Card className="mt-6 p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex gap-4">
                <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="cap" /></span>
                <div>
                  <Chip tone="indigo">{school.code}</Chip>
                  <h1 className="mt-2 text-2xl md:text-3xl">{school.name}</h1>
                  {school.region && <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><Icon n="pin" className="size-4" />{school.region}</p>}
                </div>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setFav((f) => !f)} aria-pressed={fav}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold ${fav ? "border-coral bg-red-50 text-coral" : "border-line bg-white hover:bg-slate-50"}`}>
                  <Icon n="bookmark" className="size-4" fill={fav} />Yêu thích
                </button>
                <a href="#/tra-cuu" className="inline-flex items-center gap-2 rounded-xl bg-indigo-brand px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
                  <Icon n="trend" className="size-4" />So sánh trường
                </a>
              </div>
            </div>
            {school.description && <p className="mt-4 text-sm text-slate-600">{school.description}</p>}
          </Card>

          {/* Stat boxes (from real scores where available) */}
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Stat icon="trend" label="Điểm chuẩn cao nhất" value={highest} />
            <Stat icon="cal" label="Mức điểm phổ biến" value={popular} />
            <Stat icon="filter" label="Tổ hợp xét tuyển chính" value="—" />
          </div>

          {/* Per-major benchmark table — not in the API yet -> empty state */}
          <Card className="mt-6 p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-xl">Bảng điểm chuẩn các ngành {SAMPLE}</h2>
                <p className="mt-1 text-sm text-slate-500">Tra cứu theo tên ngành, mã ngành hoặc phương thức xét tuyển.</p>
              </div>
              <div className="inline-flex rounded-xl border border-line bg-slate-50 p-1">
                <button type="button" aria-pressed={tab === "thpt"} onClick={() => setTab("thpt")} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${tab === "thpt" ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>Điểm thi THPT</button>
                <button type="button" aria-pressed={tab === "tsa"} onClick={() => setTab("tsa")} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${tab === "tsa" ? "bg-white text-indigo-brand shadow-sm" : "text-slate-500"}`}>Đánh giá tư duy (TSA)</button>
              </div>
            </div>
            <label className="relative mt-4 block max-w-sm">
              <span className="sr-only">Tìm ngành</span>
              <Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input disabled placeholder="Tìm tên ngành hoặc mã ngành (IT1, EE2...)" className="h-11 w-full rounded-xl border border-line bg-slate-50 pl-9 pr-3 text-sm outline-none" />
            </label>
            <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line py-12 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="file" /></span>
              <p className="text-base font-bold">Chưa có dữ liệu điểm chuẩn theo ngành</p>
              <p className="max-w-sm text-sm text-slate-500">Bảng điểm chuẩn từng ngành ({tab === "thpt" ? "Điểm thi THPT" : "Đánh giá tư duy"}) sẽ được cập nhật khi có nguồn dữ liệu chính thức.</p>
            </div>
          </Card>
        </>
      )}
    </Page>
  );
}
