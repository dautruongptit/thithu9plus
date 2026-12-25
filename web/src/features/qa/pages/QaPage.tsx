import { useState } from "react";
import { Card, Chip, Crumbs, Icon, Page } from "@/components/common";

const TAGS = ["#Toan12", "#ReviewNganh", "#Ly11", "#Hoa10", "#TuyenSinh2026", "#IELTS"];
const BOARD = [["Bảo Ngọc", 4820], ["Đức Anh", 4110], ["Thu Trang", 3560], ["Quang Huy", 2990]] as const;
const POSTS = [
  { u: "Minh Châu · Lớp 12A3", tag: "#Toan12", t: "Cách xác định số điểm cực trị của hàm hợp y = f(x² − 2x)?", b: "Em có đồ thị f'(x) nhưng không biết cách biện luận nghiệm bội chẵn. Mọi người giúp em với ạ.", up: 128, c: 24, solved: true, img: true },
  { u: "Tuấn Kiệt · Lớp 11", tag: "#Ly11", t: "Phân biệt dao động cưỡng bức và cộng hưởng", b: "Hai khái niệm này đều liên quan tần số ngoại lực, thi hay hỏi nhầm.", up: 86, c: 12, solved: true, img: false },
  { u: "Hà My · Lớp 12", tag: "#ReviewNganh", t: "Review ngành Khoa học máy tính: học gì, ra làm gì?", b: "Mình mới phỏng vấn anh chị năm 3 và tổng hợp lại, mọi người xem thử nhé.", up: 214, c: 61, solved: false, img: false },
];

export default function QaPage() {
  const [votes, setVotes] = useState<Record<number, boolean>>({});
  const [tag, setTag] = useState("");
  const list = POSTS.filter((p) => !tag || p.tag === tag);
  return (
    <Page title="Cộng đồng hỏi đáp học tập">
      <Crumbs items={[["Trang chủ", "#/"], ["Cộng đồng Q&A"]]} />
      <h1 className="text-3xl md:text-5xl">Cộng đồng hỏi đáp</h1>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Chủ đề">
        {TAGS.map((t) => <button key={t} aria-pressed={tag === t} onClick={() => setTag(tag === t ? "" : t)} className={`min-h-11 shrink-0 rounded-full border px-4 py-2 text-sm font-bold ${tag === t ? "border-indigo-brand bg-indigo-brand text-white" : "border-line bg-white"}`}>{t}</button>)}
      </div>
      <div className="mt-4 grid gap-6 pb-20 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-8" aria-label="Bảng tin">
          {list.map((p, i) => (
            <Card as="article" key={p.t} className="p-5 md:p-6">
              <div className="flex flex-wrap items-center gap-2 text-sm"><span className="grid size-8 place-items-center rounded-full bg-indigo-50 text-xs font-extrabold text-indigo-brand">{p.u[0]}</span><span className="font-semibold">{p.u}</span><Chip tone="indigo">{p.tag}</Chip>{p.solved && <Chip tone="mint"><Icon n="check" className="size-3" />Đã có lời giải chuẩn</Chip>}</div>
              <h2 className="mt-3 text-xl leading-snug">{p.t}</h2>
              <p className="mt-2 text-slate-600">{p.b}</p>
              {p.img && <div className="mt-3 grid h-44 place-items-center rounded-2xl border border-line bg-slate-50 font-mono text-slate-500"><div className="text-center"><Icon n="camera" className="mx-auto mb-1 size-6" />anh-de-bai.jpg · y = f'(x)</div></div>}
              <div className="mt-4 flex items-center gap-3">
                <button aria-pressed={!!votes[i]} onClick={() => setVotes({ ...votes, [i]: !votes[i] })} className={`flex items-center gap-1.5 min-h-11 rounded-full border px-3.5 py-2 text-sm font-extrabold ${votes[i] ? "border-mint bg-mint" : "border-line"}`}><Icon n="up" className="size-4" />{p.up + (votes[i] ? 1 : 0)}</button>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-500"><Icon n="chat" className="size-4" />{p.c} trả lời</span>
              </div>
            </Card>
          ))}
        </section>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4 lg:h-fit">
          <Card className="p-6">
            <h2 className="text-lg">Top đóng góp tuần</h2>
            <ol className="mt-4 space-y-3">{BOARD.map(([n, x], i) => <li key={n} className="flex items-center gap-3"><span className={`grid size-8 place-items-center rounded-full font-mono text-sm font-bold ${i === 0 ? "bg-mint" : "bg-slate-100"}`}>{i + 1}</span><span className="flex-1 font-semibold">{n}</span><span className="font-mono text-sm text-slate-500">{x} XP</span></li>)}</ol>
          </Card>
          <Card className="p-6"><h2 className="text-lg">Đang thịnh hành</h2><ul className="mt-3 space-y-2 text-sm font-semibold text-indigo-brand">{TAGS.slice(0, 4).map((t) => <li key={t}>{t}</li>)}</ul></Card>
        </aside>
      </div>
      <button className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full bg-mint px-6 py-4 text-sm font-extrabold text-ink shadow-xl shadow-mint/40 transition hover:brightness-95 md:left-auto md:right-8 md:translate-x-0"><Icon n="camera" />Đặt câu hỏi (Chụp ảnh giải nhanh)</button>
    </Page>
  );
}
