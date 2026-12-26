import { useEffect, useState, type ReactNode } from "react";
import { Card, Crumbs, Icon, Page } from "@/components/common";
import { ROUTES } from "@/routes/routeConfig";
import { api, type DocumentItem, type Subject } from "@/lib/api";
import { fold, matches } from "@/utils/text";

type Data = { subjects: Subject[]; docs: DocumentItem[]; failed: boolean };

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

/** Results for the header search box: exam subjects and documents. */
export default function SearchPage({ route }: { route: string }) {
  const q = queryOf(route);
  const [text, setText] = useState(q);
  const [data, setData] = useState<Data | null>(null); // null = loading

  useEffect(() => setText(q), [q]);
  useEffect(() => {
    let active = true;
    Promise.allSettled([api.questions.subjects(), api.documents.list()]).then(([s, d]) => {
      if (!active) return;
      setData({
        subjects: s.status === "fulfilled" ? s.value : [],
        docs: d.status === "fulfilled" ? d.value : [],
        failed: [s, d].some((x) => x.status === "rejected"),
      });
    });
    return () => { active = false; };
  }, []);

  const term = fold(text) && text.trim(); // punctuation alone is not a search
  const subjects = term && data ? data.subjects.filter((s) => matches(term, "Thi thử đề thi môn", s.name)) : [];
  const docs = term && data ? data.docs.filter((d) => matches(term, "Tài liệu PDF", d.title, d.subject, d.topic, d.description)) : [];
  const total = subjects.length + docs.length;

  return (
    <Page title="Tìm kiếm">
      <Crumbs items={[["Trang chủ", "#/"], ["Tìm kiếm"]]} />
      <h1 className="sr-only">Tìm kiếm</h1>
      <form role="search" className="relative " onSubmit={(e) => { e.preventDefault(); location.hash = `${ROUTES.search}?q=${encodeURIComponent(term)}`; }}>
        <label htmlFor="q" className="sr-only">Từ khóa</label>
        <Icon n="search" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input id="q" type="search" value={text} onChange={(e) => setText(e.target.value)} autoFocus={!q} placeholder="Môn thi, tài liệu..."
          className="h-12 w-full rounded-xl border border-line bg-white pl-10 pr-4 text-sm outline-none focus:border-indigo-brand" />
      </form>

      <p role="status" className="mt-4 text-sm font-semibold text-slate-500">
        {!term ? "Nhập từ khóa để tìm môn thi hoặc tài liệu. Không cần gõ dấu."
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
          <a key={d.id} href={`#${ROUTES.docs}/${d.id}`} className={rowCls}>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{d.title}</span>
              <span className="block text-sm text-slate-500">{[d.subject, d.topic].filter(Boolean).join(" · ")}</span>
            </span>
            <span className="text-sm font-bold text-indigo-brand">Xem PDF</span>
          </a>
        ))}
      </Group>
    </Page>
  );
}
