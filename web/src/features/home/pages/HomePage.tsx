import { useEffect, useState, type ReactNode } from "react";
import { Card, Icon, Page } from "@/components/common";
import { pad } from "@/utils/format";
import { useCountdown } from "@/hooks/useCountdown";
import { useAuth } from "@/lib/auth";
import { api, type DocumentItem, type Progress, type School } from "@/lib/api";
import { ROUTES } from "@/routes/routeConfig";
import heroStudy from "@/assets/hero-study.png";

// Target: THPT 2027 exam day. The official date is not announced yet; the
// 2026–2027 school-year plan (QĐ 2308/QĐ-BGDĐT) pencils the exam in on
// 11–12/06/2027, so it is shown as "dự kiến" and counts down to the real date.
const EXAM_DATE_LABEL = "11/06/2027";
const EXAM_DATE = new Date("2027-06-11T07:30:00+07:00");
const secondsUntilExam = () => Math.max(0, Math.floor((EXAM_DATE.getTime() - Date.now()) / 1000));

/** The score out of 10 the "9+" goal aims for. */
const GOAL = 9;
const score = (v: number) => v.toFixed(1).replace(".", ",");
const link = (path: string) => "#" + path;

/** One card per subject that has real exam papers. */
const EXAMS = [
  { code: "TOAN", title: "Đề thi Toán tốt nghiệp THPT 2026", meta: "90 phút · 22 câu · 3 phần" },
  { code: "HOA", title: "Đề khảo sát Hóa học 12 — Sở Hà Nội", meta: "50 phút · 28 câu · 3 phần" },
  { code: "ANH", title: "Đề thi Tiếng Anh tốt nghiệp THPT 2026", meta: "50 phút · 40 câu · trắc nghiệm" },
  { code: "SU", title: "Đề thi Lịch sử tốt nghiệp THPT 2026", meta: "50 phút · 28 câu · 2 phần" },
];

// Q&A and the study calendar have no backend yet: their pages show sample content, and so do these.
const SAMPLE_QUESTIONS = [
  { tag: "#Toan12", status: "Đã có lời giải", text: "Cách xác định số điểm cực trị của hàm hợp y = f(x² − 2x)?" },
  { tag: "#ReviewNganh", status: "61 bình luận", text: "Review ngành Khoa học máy tính: học gì, ra làm gì?" },
];

const TAGS = ["#THPTQuocGia2027", "#DeChinhThuc2025", "#Toan12", "#SoHaNoi", "#CoLoiGiaiChiTiet", "#DGNL_HCM"];
const BAR_COLORS = ["bg-indigo-brand", "bg-mint", "bg-sky-400"];

function Countdown() {
  const s = useCountdown(secondsUntilExam());
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  const cells: [string, number, string][] = [["Ngày", d, "text-lime-300"], ["Giờ", h, "text-white"], ["Phút", m, "text-white"], ["Giây", s % 60, "text-sky-400"]];
  return (
    <div className="grid grid-cols-4 gap-2" role="timer" aria-label="Đếm ngược kỳ thi THPT 2027 (dự kiến)">
      {cells.map(([l, v, color]) => (
        <div key={l} className="rounded-xl border border-white/10 bg-white/5 py-3 text-center">
          <div className={`font-mono text-2xl font-extrabold ${color}`}>{pad(v)}</div>
          <div className="text-xs font-semibold text-slate-400">{l}</div>
        </div>
      ))}
    </div>
  );
}

