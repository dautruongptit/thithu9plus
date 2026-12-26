import { Card, Chip, Crumbs, Icon, btnPrimary } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { PART_KIND, PART_NAME } from "./parts";
import { EXAM_TYPES, type Paper } from "./papers";

export default function Detail({ paper: p, onStart }: { paper: Paper; onStart: (p: Paper) => void }) {
  const s = p.subject;
  const parts = [
    ["MULTIPLE_CHOICE", s.p1, s.p1 * 0.25, "0,25 điểm mỗi câu"],
    ["TRUE_FALSE", s.p2, s.p2, "Mỗi câu 4 ý: đúng 1, 2, 3, 4 ý được 0,1 / 0,25 / 0,5 / 1 điểm"],
    ["SHORT_ANSWER", s.p3, s.p3 * s.shortPoints, `${String(s.shortPoints).replace(".", ",")} điểm mỗi câu`],
  ] as const;
  const facts: [string, string][] = [
    ["Môn thi", s.name], ["Thời gian", `${p.minutes} phút`], ["Số câu", `${p.questionCount} câu`], ["Năm", String(p.year)],
    ["Loại đề", EXAM_TYPES[p.type]], ["Độ khó", p.level], ["Nguồn đề", p.source], ["Lượt thi", `${p.attempts.toLocaleString("vi-VN")} (số demo)`],
  ];
  return (
    <>
      <Crumbs items={[["Trang chủ", "#/"], ["Thi thử", "#" + ROUTES.exam], [p.title]]} />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card as="section" className="p-5 md:p-6">
          <div className="flex flex-wrap gap-2"><Chip tone="indigo">{s.name}</Chip><Chip tone="coral">Dữ liệu demo</Chip></div>
          <h1 className="mt-3 text-xl md:text-2xl">{p.title}</h1>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map(([k, v]) => <div key={k} className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-0.5 text-sm font-bold">{v}</dd></div>)}
          </dl>
          <h2 className="mt-5 text-base">Mô tả</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Đề luyện môn {s.name}, mức {p.level.toLowerCase()}, trình bày theo cấu trúc thi tốt nghiệp THPT từ năm 2025 để làm quen phòng thi và cách tính điểm.
            Câu hỏi được soạn để dùng thử, chưa được giáo viên thẩm định và không lấy từ đề thi thật.
          </p>
        </Card>
        <Card as="section" className="flex h-fit flex-col p-5">
          <h2 className="text-base">Cấu trúc đề</h2>
          <ul className="mt-2 divide-y divide-line">
            {parts.filter(([, n]) => n > 0).map(([type, n, points, rule]) => (
              <li key={type} className="py-2.5">
                <p className="flex justify-between gap-3 text-sm font-bold"><span>{PART_NAME[type]} · {PART_KIND[type]}</span><span className="shrink-0">{n} câu</span></p>
                <p className="mt-0.5 text-xs text-slate-500">Tối đa {String(points).replace(".", ",")} điểm. {rule}.</p>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => onStart(p)} className={btnPrimary + " mt-3 justify-center"}><Icon n="play" className="size-4" fill />Bắt đầu thi</button>
        </Card>
      </div>
    </>
  );
}
