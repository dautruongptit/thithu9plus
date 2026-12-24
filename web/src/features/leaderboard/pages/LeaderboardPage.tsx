import { useState } from "react";
import { Card, Chip, Crumbs, Icon, Page } from "@/components/common";

/**
 * Bảng xếp hạng — ranked sĩ tử board.
 * UI-first: the ranking API does not exist yet, so this renders illustrative
 * data behind a clear "Dữ liệu minh họa" badge. Wire to GET /api/.../leaderboard later.
 */

type Row = { rank: number; name: string; school: string; score: number; exams: number; xp: number };

const SAMPLE: Row[] = [
  { rank: 1, name: "Minh Anh", school: "THPT Chuyên Hà Nội - Amsterdam", score: 9.6, exams: 142, xp: 48200 },
  { rank: 2, name: "Gia Bảo", school: "THPT Lê Hồng Phong", score: 9.5, exams: 130, xp: 46100 },
  { rank: 3, name: "Thu Hà", school: "THPT Chuyên Lê Quý Đôn", score: 9.4, exams: 128, xp: 44800 },
  { rank: 4, name: "Quốc Khánh", school: "THPT Nguyễn Huệ", score: 9.3, exams: 121, xp: 42300 },
  { rank: 5, name: "Ngọc Linh", school: "THPT Chu Văn An", score: 9.2, exams: 118, xp: 41050 },
  { rank: 6, name: "Hoàng Nam", school: "THPT Trần Phú", score: 9.1, exams: 110, xp: 39800 },
  { rank: 7, name: "Phương Vy", school: "THPT Marie Curie", score: 9.0, exams: 104, xp: 38200 },
  { rank: 8, name: "Đức Anh", school: "THPT Kim Liên", score: 8.9, exams: 99, xp: 36900 },
];

const SCOPES = ["Tuần này", "Tháng này", "Mọi lúc"] as const;
const SUBJECTS = ["Tất cả", "Toán", "Vật lí", "Hóa học"] as const;

const PODIUM = ["bg-amber-300 text-ink", "bg-slate-200 text-ink", "bg-orange-300 text-ink"];

function Podium({ rows }: { rows: Row[] }) {
  const order = [rows[1], rows[0], rows[2]].filter(Boolean); // 2 - 1 - 3
  const heights = ["h-24", "h-32", "h-20"];
  return (
    <div className="grid grid-cols-3 items-end gap-3 sm:gap-5">
      {order.map((r, i) => (
        <div key={r.rank} className="flex flex-col items-center">
          <span className="grid size-12 place-items-center rounded-full bg-mint text-sm font-extrabold text-ink">{r.name.split(" ").pop()?.[0] ?? "?"}</span>
          <p className="mt-2 truncate text-center text-sm font-bold">{r.name}</p>
          <p className="text-xs font-bold text-indigo-brand">{r.score.toFixed(1)}</p>
          <div className={`mt-2 w-full rounded-t-2xl ${heights[i]} ${PODIUM[r.rank - 1]} grid place-items-start justify-center pt-2 font-mono text-xl font-extrabold`}>#{r.rank}</div>
        </div>
      ))}
    </div>
  );
}

export default function LeaderboardPage() {
  const [scope, setScope] = useState<(typeof SCOPES)[number]>("Tuần này");
  const [subject, setSubject] = useState<(typeof SUBJECTS)[number]>("Tất cả");

  return (
    <Page title="Bảng xếp hạng sĩ tử">
      <Crumbs items={[["Trang chủ", "#/"], ["Bảng xếp hạng"]]} />
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl md:text-4xl">Bảng xếp hạng sĩ tử</h1>
          <p className="mt-1 text-sm text-slate-500">Cày đề đều tay, leo hạng mỗi tuần. Điểm trung bình & XP tích lũy toàn hệ thống.</p>
        </div>
        <Chip tone="coral">Dữ liệu minh họa</Chip>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <div className="inline-flex rounded-2xl border border-line bg-white p-1">
          {SCOPES.map((s) => (
            <button key={s} onClick={() => setScope(s)} className={`rounded-xl px-3.5 py-2 text-sm font-bold transition ${scope === s ? "bg-indigo-brand text-white" : "text-slate-600 hover:bg-slate-100"}`}>{s}</button>
          ))}
        </div>
        <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-line bg-white p-1">
          {SUBJECTS.map((s) => (
            <button key={s} onClick={() => setSubject(s)} className={`rounded-xl px-3.5 py-2 text-sm font-bold transition ${subject === s ? "bg-mint text-ink" : "text-slate-600 hover:bg-slate-100"}`}>{s}</button>
          ))}
        </div>
      </div>

      <Card className="mt-6 overflow-hidden p-6 md:p-8">
        <Podium rows={SAMPLE.slice(0, 3)} />
      </Card>

      <Card className="mt-5 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3 font-bold">Hạng</th>
              <th className="px-5 py-3 font-bold">Sĩ tử</th>
              <th className="hidden px-5 py-3 font-bold md:table-cell">Điểm TB</th>
              <th className="hidden px-5 py-3 font-bold sm:table-cell">Đề đã làm</th>
              <th className="px-5 py-3 text-right font-bold">XP</th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE.map((r) => (
              <tr key={r.rank} className="border-b border-line last:border-0 hover:bg-slate-50/60">
                <td className="px-5 py-3">
                  <span className={`grid size-8 place-items-center rounded-lg font-mono text-sm font-extrabold ${r.rank <= 3 ? PODIUM[r.rank - 1] : "bg-slate-100 text-slate-600"}`}>{r.rank}</span>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-extrabold text-indigo-brand">{r.name.split(" ").pop()?.[0] ?? "?"}</span>
                    <span className="min-w-0">
                      <span className="block font-bold">{r.name}</span>
                      <span className="block truncate text-xs text-slate-500">{r.school}</span>
                    </span>
                  </div>
                </td>
                <td className="hidden px-5 py-3 font-bold text-indigo-brand md:table-cell">{r.score.toFixed(1)}</td>
                <td className="hidden px-5 py-3 text-slate-600 sm:table-cell">{r.exams}</td>
                <td className="px-5 py-3 text-right font-mono font-bold">{r.xp.toLocaleString("vi-VN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
        <Icon n="sparkle" className="size-3.5" />
        Bảng xếp hạng thật sẽ cập nhật theo điểm thi và XP khi API xếp hạng sẵn sàng.
      </p>
    </Page>
  );
}
