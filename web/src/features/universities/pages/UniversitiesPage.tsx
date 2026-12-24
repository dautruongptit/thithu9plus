import { useEffect, useState, type ReactNode } from "react";
import { Card, Chip, Crumbs, Icon, Page } from "@/components/common";
import { api, ApiError, type School } from "@/lib/api";

const REGIONS = ["Tất cả", "Miền Bắc", "Miền Trung", "Miền Nam"];

/** Small line chart of benchmark scores; scales to the data it is given. */
function Spark({ p }: { p: number[] }) {
  if (!p || p.length === 0) return <p className="text-sm text-slate-400">—</p>;
  const min = Math.min(...p) - 0.5;
  const max = Math.max(...p) + 0.5;
  const span = max - min || 1;
  const step = p.length > 1 ? 100 / (p.length - 1) : 0;
  const xy = (v: number, i: number) => [10 + i * step, 50 - ((v - min) / span) * 40] as const;
  const pts = p.map((v, i) => xy(v, i).join(",")).join(" ");
  return (
    <svg viewBox="0 0 120 60" className="mx-auto h-16 w-32" role="img" aria-label={`Điểm chuẩn: ${p.join(", ")}`}>
      <polyline points={pts} fill="none" stroke="#4F46E5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {p.map((v, i) => {
        const [cx, cy] = xy(v, i);
        return <circle key={i} cx={cx} cy={cy} r="3.5" fill={i === p.length - 1 ? "#10b981" : "#4F46E5"} stroke="#4F46E5" strokeWidth="2" />;
      })}
    </svg>
  );
}

