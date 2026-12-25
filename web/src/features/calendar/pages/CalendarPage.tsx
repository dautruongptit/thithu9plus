import { useEffect, useState } from "react";
import { Card, Crumbs, Icon, Page } from "@/components/common";
import { pad } from "@/utils/format";

const DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
type K = "exam" | "card" | "doc";
const KIND: Record<K, [string, string]> = { exam: ["Thi thử", "bg-indigo-brand text-white"], card: ["Ôn câu sai", "bg-mint text-ink"], doc: ["Đọc tài liệu", "bg-emerald-100 text-emerald-800"] };
const EV: Record<string, [K, string]> = { "0-1": ["exam", "Toán"], "1-0": ["card", "Hóa"], "2-2": ["doc", "Lý"], "3-1": ["exam", "Anh"], "4-0": ["card", "Toán"], "4-2": ["doc", "Hóa"], "5-1": ["exam", "Đề tổng hợp"], "6-0": ["card", "Ôn tuần"] };
const SLOTS = ["Sáng", "Chiều", "Tối"];

export default function CalendarPage() {
  const [todo, setTodo] = useState([["Làm đề Toán số 12", true], ["Ôn 15 câu sai môn Hóa", false], ["Đọc chuyên đề Tích phân", false]] as [string, boolean][]);
  const [rem, setRem] = useState({ Email: true, App: true, Telegram: false });
  const [sec, setSec] = useState(25 * 60);
  const [run, setRun] = useState(false);
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setSec((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [run]);
  return (
    <Page title="Lịch học & nhắc nhở ôn thi">
      <Crumbs items={[["Trang chủ", "#/"], ["Lịch học & Nhắc nhở"]]} />
      <h1 className="text-3xl md:text-5xl">Lịch học tuần này</h1>
      <div className="mt-6 grid gap-5 lg:grid-cols-12">
        <Card as="section" className="overflow-x-auto p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap gap-2">{(Object.keys(KIND) as K[]).map((k) => <span key={k} className={`rounded-full px-3 py-1 text-xs font-bold ${KIND[k][1]}`}>{KIND[k][0]}</span>)}</div>
          <div className="grid min-w-[560px] grid-cols-[56px_repeat(7,1fr)] gap-2">
            <div />
            {DAYS.map((d) => <div key={d} className="text-center text-sm font-bold text-slate-500">{d}</div>)}
            {SLOTS.map((s, r) => (
              <div key={s} className="contents">
                <div className="self-center text-xs font-bold text-slate-400">{s}</div>
                {DAYS.map((_, c) => { const e = EV[`${c}-${r}`]; return <div key={c} className={`grid h-16 place-items-center rounded-xl p-1 text-center text-[11px] font-bold ${e ? KIND[e[0]][1] : "bg-slate-50"}`}>{e ? e[1] : ""}</div>; })}
              </div>
            ))}
          </div>
        </Card>
        <div className="space-y-5 lg:col-span-4">
          <Card className="!bg-ink p-6 text-white !border-ink" as="section">
            <h2 className="text-lg">Pomodoro</h2>
            <p className="my-4 text-center font-mono text-6xl font-bold text-mint" role="timer">{pad(Math.floor(sec / 60))}:{pad(sec % 60)}</p>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setRun(!run)} className="flex items-center justify-center gap-2 rounded-2xl bg-mint py-3 font-extrabold text-ink"><Icon n={run ? "pause" : "play"} className="size-4" />{run ? "Tạm dừng" : "Bắt đầu"}</button>
              <button onClick={() => { setRun(false); setSec(25 * 60); }} className="rounded-2xl border border-slate-600 py-3 font-bold">Đặt lại</button>
            </div>
          </Card>
          <Card as="section" className="p-6">
            <h2 className="text-lg">Việc cần làm hôm nay</h2>
            <ul className="mt-3 space-y-2">{todo.map(([t, d], i) => <li key={t}><label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl p-2 hover:bg-slate-50"><input type="checkbox" checked={d} onChange={() => setTodo(todo.map((x, j) => (j === i ? [x[0], !x[1]] : x)) as [string, boolean][])} className="size-5 accent-indigo-600" /><span className={`font-semibold ${d ? "text-slate-400 line-through" : ""}`}>{t}</span></label></li>)}</ul>
          </Card>
          <Card as="section" className="p-6">
            <h2 className="text-lg">Nhắc nhở qua</h2>
            {(Object.keys(rem) as (keyof typeof rem)[]).map((k) => (
              <div key={k} className="mt-3 flex items-center justify-between"><span className="font-semibold">{k}</span>
                <button role="switch" aria-checked={rem[k]} aria-label={`Nhắc qua ${k}`} onClick={() => setRem({ ...rem, [k]: !rem[k] })} className={`relative h-7 w-12 rounded-full p-1 transition after:absolute after:-inset-y-2 after:inset-x-0 ${rem[k] ? "bg-mint" : "bg-slate-300"}`}><span className={`block size-5 rounded-full bg-white transition ${rem[k] ? "translate-x-5" : ""}`} /></button>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </Page>
  );
}