function Panel({ title, badge, badgeClass = "", children }: { title: string; badge: string; badgeClass?: string; children: ReactNode }) {
  return (
    <Card as="section" className="flex min-w-0 flex-col p-5 md:p-6">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg md:text-xl">{title}</h3>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${badgeClass}`}>{badge}</span>
      </div>
      <div className="mt-4 flex flex-1 flex-col justify-end gap-2">{children}</div>
    </Card>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [term, setTerm] = useState("");

  // Each block is optional: when its request fails the card keeps its link to the full page.
  useEffect(() => {
    api.documents.list().then((d) => setDocs(d.slice(0, 2))).catch(() => {});
    api.schools.list().then((d) => setSchools(d.slice(0, 4))).catch(() => {});
  }, []);
  useEffect(() => {
    if (!user) { setProgress(null); return; }
    let active = true;
    api.exams.progress().then((p) => { if (active) setProgress(p); }).catch(() => {});
    return () => { active = false; };
  }, [user?.id]);

  const taken = (progress?.subjects ?? []).filter((s) => s.average !== null);
  const papers = taken.reduce((n, s) => n + s.papers, 0);
  const average = papers ? taken.reduce((n, s) => n + s.average! * s.papers, 0) / papers : null;
  const weakest = taken
    .filter((s) => s.toReview > 0)
    .flatMap((s) => s.topics.map((t) => ({ ...t, code: s.subject.code, rate: t.total ? t.correct / t.total : 1 })))
    .filter((t) => t.rate < 1)
    .sort((a, b) => a.rate - b.rate)[0];

  return (
    <Page title="Luyện thi Đại học chuẩn Gen Z, bứt phá 9+">
      {/* Hero */}
      <section className="grid gap-6 rounded-3xl border border-line bg-gradient-to-br from-white via-indigo-50 to-violet-100 p-5 md:p-6 lg:grid-cols-12 lg:items-center">
        <div className="min-w-0 lg:col-span-7">
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-300 px-3 py-1.5"><Icon n="flame" className="size-3.5" />Luyện thi THPT 2027</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-emerald-800"><span className="size-2 rounded-full bg-mint" />Đề thi thật 4 môn</span>
          </div>
          <h1 className="mt-4 text-[2.1rem] leading-[1.1] md:text-4xl md:leading-[1.15]">
            Luyện thi Đại học <br className="hidden sm:block" />chuẩn Gen Z, cày đề <br className="hidden sm:block" />mượt mà – bứt phá 9+
          </h1>
          <p className="mt-5 max-w-xl text-base text-slate-600">Phòng thi thử THPT Quốc Gia tính giờ thật, đề theo cấu trúc Bộ GD&ĐT, chấm đáp án từng câu và ôn lại câu làm sai.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a href={link(ROUTES.exam)} className="inline-flex items-center justify-center gap-2 rounded-full bg-indigo-brand px-6 py-4 text-sm font-bold text-white transition hover:bg-indigo-700"><Icon n="play" className="size-4" fill />Vào phòng thi thử ngay</a>
            <a href={link(ROUTES.docs)} className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-white px-6 py-4 text-sm font-bold transition hover:bg-slate-50"><Icon n="file" className="size-4" />Kho tài liệu</a>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
          <img src={heroStudy} alt="Học sinh ôn luyện cùng Sĩ Tử 9+" className="aspect-[16/9] lg:aspect-[2/1] w-full rounded-2xl border border-line bg-indigo-100 object-cover object-[center_35%]" />
          <div className="rounded-2xl bg-ink p-5 text-white md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-lime-300">ĐẾM NGƯỢC KỲ THI THPT 2027</span>
              <span className="rounded-lg bg-white/10 px-2 py-1 font-mono text-slate-300">{EXAM_DATE_LABEL} · dự kiến</span>
            </div>
            <div className="mt-4"><Countdown /></div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-sm">
              <span className="text-slate-300">Mục tiêu của bạn: <b className="text-white">{GOAL}+ mỗi môn</b></span>
              {average !== null && <span className="font-mono text-xs font-bold text-mint">Trung bình {score(average)}</span>}
            </div>
          </div>
        </div>
      </section>

      {/* Bento Hub */}
      <section aria-labelledby="hub" className="mt-6">
        <h2 id="hub" className="text-2xl">Bento Hub — Luyện thi toàn diện</h2>

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <Card as="section" className="min-w-0 p-5 md:p-6 lg:col-span-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg md:text-xl">Đề thi thử theo môn</h3>
                <p className="mt-0.5 text-sm text-slate-600">Bấm vào làm ngay — chấm điểm tự động và xem đáp án từng câu.</p>
              </div>
              <a href={link(ROUTES.exam)} className="inline-flex min-h-11 shrink-0 items-center text-sm font-bold text-indigo-brand md:min-h-0 md:py-1">Xem tất cả →</a>
            </div>
            <ul className="mt-5 space-y-2">
              {EXAMS.map((e) => (
                <li key={e.code} className="flex items-center gap-3 rounded-2xl border border-line bg-slate-50 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{e.title}</p>
                    <p className="mt-0.5 font-mono text-xs text-slate-500">{e.meta}</p>
                  </div>
                  <a href={`${link(ROUTES.exam)}?mon=${e.code}`} aria-label={`Thi ngay: ${e.title}`} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-indigo-brand px-4 text-xs md:min-h-9 font-bold text-white transition hover:bg-indigo-700">Thi Ngay</a>
                </li>
              ))}
            </ul>
          </Card>

          <Card as="section" className="flex min-w-0 flex-col p-5 md:p-6 lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg md:text-xl">Tiến độ mục tiêu 9+</h3>
              {average !== null && <span className="shrink-0 rounded-full border border-lime-300 bg-lime-50 px-3 py-1 font-mono text-xs font-bold">TB {score(average)} / {GOAL}</span>}
            </div>
            {taken.length > 0 ? (
              <>
                <ul className="mt-4 space-y-2">
                  {taken.slice(0, 3).map((s, i) => (
                    <li key={s.subject.id} className="rounded-2xl border border-line bg-slate-50 p-3.5">
                      <div className="flex justify-between gap-2 text-sm">
                        <span className="font-bold">{s.subject.name}</span>
                        <span className="font-mono font-bold">{score(s.average!)} / {GOAL},0</span>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-slate-200" aria-hidden="true">
                        <div className={`h-2 rounded-full ${BAR_COLORS[i]}`} style={{ width: `${Math.min(100, (s.average! / GOAL) * 100)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
                <a href={weakest ? `${link(ROUTES.review)}?mon=${weakest.code}` : link(ROUTES.profile)} className="mt-4 block rounded-full bg-indigo-50 px-4 py-3 text-center text-sm font-bold text-indigo-brand transition hover:bg-indigo-100">
                  {weakest ? `Ôn ngay chuyên đề ${weakest.name} (${Math.round(weakest.rate * 100)}%) →` : "Xem tiến độ chi tiết →"}
                </a>
              </>
            ) : (
              <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-slate-50 p-6 text-center">
                <p className="text-sm font-semibold text-slate-600">{user ? "Làm một đề thi thử để thấy tiến độ từng môn." : "Đăng nhập để theo dõi điểm từng môn so với mục tiêu 9+."}</p>
                <a href={link(user ? ROUTES.exam : ROUTES.login)} className="mt-4 rounded-full bg-indigo-brand px-5 py-2.5 text-sm font-bold text-white">{user ? "Làm đề đầu tiên" : "Đăng nhập"}</a>
              </div>
            )}
          </Card>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Panel title="Tài liệu PDF nổi bật" badge="PDF Free" badgeClass="bg-sky-50 text-sky-700">
            {docs.map((d) => (
              <a key={d.id} href={`#${ROUTES.docs}/${d.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-slate-50 p-3 transition hover:border-indigo-300">
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-bold">{d.title}</span>
                  <span className="block text-xs text-slate-500">{d.subject ?? "Tài liệu"} • {d.downloads} lượt tải</span>
                </span>
                <Icon n="down" className="size-5 shrink-0 text-indigo-brand" />
              </a>
            ))}
            <a href={link(ROUTES.docs)} className="inline-flex min-h-11 items-center text-sm font-bold text-indigo-brand md:min-h-0 md:py-1">Xem kho tài liệu →</a>
          </Panel>

          <Panel title="Hỏi đáp Q&A sôi nổi" badge="Nội dung mẫu" badgeClass="bg-emerald-50 text-emerald-700">
            {SAMPLE_QUESTIONS.map((q) => (
              <a key={q.text} href={link(ROUTES.qa)} className="block rounded-2xl border border-line bg-slate-50 p-3 transition hover:border-indigo-300">
                <span className="flex gap-2 text-xs font-bold"><span className="text-emerald-700">{q.status}</span><span className="text-indigo-brand">{q.tag}</span></span>
                <span className="mt-1 block text-sm">{q.text}</span>
              </a>
            ))}
          </Panel>

          <Panel title="Tra cứu trường & Lịch học" badge="Điểm chuẩn" badgeClass="bg-slate-100 text-slate-600">
            <form role="search" className="flex items-center gap-2 rounded-xl border border-line bg-slate-50 px-3" onSubmit={(e) => { e.preventDefault(); location.hash = `${ROUTES.search}?q=${encodeURIComponent(term.trim())}`; }}>
              <Icon n="cap" className="size-4 shrink-0 text-slate-500" />
              <input value={term} onChange={(e) => setTerm(e.target.value)} aria-label="Tên trường hoặc mã trường" placeholder="Nhập tên trường hoặc mã trường..." className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none md:text-sm" />
            </form>
            <div className="flex flex-1 flex-wrap content-start gap-2 pt-1">
              {schools.map((s) => (
                <a key={s.id} href={`${link(ROUTES.universities)}/${s.code}`} title={s.name} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-xs font-bold hover:border-indigo-300 md:min-h-8 md:px-3">{s.code}</a>
              ))}
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-3">
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-indigo-brand">LỊCH HỌC • MẪU</span>
                <span className="block text-sm">Xếp lịch ôn và thi thử trong tuần</span>
              </span>
              <a href={link(ROUTES.calendar)} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-lime-300 px-4 text-xs font-bold md:min-h-8">Xem lịch</a>
            </div>
          </Panel>
        </div>

        {/* Hot topic tags (navigation) */}
        <Card className="mt-6 flex flex-wrap items-center gap-2 p-5">
          <span className="text-sm font-bold text-slate-500">Chủ đề hot:</span>
          {TAGS.map((t, i) => (
            <a key={t} href={link(ROUTES.exam)} className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${i === 0 ? "border-indigo-200 bg-indigo-50 text-indigo-brand" : "border-line bg-slate-50 text-slate-600 hover:bg-slate-100"}`}>{t}</a>
          ))}
        </Card>
      </section>
    </Page>
  );
}
