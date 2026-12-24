import { useState } from "react";
import { Card, Chip, Crumbs, Icon, Page } from "@/components/common";

const U = [
  { n: "ĐH Bách khoa Hà Nội", s: "BKA", reg: "Miền Bắc", pts: [26.2, 27.1, 27.6], fee: "28-35 triệu/năm", job: 96, rv: "4.6", q: "Môi trường cạnh tranh, cơ hội thực tập lớn." },
  { n: "ĐH Kinh tế Quốc dân", s: "NEU", reg: "Miền Bắc", pts: [25.8, 26.4, 26.9], fee: "20-28 triệu/năm", job: 94, rv: "4.4", q: "Mạng lưới cựu sinh viên rộng." },
  { n: "ĐH Công nghệ - ĐHQGHN", s: "UET", reg: "Miền Bắc", pts: [25.9, 26.5, 27.3], fee: "30-40 triệu/năm", job: 97, rv: "4.5", q: "Mạnh về CNTT, nhiều cơ hội nghiên cứu." },
];

function Spark({ p }: { p: number[] }) {
  const min = 24, max = 28;
  const pts = p.map((v, i) => `${10 + i * 50},${50 - ((v - min) / (max - min)) * 40}`).join(" ");
  return (
    <svg viewBox="0 0 120 60" className="mx-auto h-16 w-32" role="img" aria-label={`Điểm chuẩn 3 năm: ${p.join(", ")}`}>
      <polyline points={pts} fill="none" stroke="#4F46E5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {p.map((v, i) => <circle key={i} cx={10 + i * 50} cy={50 - ((v - min) / (max - min)) * 40} r="3.5" fill={i === 2 ? "#CCFF00" : "#4F46E5"} stroke="#4F46E5" strokeWidth="2" />)}
    </svg>
  );
}

export default function UniversitiesPage() {
  const [sel, setSel] = useState([0, 1, 2]);
  const tog = (i: number) => setSel(sel.includes(i) ? sel.filter((x) => x !== i) : sel.length < 3 ? [...sel, i] : sel);
  const rows: [string, (u: (typeof U)[0]) => React.ReactNode][] = [
    ["Điểm chuẩn 3 năm (2025-2027)", (u) => <><Spark p={u.pts} /><p className="font-mono font-bold">{u.pts.join(" → ")}</p></>],
    ["Học phí", (u) => <span className="font-semibold">{u.fee}</span>],
    ["Tỉ lệ có việc làm", (u) => <><span className="font-mono text-2xl font-bold text-mint">{u.job}%</span><div className="mx-auto mt-2 h-2 w-24 rounded-full bg-slate-100"><div className="h-full rounded-full bg-mint" style={{ width: `${u.job}%` }} /></div></>],
    ["Đánh giá sinh viên", (u) => <><p className="font-bold">★ {u.rv}/5</p><p className="mx-auto mt-1 max-w-48 text-sm text-slate-500">"{u.q}"</p></>],
  ];
  return (
    <Page title="Tra cứu điểm chuẩn & so sánh trường Đại học">
      <Crumbs items={[["Trang chủ", "#/"], ["Tra cứu & So sánh trường"]]} />
      <h1 className="text-3xl md:text-5xl">Tra cứu & So sánh trường Đại học</h1>
      <Card className="mt-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="relative lg:col-span-2"><span className="sr-only">Tìm trường</span><Icon n="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input placeholder="Tìm trường hoặc ngành..." className="h-12 w-full rounded-xl border border-line pl-10 pr-3 outline-none focus:border-indigo-brand" /></label>
        {[["Khu vực", ["Tất cả", "Miền Bắc", "Miền Trung", "Miền Nam"]], ["Khối thi", ["A00", "A01", "B00", "D01"]], ["Điểm chuẩn", ["≥ 28", "25 - 28", "< 25"]]].map(([l, o]) => (
          <label key={l as string}><span className="sr-only">{l as string}</span><select aria-label={l as string} className="h-12 w-full rounded-xl border border-line bg-white px-3 font-semibold outline-none focus:border-indigo-brand"><option>{l as string}</option>{(o as string[]).map((x) => <option key={x}>{x}</option>)}</select></label>
        ))}
      </Card>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Chọn trường so sánh (tối đa 3)">
        {U.map((u, i) => <button key={u.s} aria-pressed={sel.includes(i)} onClick={() => tog(i)} className={`rounded-full border px-4 py-2 text-sm font-bold ${sel.includes(i) ? "border-indigo-brand bg-indigo-brand text-white" : "border-line bg-white"}`}>{u.s}</button>)}
        <span className="self-center text-xs text-slate-500">Tối đa 3 trường</span>
      </div>
      <Card className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-center">
          <caption className="sr-only">Bảng so sánh trường Đại học</caption>
          <thead><tr className="border-b border-line"><th scope="col" className="w-44 p-4 text-left text-sm text-slate-500">Tiêu chí</th>
            {sel.map((i) => <th key={i} scope="col" className="p-4"><span className="mx-auto mb-2 grid size-14 place-items-center rounded-2xl bg-indigo-brand font-extrabold text-mint">{U[i].s}</span><span className="block text-base">{U[i].n}</span><Chip>{U[i].reg}</Chip></th>)}</tr></thead>
          <tbody>{rows.map(([l, f]) => <tr key={l} className="border-b border-line last:border-0"><th scope="row" className="p-4 text-left text-sm font-bold text-slate-600">{l}</th>{sel.map((i) => <td key={i} className="p-4 align-top">{f(U[i])}</td>)}</tr>)}</tbody>
        </table>
      </Card>
    </Page>
  );
}
