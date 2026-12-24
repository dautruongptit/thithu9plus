import { useState } from "react";
import { Card, Chip, Crumbs, Icon, Page, btnLime } from "@/components/common";

const FILTERS: [string, string[]][] = [
  ["Lớp", ["Lớp 10", "Lớp 11", "Lớp 12"]],
  ["Môn", ["Toán", "Vật lý", "Hóa học", "Tiếng Anh"]],
  ["Chuyên đề", ["Hàm số", "Tích phân", "Hình học Oxyz", "Xác suất"]],
  ["Loại tài liệu", ["Lý thuyết", "Bài tập", "Đề thi", "Sơ đồ tư duy"]],
  ["Gói", ["Free", "Pro"]],
];
const DOCS = [
  ["Tổng ôn Hàm số & Đồ thị 12", "Thầy Minh Khoa", 18420, 6310, false],
  ["Tuyển tập 500 bài Tích phân", "Cô Lan Anh", 25100, 9020, true],
  ["Hình học Oxyz - Sơ đồ tư duy", "Nguyễn Hải Đăng", 9870, 3120, false],
  ["Xác suất có điều kiện: Lý thuyết", "Thầy Quốc Việt", 7340, 2410, false],
  ["Đề cương HK1 Toán 12", "Tổ Toán THPT Chu Văn An", 14200, 5200, false],
  ["Chuyên đề Số phức nâng cao", "Cô Thu Hà", 11030, 3980, true],
];
const fmt = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1) + "k" : n);

export default function DocsPage() {
  const [sel, setSel] = useState<Set<string>>(new Set(["Lớp 12", "Toán"]));
  const [saved, setSaved] = useState<Set<number>>(new Set());
  const [fo, setFo] = useState(false);
  const tog = (v: string) => { const n = new Set(sel); n.has(v) ? n.delete(v) : n.add(v); setSel(n); };

  const Filters = (
    <div className="space-y-6">
      {FILTERS.map(([t, os]) => (
        <fieldset key={t}>
          <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{t}</legend>
          <div className="flex flex-wrap gap-2">
            {os.map((o) => <button key={o} aria-pressed={sel.has(o)} onClick={() => tog(o)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${sel.has(o) ? "border-indigo-brand bg-indigo-brand text-white" : "border-line bg-white hover:border-indigo-300"}`}>{o}</button>)}
          </div>
        </fieldset>
      ))}
    </div>
  );

  return (
    <Page title="Kho tài liệu PDF Toán lớp 12">
      <Crumbs items={[["Trang chủ", "#/"], ["Tài liệu", "#/tai-lieu"], ["Lớp 12", "#/tai-lieu"], ["Toán"]]} />
      <h1 className="text-3xl md:text-5xl">Tài liệu PDF Toán lớp 12</h1>
      <p className="mt-2 text-slate-600">2,480 tài liệu được kiểm duyệt bởi giáo viên và cộng đồng.</p>
      <button onClick={() => setFo(!fo)} className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold lg:hidden"><Icon n="filter" className="size-4" />Bộ lọc ({sel.size})</button>
      {fo && <Card className="mt-3 p-5 lg:hidden">{Filters}</Card>}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <Card as="aside" className="hidden h-fit p-6 lg:sticky lg:top-24 lg:col-span-3 lg:block"><h2 className="mb-5 text-lg">Bộ lọc</h2>{Filters}</Card>
        <section className="lg:col-span-9" aria-label="Danh sách tài liệu">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {DOCS.map(([t, a, v, d, pro], i) => (
              <Card as="article" key={t as string} className="group flex flex-col p-4 transition hover:border-indigo-brand">
                <div className="relative aspect-[1/1.2] overflow-hidden rounded-xl border border-line bg-white p-4">
                  <div className="space-y-1.5">
                    <div className="h-2 w-2/3 rounded bg-indigo-brand" />
                    {Array.from({ length: 9 }).map((_, k) => <div key={k} className="h-1 rounded bg-slate-200" style={{ width: `${95 - ((k * 17) % 40)}%` }} />)}
                    <div className="my-2 rounded bg-indigo-50 py-2 text-center font-mono text-[11px] text-indigo-800">∫ f(x)dx = F(x) + C</div>
                    {Array.from({ length: 6 }).map((_, k) => <div key={k} className="h-1 rounded bg-slate-200" style={{ width: `${90 - ((k * 23) % 45)}%` }} />)}
                  </div>
                  <span className="absolute left-3 top-3 rounded bg-coral px-1.5 py-0.5 text-[9px] font-extrabold text-white">PDF</span>
                  <span className="absolute right-3 top-3"><Chip tone={pro ? "indigo" : "mint"}>{pro ? "Pro" : "Free"}</Chip></span>
                </div>
                <h3 className="mt-4 text-base leading-snug">{t as string}</h3>
                <p className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-slate-500"><span className="grid size-5 place-items-center rounded-full bg-mint text-[9px] font-extrabold text-ink">{(a as string)[0]}</span>{a as string}<Icon n="check" className="size-3.5 text-mint" /></p>
                <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><Icon n="eye" className="size-4" />{fmt(v as number)}</span>
                  <span className="flex items-center gap-1"><Icon n="down" className="size-4" />{fmt(d as number)}</span>
                  <button onClick={() => { const n = new Set(saved); n.has(i) ? n.delete(i) : n.add(i); setSaved(n); }} aria-pressed={saved.has(i)} aria-label="Lưu tài liệu" className={`ml-auto grid size-9 place-items-center rounded-xl border border-line ${saved.has(i) ? "bg-indigo-brand text-white" : ""}`}><Icon n="bookmark" className="size-4" fill={saved.has(i)} /></button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button className="rounded-xl border border-line py-2.5 text-sm font-bold hover:bg-slate-50">Xem trước</button>
                  <button className="rounded-xl bg-indigo-brand py-2.5 text-sm font-bold text-white hover:bg-indigo-700">Tải PDF</button>
                </div>
              </Card>
            ))}
          </div>
          <Card className="mt-6 flex flex-col items-start gap-4 !border-0 bg-ink p-6 text-white md:flex-row md:items-center md:p-8">
            <div className="flex-1"><h2 className="text-2xl">Đóng góp tài liệu nhận điểm thưởng</h2><p className="mt-1 text-sm text-slate-300">Mỗi tài liệu được duyệt +50 XP, đổi được tháng Pro miễn phí.</p></div>
            <button className={btnLime}><Icon n="plus" className="size-4" />Đóng góp ngay</button>
          </Card>
        </section>
      </div>
    </Page>
  );
}
