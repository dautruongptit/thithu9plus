import { type ReactNode } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

/*
 * The text of exam papers: formulas in $…$ and $$…$$, **bold**, <u>underline</u>,
 * \$ for a dollar sign, figures as ![mô tả](/de-thi/…) and tables written as | a | b |.
 * Everything else is plain text, so nothing from a paper is ever injected as HTML.
 */

const TOKEN = /(\\\$)|\$\$([^$]+)\$\$|\$((?:\\[\s\S]|[^$\\])+)\$|\*\*([\s\S]+?)\*\*|<u>([\s\S]*?)<\/u>/g;
const FIGURE = /^!\[([^\]]*)\]\((\/de-thi\/[\w./-]+)\)$/;

function Formula({ tex, display }: { tex: string; display: boolean }) {
  const html = katex.renderToString(tex, { displayMode: display, throwOnError: false });
  return <span className={display ? "block overflow-x-auto overflow-y-hidden" : undefined} dangerouslySetInnerHTML={{ __html: html }} />;
}

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let from = 0;
  for (const m of text.matchAll(TOKEN)) {
    const [whole, dollar, block, math, bold, underline] = m;
    if (m.index > from) out.push(text.slice(from, m.index));
    const key = m.index;
    if (dollar) out.push("$");
    else if (block !== undefined) out.push(<Formula key={key} tex={block} display />);
    else if (math !== undefined) out.push(<Formula key={key} tex={math} display={false} />);
    else if (bold !== undefined) out.push(<strong key={key}>{inline(bold)}</strong>);
    else out.push(<u key={key} className="underline-offset-4">{inline(underline)}</u>);
    from = m.index + whole.length;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}

/** One line of text, such as an answer option. */
export function Inline({ text }: { text: string }) {
  return <>{inline(text)}</>;
}

const cells = (row: string) => row.replace(/^\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim());

/** Short cells stay on one line (the table scrolls sideways on a phone); long ones may wrap. */
const cellClass = (c: string) => `border border-slate-500/40 px-3 py-1.5 ${c.length > 18 ? "min-w-40" : "whitespace-nowrap"}`;

/** Colours are see-through so the table reads in both the light and the dark exam room. */
function Table({ rows }: { rows: string[] }) {
  const [head, ...body] = rows.map(cells);
  return (
    <div className="my-3 max-w-full overflow-x-auto">
      <table className="border-collapse text-sm">
        <thead>
          <tr>{head.map((c, i) => <th key={i} scope="col" className={`${cellClass(c)} bg-slate-500/15 text-left font-bold`}>{inline(c)}</th>)}</tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i}>{r.map((c, k) => <td key={k} className={cellClass(c)}>{inline(c)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A whole question or explanation: lines, figures and tables. */
export default function ExamText({ text, className = "" }: { text: string; className?: string }) {
  const blocks: ReactNode[] = [];
  let lines: string[] = [];
  let rows: string[] = [];
  const flush = () => {
    if (lines.length) {
      blocks.push(<div key={blocks.length} className="whitespace-pre-line">{inline(lines.join("\n"))}</div>);
      lines = [];
    }
    if (rows.length) {
      blocks.push(<Table key={blocks.length} rows={rows} />);
      rows = [];
    }
  };
  for (const line of text.split("\n")) {
    const figure = line.trim().match(FIGURE);
    if (figure) {
      flush();
      blocks.push(<img key={blocks.length} src={figure[2]} alt={figure[1]} className="my-3 h-auto max-w-full rounded-lg bg-white" />);
    } else if (line.startsWith("|")) {
      if (lines.length) flush();
      rows.push(line);
    } else {
      if (rows.length) flush();
      lines.push(line);
    }
  }
  flush();
  return <div className={`[overflow-wrap:anywhere] ${className}`}>{blocks}</div>;
}
