import { useEffect, useState, type ReactNode } from "react";
import { Card, Crumbs, Icon, Page } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { api, type DocumentItem, type School, type Subject } from "@/lib/api";
import { fold, matches } from "@/utils/text";

type Data = { subjects: Subject[]; docs: DocumentItem[]; schools: School[]; failed: boolean };

const queryOf = (route: string) => new URLSearchParams(route.split("?")[1] ?? "").get("q") ?? "";
const rowCls = "flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50";

function Group({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  if (!count) return null;
  return (
    <section className="mt-8">
      <h2 className="text-lg">{title} <span className="text-sm font-semibold text-slate-400">({count})</span></h2>
      <Card className="mt-3 divide-y divide-line overflow-hidden">{children}</Card>
    </section>
  );
}

/** Results for the header search box: exam subjects, documents and schools. */
export default function SearchPage({ route }: { route: string }) {
  const q = queryOf(route);
  const [text, setText] = useState(q);
  const [data, setData] = useState<Data | null>(null); // null = loading

  useEffect(() => setText(q), [q]);
  useEffect(() => {
    let active = true;
    Promise.allSettled([api.questions.subjects(), api.documents.list(), api.schools.list()]).then(([s, d, c]) => {
      if (!active) return;
      setData({
        subjects: s.status === "fulfilled" ? s.value : [],
        docs: d.status === "fulfilled" ? d.value : [],
        schools: c.status === "fulfilled" ? c.value : [],
        failed: [s, d, c].some((x) => x.status === "rejected"),
      });
    });
    return () => { active = false; };
  }, []);

  const term = fold(text) && text.trim(); // punctuation alone is not a search
  const subjects = term && data ? data.subjects.filter((s) => matches(term, "Thi thử đề thi môn", s.name)) : [];
  const docs = term && data ? data.docs.filter((d) => matches(term, "Tài liệu PDF", d.title, d.subject, d.topic, d.description)) : [];
  const schools = term && data ? data.schools.filter((s) => matches(term, "Trường", s.code, s.name, s.region, s.type, s.highlightMajor)) : [];
  const total = subjects.length + docs.length + schools.length;

  return (
    <Page title="Tìm kiếm">
      <Crumbs items={[["Trang chủ", "#/"], ["Tìm kiếm"]]} />
      <h1 className="text-3xl md:text-5xl">Tìm kiếm</h1>
      <form role="search" className="relative mt-5" onSubmit={(e) => { e.preventDefault(); location.hash = `${ROUTES.search}?q=${encodeURIComponent(term)}`; }}>
        <label htmlFor="q" className="sr-only">Từ khóa</label>
        <Icon n="search" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input id="q" type="search" value={text} onChange={(e) => setText(e.target.value)} autoFocus={!q} placeholder="Môn thi, tài liệu, trường đại học..."
          className="h-12 w-full rounded-xl border border-line bg-white pl-10 pr-4 text-sm outline-none focus:border-indigo-brand" />
      </form>

      <p role="status" className="mt-4 text-sm font-semibold text-slate-500">
        {!term ? "Nhập từ khóa để tìm môn thi, tài liệu hoặc trường. Không cần gõ dấu."
          : !data ? "Đang tìm…"
          : total ? `${total} kết quả cho “${term}”`
          : `Không có kết quả nào cho “${term}”. Thử từ khóa ngắn hơn.`}
      </p>
      {data?.failed && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">Một phần dữ liệu chưa tải được nên kết quả có thể thiếu. Hãy tải lại trang.</p>}

      <Group title="Thi thử" count={subjects.length}>
        {subjects.map((s) => (
          <a key={s.id} href={"#" + ROUTES.exam} className={rowCls}>
            <span className="min-w-0 flex-1 font-bold">Thi thử {s.name}</span>
            <span className="text-sm font-bold text-indigo-brand">Vào thi</span>
          </a>
        ))}
      </Group>
      <Group title="Tài liệu" count={docs.length}>
        {docs.map((d) => (
          <a key={d.id} href={api.documents.previewUrl(d.id)} target="_blank" rel="noopener" className={rowCls}>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{d.title}</span>
              <span className="block text-sm text-slate-500">{[d.subject, d.topic].filter(Boolean).join(" · ")}</span>
            </span>
            <span className="text-sm font-bold text-indigo-brand">Xem PDF</span>
          </a>
        ))}
      </Group>
      <Group title="Trường" count={schools.length}>
        {schools.map((s) => (
          <a key={s.id} href={`#${ROUTES.universities}/${encodeURIComponent(s.code)}`} className={rowCls}>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{s.name}</span>
              <span className="block text-sm text-slate-500">{[s.code, s.region].filter(Boolean).join(" · ")}</span>
            </span>
            <span className="text-sm font-bold text-indigo-brand">Xem trường</span>
          </a>
        ))}
      </Group>
    </Page>
  );
}
