import { useEffect, useState } from "react";
import { Card, Chip } from "@/components/common";
import { ago } from "@/lib/notifications";
import { community, messageOf } from "../api";
import RichContent from "../components/RichContent";
import Toast from "../components/Toast";
import Shell, { Empty, Failed, Loading, Paged, Tabs, action } from "../components/ui";
import { paths, useMe, useToast } from "../hooks";
import type { LogEntry, ModStep, Report, TargetType } from "../types";

type Tab = "open" | "done" | "log";
const KIND: Record<TargetType, string> = { post: "Bài viết", answer: "Câu trả lời", comment: "Bình luận", user: "Tài khoản" };
const STATUS = { open: "Chờ xử lý", accepted: "Đã chấp nhận", rejected: "Đã bỏ qua" };
const STEP: Record<ModStep, string> = { accept: "Chấp nhận báo cáo", reject: "Bỏ qua báo cáo", hide: "Ẩn nội dung", restore: "Khôi phục nội dung", lock: "Khóa thảo luận", unlock: "Mở khóa thảo luận" };

function ReportCard({ r, act }: { r: Report; act: (step: ModStep, done: string) => void }) {
  const t = r.target;
  const button = (step: ModStep, label: string, done: string) => (
    <button type="button" onClick={() => act(step, done)} className={action}>{label}</button>
  );
  return (
    <Card as="article" className="p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <Chip>{KIND[r.targetType]}</Chip>
        <Chip tone="coral">{r.reason}</Chip>
        <Chip tone={r.status === "open" ? "indigo" : "slate"}>{STATUS[r.status]}</Chip>
        {t.hidden && <Chip>Đang ẩn</Chip>}
        {t.locked && <Chip>Thảo luận đã khóa</Chip>}
      </div>
      <p className="mt-2 text-xs text-slate-500">{r.reporter.name} báo cáo {ago(r.createdAt)}{r.moderator ? ` · ${r.moderator.name} xử lý` : ""}</p>
      {r.description && <p className="mt-1 text-sm [overflow-wrap:anywhere]">Mô tả: {r.description}</p>}
      <div className="mt-2 max-h-48 overflow-y-auto rounded-lg bg-slate-50 p-3">
        <RichContent text={t.text} />
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
        {t.author && <a href={"#" + paths.user(t.author.id)} className="inline-flex min-h-11 items-center font-bold text-indigo-brand lg:min-h-8">{t.author.name}</a>}
        {t.postId && !t.hidden && <a href={"#" + paths.question(t.postId)} className="inline-flex min-h-11 items-center font-bold text-indigo-brand lg:min-h-8">Mở thảo luận</a>}
      </p>
      <div className="mt-1 flex flex-wrap gap-2">
        {r.status === "open" && button("accept", "Chấp nhận báo cáo", "Đã chấp nhận báo cáo.")}
        {r.status === "open" && button("reject", "Bỏ qua", "Đã bỏ qua báo cáo.")}
        {r.targetType !== "user" && t.exists && (t.hidden ? button("restore", "Khôi phục", "Đã khôi phục nội dung.") : button("hide", "Ẩn nội dung", "Đã ẩn nội dung."))}
        {t.postId && (t.locked ? button("unlock", "Mở khóa thảo luận", "Đã mở khóa.") : button("lock", "Khóa thảo luận", "Đã khóa thảo luận."))}
      </div>
    </Card>
  );
}

function Panel() {
  const { toast, run } = useToast();
  const [tab, setTab] = useState<Tab>("open");
  const [data, setData] = useState<{ open: Report[]; done: Report[]; log: LogEntry[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    try {
      const [open, done, log] = await Promise.all([community.reports(true), community.reports(false), community.log()]);
      setData({ open, done, log });
      setError(null);
    } catch (e) {
      setError(messageOf(e));
    }
  };
  useEffect(() => { void load(); }, []);

  if (!data) return error ? <Failed message={error} retry={() => void load()} /> : <Loading />;
  const reports = tab === "done" ? data.done : data.open;
  const act = (id: number) => (step: ModStep, done: string) => void run(async () => { await community.moderate(id, step); await load(); }, done);
  return (
    <>
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[["open", `Chờ xử lý (${data.open.length})`], ["done", "Đã xử lý"], ["log", "Lịch sử"]]} />
      {tab === "log" ? (
        data.log.length === 0 ? <Empty>Chưa có thao tác kiểm duyệt nào.</Empty> : (
          <Paged key="log" items={data.log}>{(m) => (
            <div key={m.id} className="rounded-xl bg-white p-3 text-sm">
              <p><b>{STEP[m.action]}</b> · {KIND[m.targetType]}</p>
              <p className="text-xs text-slate-500">{m.moderator.name} · {ago(m.createdAt)}</p>
              <p className="line-clamp-2 text-xs text-slate-500 [overflow-wrap:anywhere]">{m.text}</p>
            </div>
          )}</Paged>
        )
      ) : reports.length === 0 ? <Empty>{tab === "open" ? "Không có báo cáo nào đang chờ." : "Chưa xử lý báo cáo nào."}</Empty>
        : <Paged key={tab} items={reports}>{(r) => <ReportCard key={r.id} r={r} act={act(r.id)} />}</Paged>}
      <Toast toast={toast} />
    </>
  );
}

export default function ModerationPage() {
  const me = useMe()!;
  return <Shell title="Kiểm duyệt">{me.role === "admin" ? <Panel /> : <Empty ask>Trang này chỉ dành cho quản trị viên.</Empty>}</Shell>;
}