export default function UniversitiesPage() {
  const [region, setRegion] = useState("Tất cả");
  const [q, setQ] = useState("");
  const [schools, setSchools] = useState<School[] | null>(null); // null = loading
  const [listError, setListError] = useState<string | null>(null);
  const [selIds, setSelIds] = useState<number[]>([]);
  const [compared, setCompared] = useState<School[]>([]);

  // Load the list; reconcile the current selection (default to first 3).
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setSchools(null);
      setListError(null);
      api.schools
        .list({ region: region !== "Tất cả" ? region : undefined, q: q.trim() || undefined })
        .then((d) => {
          if (!active) return;
          setSchools(d);
          const ids = d.map((s) => s.id);
          setSelIds((prev) => {
            const keep = prev.filter((id) => ids.includes(id));
            return keep.length ? keep : d.slice(0, 3).map((s) => s.id);
          });
        })
        .catch((e) => {
          if (!active) return;
          setSchools([]);
          setListError(e instanceof ApiError ? e.message : "Không tải được danh sách trường.");
        });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [region, q]);

  // Fetch the comparison via the dedicated endpoint whenever selection changes.
  useEffect(() => {
    let active = true;
    if (selIds.length === 0) {
      setCompared([]);
      return;
    }
    api.schools.compare(selIds)
      .then((d) => { if (active) setCompared(d); })
      .catch(() => { if (active) setCompared([]); });
    return () => { active = false; };
  }, [selIds]);

  const tog = (id: number) =>
    setSelIds(selIds.includes(id) ? selIds.filter((x) => x !== id) : selIds.length < 3 ? [...selIds, id] : selIds);

  const rows: [string, (u: School) => ReactNode][] = [
    ["Điểm chuẩn các năm", (u) => <>
      <Spark p={u.scores} />
      {u.scores.length > 0 && <p className="font-mono font-bold">{u.scores.join(" → ")}</p>}
    </>],
    ["Học phí", (u) => <span className="font-semibold">{u.tuition ?? "—"}</span>],
    ["Tỉ lệ có việc làm", (u) => u.employmentRate != null ? <>
      <span className="font-mono text-2xl font-bold text-mint">{u.employmentRate}%</span>
      <div className="mx-auto mt-2 h-2 w-24 rounded-full bg-slate-100"><div className="h-full rounded-full bg-mint" style={{ width: `${u.employmentRate}%` }} /></div>
    </> : <span className="text-slate-400">—</span>],
    ["Đánh giá sinh viên", (u) => <>
      <p className="font-bold">★ {u.rating != null ? `${u.rating}/5` : "—"}</p>
      {u.review && <p className="mx-auto mt-1 max-w-48 text-sm text-slate-500">"{u.review}"</p>}
    </>],
  ];

  return (
    <Page title="Tra cứu điểm chuẩn & so sánh trường Đại học">
      <Crumbs items={[["Trang chủ", "#/"], ["Tra cứu & So sánh trường"]]} />
      <h1 className="text-3xl md:text-5xl">Tra cứu & So sánh trường Đại học</h1>
      <Card className="mt-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="relative lg:col-span-2">
          <span className="sr-only">Tìm trường</span>
          <Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm trường hoặc mã trường..."
            className="h-12 w-full rounded-xl border border-line pl-10 pr-3 outline-none focus:border-indigo-brand" />
        </label>
        <label>
          <span className="sr-only">Khu vực</span>
          <select aria-label="Khu vực" value={region} onChange={(e) => setRegion(e.target.value)}
            className="h-12 w-full rounded-xl border border-line bg-white px-3 font-semibold outline-none focus:border-indigo-brand">
            {REGIONS.map((r) => <option key={r} value={r}>{r === "Tất cả" ? "Khu vực" : r}</option>)}
          </select>
        </label>
        {[["Khối thi", ["A00", "A01", "B00", "D01"]], ["Điểm chuẩn", ["≥ 28", "25 - 28", "< 25"]]].map(([l, o]) => (
          <label key={l as string}>
            <span className="sr-only">{l as string}</span>
            <select aria-label={l as string} className="h-12 w-full rounded-xl border border-line bg-white px-3 font-semibold outline-none focus:border-indigo-brand">
              <option>{l as string}</option>{(o as string[]).map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
        ))}
      </Card>

      {schools === null ? (
        <Card className="mt-4 p-10 text-center text-slate-500">Đang tải danh sách trường…</Card>
      ) : schools.length === 0 ? (
        <Card className="mt-4 flex flex-col items-center gap-3 p-12 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-brand"><Icon n="cap" /></span>
          <h2 className="text-xl">Chưa có dữ liệu trường</h2>
          <p className="max-w-sm text-sm text-slate-500">
            {listError ? listError : (region !== "Tất cả" || q.trim()) ? "Không tìm thấy trường phù hợp. Thử bỏ bớt điều kiện lọc." : "Dữ liệu trường đại học sẽ sớm được cập nhật."}
          </p>
        </Card>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Chọn trường so sánh (tối đa 3)">
            {schools.map((u) => (
              <button key={u.id} aria-pressed={selIds.includes(u.id)} onClick={() => tog(u.id)}
                className={`rounded-full border px-4 py-2 text-sm font-bold ${selIds.includes(u.id) ? "border-indigo-brand bg-indigo-brand text-white" : "border-line bg-white"}`}>
                {u.code}
              </button>
            ))}
            <span className="self-center text-xs text-slate-500">Tối đa 3 trường</span>
          </div>
          {compared.length === 0 ? (
            <Card className="mt-4 p-10 text-center text-slate-500">Chọn ít nhất một trường để so sánh.</Card>
          ) : (
            <Card className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-center">
                <caption className="sr-only">Bảng so sánh trường Đại học</caption>
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="w-44 p-4 text-left text-sm text-slate-500">Tiêu chí</th>
                    {compared.map((u) => (
                      <th key={u.id} scope="col" className="p-4">
                        <span className="mx-auto mb-2 grid size-14 place-items-center rounded-2xl bg-indigo-brand font-extrabold text-mint">{u.code}</span>
                        <span className="block text-base">{u.name}</span>
                        {u.region && <Chip>{u.region}</Chip>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([l, f]) => (
                    <tr key={l} className="border-b border-line last:border-0">
                      <th scope="row" className="p-4 text-left text-sm font-bold text-slate-600">{l}</th>
                      {compared.map((u) => <td key={u.id} className="p-4 align-top">{f(u)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}
    </Page>
  );
}
