import { useState } from "react";
import { Card, Crumbs, Icon, Page, btnGhost, btnLime } from "@/components/common";

export default function PricingPage() {
  const [yearly, setYearly] = useState(true);
  const price = (m: number) => (yearly ? Math.round(m * 0.6) : m);
  const tiers = [
    { n: "Miễn phí", p: 0, d: "Để bắt đầu làm quen", f: ["3 đề thi thử mỗi tháng", "Lời giải chi tiết cho 3 đề đầu", "Tài liệu PDF miễn phí", "Có quảng cáo"], cta: "Bắt đầu miễn phí" },
    { n: "Pro Học Bá", p: price(99), d: "Dành cho sĩ tử nghiêm túc", f: ["Thi thử không giới hạn", "Toàn bộ kho PDF Pro", "Không quảng cáo", "Lời giải chi tiết toàn bộ đề", "Phân tích điểm yếu"], hot: true, cta: "Nâng cấp Pro" },
    { n: "Combo Nhóm Bạn", p: price(69), d: "Mỗi bạn, nhóm từ 4 người", f: ["Tất cả quyền lợi Pro", "Phòng thi thử theo nhóm", "Bảng xếp hạng nhóm", "Giảm thêm khi rủ bạn"], cta: "Tạo nhóm học" },
  ];
  return (
    <Page title="Gói thành viên">
      <Crumbs items={[["Trang chủ", "#/"], ["Gói thành viên"]]} />
      <div className="text-center">
        <h1 className="text-3xl md:text-5xl">Chọn gói học phù hợp với bạn</h1>
        <p className="mt-3 text-slate-600">Hủy bất cứ lúc nào. Hoàn tiền trong 7 ngày.</p>
        <div className="mx-auto mt-6 inline-flex rounded-2xl border border-line bg-white p-1" role="group" aria-label="Chu kỳ thanh toán">
          <button aria-pressed={!yearly} onClick={() => setYearly(false)} className={`min-h-11 rounded-xl px-5 py-2.5 text-sm font-bold ${!yearly ? "bg-ink text-white" : ""}`}>Theo tháng</button>
          <button aria-pressed={yearly} onClick={() => setYearly(true)} className={`flex items-center gap-2 min-h-11 rounded-xl px-5 py-2.5 text-sm font-bold ${yearly ? "bg-ink text-white" : ""}`}>Theo năm <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-extrabold text-ink">-40%</span></button>
        </div>
      </div>
      <div className="mt-10 grid items-stretch gap-5 md:grid-cols-3">
        {tiers.map((t) => (
          <Card as="article" key={t.n} className={`relative flex flex-col p-7 ${t.hot ? "!border-2 !border-indigo-brand md:-translate-y-3" : ""}`}>
            {t.hot && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-brand px-4 py-1 text-xs font-extrabold text-white">Phổ biến nhất</span>}
            <h2 className="text-xl">{t.n}</h2>
            <p className="text-sm text-slate-500">{t.d}</p>
            <p className="mt-5"><span className="font-mono text-4xl font-bold">{t.p === 0 ? "0đ" : t.p + "k"}</span>{t.p > 0 && <span className="text-sm text-slate-500"> /tháng</span>}</p>
            <ul className="my-6 flex-1 space-y-3">{t.f.map((x) => <li key={x} className="flex items-start gap-2.5 text-sm font-semibold"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-mint text-white"><Icon n="check" className="size-3" /></span>{x}</li>)}</ul>
            <button className={t.hot ? btnLime : btnGhost}>{t.hot && <Icon n="crown" className="size-4" />}{t.cta}</button>
          </Card>
        ))}
      </div>
    </Page>
  );
}
