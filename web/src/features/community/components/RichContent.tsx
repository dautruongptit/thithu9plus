import { Fragment, type ReactNode } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { retryImage } from "../api";
import type { Attachment } from "../types";

// The small markup the editor writes. Everything becomes React elements, so typed HTML stays text;
// the only HTML inserted is KaTeX's own output (which does not trust \href or \includegraphics).
const INLINE = /(\$\$[\s\S]+?\$\$|\$[^$\n]+\$|!\[[^\]]*\]\([^)\s]+\)|\[[^\]]+\]\([^)\s]+\)|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\^\{[^}\n]+\}|_\{[^}\n]+\})/g;

const math = (tex: string, display: boolean) => (
  <span className={display ? "my-2 block max-w-full overflow-x-auto overflow-y-hidden" : ""}
    dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { displayMode: display, throwOnError: false }) }} />
);

function inline(text: string, files: Attachment[]): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (i % 2 === 0) return part;
    let node: ReactNode = part, m: RegExpMatchArray | null;
    if (part.startsWith("$$")) node = math(part.slice(2, -2), true);
    else if (part.startsWith("$")) node = math(part.slice(1, -1), false);
    else if ((m = part.match(/^!\[([^\]]*)\]\((.+)\)$/))) {
      const src = m[2].startsWith("att:") ? files.find((f) => f.id === m![2].slice(4))?.url : /^https:\/\//.test(m[2]) ? m[2] : undefined;
      node = src ? <img src={src} alt={m[1]} loading="lazy" onError={retryImage} className="my-2 block max-h-96 max-w-full rounded-lg border border-line" /> : m[1];
    } else if ((m = part.match(/^\[([^\]]+)\]\((.+)\)$/))) {
      node = /^https?:\/\//i.test(m[2]) ? <a href={m[2]} target="_blank" rel="noopener noreferrer nofollow" className="text-indigo-brand underline">{m[1]}</a> : part;
    } else if (part.startsWith("**")) node = <strong>{inline(part.slice(2, -2), files)}</strong>;
    else if (part.startsWith("*")) node = <em>{inline(part.slice(1, -1), files)}</em>;
    else if (part.startsWith("^")) node = <sup>{part.slice(2, -1)}</sup>;
    else node = <sub>{part.slice(2, -1)}</sub>;
    return <Fragment key={i}>{node}</Fragment>;
  });
}

export default function RichContent({ text, files = [] }: { text: string; files?: Attachment[] }) {
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push(<p key={blocks.length} className="whitespace-pre-wrap">{inline(para.join("\n"), files)}</p>);
    if (list) {
      const L = list.ordered ? "ol" : "ul";
      blocks.push(<L key={blocks.length} className={(list.ordered ? "list-decimal" : "list-disc") + " space-y-1 pl-5"}>{list.items.map((x, i) => <li key={i}>{inline(x, files)}</li>)}</L>);
    }
    para = [];
    list = null;
  };
  // a $$ block may span lines: keep it on one before splitting
  for (const line of text.replace(/\$\$[\s\S]+?\$\$/g, (m) => m.replace(/\n/g, " ")).split("\n")) {
    const item = line.match(/^\s*(?:([-•])|\d+\.)\s+(.*)$/);
    if (item) {
      const ordered = !item[1];
      if (para.length || (list && list.ordered !== ordered)) flush();
      (list ??= { ordered, items: [] }).items.push(item[2]);
    } else if (!line.trim()) flush();
    else { if (list) flush(); para.push(line); }
  }
  flush();
  return <div className="space-y-2 text-sm leading-relaxed [overflow-wrap:anywhere]">{blocks}</div>;
}

const SPANS = /(\$[^$\n]+\$|\^\{[^}\n]+\}|_\{[^}\n]+\})/g;

/** A card's short description: no headings, links or pictures, but formulas still read as formulas. */
export function excerpt(text: string, max = 180): ReactNode {
  const flat = text.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*|^\s*(?:[-•]|\d+\.)\s+/gm, "")
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex: string) => `$${tex.replace(/\n/g, " ")}$`).replace(/\s+/g, " ").trim();
  // cut between whole pieces, so a formula is never left half open
  let out = "", used = 0;
  for (const [i, part] of flat.split(SPANS).entries()) {
    if (used >= max) return inline(out + "…", []);
    out += i % 2 ? part : part.slice(0, max - used);
    used += part.length;
  }
  return inline(used > max ? out + "…" : out, []);
}
