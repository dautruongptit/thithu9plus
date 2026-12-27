// Makes the paper and answer-key PDFs of the official exam papers, from the same data the online exam uses.
//   node scripts/exam-pdf.mjs            (run from web/)
// A paper is printed only when its answers match the Ministry's key in documentation/de-thi-chinh-thuc,
// and both files carry the paper's ID in their name and footer. Printing uses the installed Edge or Chrome.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import katex from "katex";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = path.dirname(WEB);
const PAPERS = path.join(ROOT, "api/services/exam-service/src/main/resources/data/papers");
const DOCS = path.join(ROOT, "documentation/de-thi-chinh-thuc");
const OUT = path.join(DOCS, "pdf");
const CONTACT = "Liên hệ: dautruong.dt@gmail.com";
const SUBJECTS = { TOAN: "Toán", VATLI: "Vật lí", HOA: "Hóa học", SINH: "Sinh học", ANH: "Tiếng Anh", SU: "Lịch sử" };
const BROWSERS = [
  process.env.BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
];

/** THPT-<year>-<subject>-<code>, with -L2 for the second sitting. */
function paperId(p) {
  const code = p.title.match(/mã đề (\d+)/)?.[1];
  return code && `THPT-${p.year}-${p.subjectCode}-${code}${/lần 2/.test(p.title) ? "-L2" : ""}`;
}

// ---- the markup of features/exam/ExamText.tsx, as static HTML ----
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const TOKEN = /(\\\$)|\$\$([^$]+)\$\$|\$((?:\\[\s\S]|[^$\\])+)\$|\*\*([\s\S]+?)\*\*|<u>([\s\S]*?)<\/u>/g;
function inline(text) {
  let out = "", from = 0;
  for (const m of text.matchAll(TOKEN)) {
    const [whole, dollar, block, math, bold, underline] = m;
    out += esc(text.slice(from, m.index));
    if (dollar) out += "$";
    else if (block !== undefined) out += katex.renderToString(block, { displayMode: true, throwOnError: true });
    else if (math !== undefined) out += katex.renderToString(math, { throwOnError: true });
    else if (bold !== undefined) out += `<b>${inline(bold)}</b>`;
    else out += `<u>${inline(underline)}</u>`;
    from = m.index + whole.length;
  }
  return out + esc(text.slice(from));
}

function rich(text) {
  let out = "", lines = [], rows = [];
  const cells = (row) => row.replace(/^\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim());
  const flush = () => {
    if (lines.length) out += `<div class="text">${inline(lines.join("\n"))}</div>`;
    if (rows.length) out += `<table class="data">${rows.map((r, i) => `<tr>${cells(r).map((c) => (i ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`)).join("")}</tr>`).join("")}</table>`;
    lines = [];
    rows = [];
  };
  for (const line of text.split("\n")) {
    const figure = line.trim().match(/^!\[([^\]]*)\]\((\/de-thi\/[\w./-]+)\)$/);
    if (figure) {
      flush();
      const file = path.join(WEB, "public", figure[2]);
      if (!existsSync(file)) throw new Error(`missing figure ${figure[2]}`);
      out += `<img src="${pathToFileURL(file)}" alt="${esc(figure[1])}">`;
    } else if (line.startsWith("|")) {
      if (lines.length) flush();
      rows.push(line);
    } else {
      if (rows.length) flush();
      lines.push(line);
    }
  }
  flush();
  return out;
}

// ---- the two documents ----
const of = (paper, type) => paper.questions.filter((q) => q.type === type);
const PARTS = [
  ["MULTIPLE_CHOICE", "PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn. Mỗi câu hỏi thí sinh chỉ chọn một phương án."],
  ["TRUE_FALSE", "PHẦN II. Câu trắc nghiệm đúng sai. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai."],
  ["SHORT_ANSWER", "PHẦN III. Câu trắc nghiệm trả lời ngắn."],
];

function choices(q) {
  if (q.type === "TRUE_FALSE") return q.options.map((o, i) => `<div class="statement"><b>${"abcd"[i]})</b> ${inline(o.content)}</div>`).join("");
  if (q.type !== "MULTIPLE_CHOICE") return "";
  return `<div class="options c4">${q.options.map((o, i) => `<div><b>${"ABCD"[i]}.</b> ${inline(o.content)}</div>`).join("")}</div>`;
}

// The note at the head of a paper (atomic masses) travels with each question that needs it,
// because the exam room shows one question at a time; on paper it is printed once.
const NOTE = /\n(Cho biết nguyên tử khối[^\n]*)/;

function questions(paper) {
  const note = paper.questions.map((q) => q.content.match(NOTE)?.[1]).find(Boolean);
  let out = note ? `<div class="passage">${inline(note)}</div>` : "", shared = "";
  for (const [type, title] of PARTS) {
    const list = of(paper, type);
    if (!list.length) continue;
    let heading = of(paper, "MULTIPLE_CHOICE").length !== paper.questions.length ? `<h2>${esc(title)}</h2>` : "";
    list.forEach((entry, n) => {
      const q = { ...entry, content: entry.content.replace(NOTE, "") };
      // questions sharing a passage or figure repeat it: print it once
      const at = q.content.search(/\*\*(Question|Câu) \d/);
      const passage = at > 0 ? q.content.slice(0, at).trim() : "";
      const reading = passage && passage !== shared ? `<div class="passage">${rich(passage)}</div>` : "";
      shared = passage;
      const stem = at >= 0 ? q.content.slice(at) : `**Câu ${n + 1}.** ${q.content}`;
      const block = `<div class="question">${rich(stem)}${choices(q)}</div>`;
      // a part's heading stays on the page of its first question
      out += heading ? `<div class="keep">${heading}${reading}${block}</div>` : reading + block;
      heading = "";
    });
  }
  return out;
}

function answers(paper, key) {
  let out = "";
  const mc = key.I.split("");
  out += "<h2>PHẦN I</h2>";
  for (let from = 0; from < mc.length; from += 10) {
    const row = mc.slice(from, from + 10);
    out += `<table class="key"><tr><th>Câu</th>${row.map((_, i) => `<th>${from + i + 1}</th>`).join("")}</tr><tr><td>Đáp án</td>${row.map((a) => `<td><b>${a}</b></td>`).join("")}</tr></table>`;
  }
  if (key.II?.length) {
    out += `<h2>PHẦN II</h2><table class="key"><tr><th>Câu</th><th>a)</th><th>b)</th><th>c)</th><th>d)</th></tr>${key.II.map((s, i) => `<tr><td>${i + 1}</td>${s.split("").map((v) => `<td>${v === "D" ? "Đúng" : "Sai"}</td>`).join("")}</tr>`).join("")}</table>`;
  }
  if (key.III?.length) {
    out += `<h2>PHẦN III</h2><table class="key"><tr><th>Câu</th>${key.III.map((_, i) => `<th>${i + 1}</th>`).join("")}</tr><tr><td>Đáp án</td>${key.III.map((v) => `<td><b>${esc(v.split(";").join(" hoặc "))}</b></td>`).join("")}</tr></table>`;
  }
  return out;
}

/** The answers the online exam marks against, written the way the key file writes them. */
function marked(paper, key) {
  const same = (a, b) => a.replace(",", ".").replace(/\s/g, "") === b.replace(",", ".").replace(/\s/g, "");
  const out = { I: of(paper, "MULTIPLE_CHOICE").map((q) => q.options.map((o, i) => (o.correct ? "ABCD"[i] : "")).join("")).join("") };
  if (key.II) out.II = of(paper, "TRUE_FALSE").map((q) => q.options.map((o) => (o.correct ? "D" : "S")).join(""));
  // "3200;3201" in the key: the Ministry accepts either value, and so must the web
  const accepted = (q, value) => {
    const wanted = value.split(";");
    return wanted.length === q.answers.length && wanted.every((w) => q.answers.some((a) => same(a, w)));
  };
  if (key.III) out.III = of(paper, "SHORT_ANSWER").map((q, i) => (accepted(q, key.III[i] ?? "") ? key.III[i] : "?"));
  const total = (k) => k.I.length + 4 * (k.II?.length ?? 0) + (k.III?.length ?? 0);
  const counted = of(paper, "MULTIPLE_CHOICE").length + 4 * of(paper, "TRUE_FALSE").length + of(paper, "SHORT_ANSWER").length;
  return counted === total(key) && JSON.stringify(out) === JSON.stringify({ I: key.I, ...(key.II && { II: key.II }), ...(key.III && { III: key.III }) });
}

function page(paper, id, heading, body, note) {
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${id}</title>
<link rel="stylesheet" href="${pathToFileURL(path.join(WEB, "node_modules/katex/dist/katex.min.css"))}">
<style>
@page { size: A4; margin: 14mm 14mm 18mm;
  @bottom-left { content: "${CONTACT}"; font: 9pt "Times New Roman", serif; }
  @bottom-right { content: "${id} · Trang " counter(page) "/" counter(pages); font: 9pt "Times New Roman", serif; } }
body { width: 182mm; font: 12pt/1.45 "Times New Roman", serif; margin: 0; color: #000; }
header { text-align: center; border-bottom: 1px solid #000; padding-bottom: 6px; margin-bottom: 12px; }
header h1 { font-size: 14pt; margin: 0; } header p { margin: 2px 0; } header small { font-style: italic; }
h2 { font-size: 12pt; margin: 14px 0 6px; }
.text { white-space: pre-line; }
/* printing computes min-content short for some superscripts and drops them a line */
.katex .katex-base { width: auto; }
.question { margin: 9px 0; break-inside: avoid; } .keep { break-inside: avoid; }
.passage { margin: 12px 0 6px; }
.options { display: grid; gap: 2px 14px; margin-top: 3px; }
.c4 { grid-template-columns: repeat(4, minmax(0, 1fr)); } .c2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.statement { margin-top: 2px; padding-left: 12px; }
img { display: block; max-width: 70%; max-height: 80mm; margin: 6px auto; }
table { border-collapse: collapse; margin: 6px 0; }
th, td { border: 1px solid #000; padding: 3px 9px; text-align: center; }
.data td, .data th { text-align: left; }
.key { break-inside: avoid; } .key th, .key td { min-width: 12mm; }
</style></head><body>
<header><h1>KỲ THI TỐT NGHIỆP THPT NĂM ${paper.year}${/lần 2/.test(paper.title) ? " (LẦN 2)" : ""}</h1>
<p><b>${heading}</b> · Môn: ${SUBJECTS[paper.subjectCode]} · Mã đề ${id.split("-")[3]} · ${paper.minutes} phút</p>
<small>${note}</small></header>
${body}
<script>
// as many options side by side as fit on one line each
for (const box of document.querySelectorAll(".options")) {
  for (const columns of [4, 2, 1]) {
    box.className = "options c" + columns;
    box.style.whiteSpace = columns > 1 ? "nowrap" : "";
    if ([...box.children].every((o) => o.scrollWidth <= o.clientWidth)) break;
  }
}
</script>
</body></html>`;
}

// ---- run ----
const browser = BROWSERS.find((b) => b && existsSync(b));
if (!browser) throw new Error("no Edge or Chrome found: set BROWSER to its path");
const keys = JSON.parse(readFileSync(path.join(DOCS, "dap-an-bo-gddt.json"), "utf8"));
const work = mkdtempSync(path.join(tmpdir(), "exam-pdf-"));
mkdirSync(OUT, { recursive: true });

// a later batch replaces a paper of the same database id
const papers = new Map();
for (const file of readdirSync(PAPERS).filter((f) => f.endsWith(".json")).sort()) {
  for (const p of JSON.parse(readFileSync(path.join(PAPERS, file), "utf8"))) papers.set(p.id, p);
}

let failed = false;
for (const paper of papers.values()) {
  const id = paper.type === "official" && paperId(paper);
  if (!id) continue;
  if (!keys[id]) { console.log(`${id}: chưa có đáp án của Bộ để đối chiếu, không xuất`); continue; }
  if (!marked(paper, keys[id])) { console.error(`${id}: ĐÁP ÁN TRÊN WEB LỆCH VỚI BỘ, không xuất`); failed = true; continue; }
  const documents = {
    de: page(paper, id, "ĐỀ THI", questions(paper), "Đề chính thức của Bộ GD&ĐT, Sĩ Tử 9+ trình bày lại để ôn luyện."),
    "dap-an": page(paper, id, "ĐÁP ÁN", answers(paper, keys[id]), "Theo đáp án chính thức của Bộ GD&ĐT."),
  };
  for (const [kind, html] of Object.entries(documents)) {
    const source = path.join(work, `${id}-${kind}.html`);
    const target = path.join(OUT, `${id}-${kind}.pdf`);
    writeFileSync(source, html);
    rmSync(target, { force: true });
    execFileSync(browser, ["--headless=new", "--disable-gpu", "--no-first-run", `--user-data-dir=${path.join(work, "profile")}`,
      "--allow-file-access-from-files", "--virtual-time-budget=10000", "--no-pdf-header-footer", `--print-to-pdf=${target}`,
      pathToFileURL(source).href], { stdio: "ignore", timeout: 120_000 });
    if (!existsSync(target)) throw new Error(`the browser wrote no ${target}`);
  }
  console.log(`${id}: ${id}-de.pdf, ${id}-dap-an.pdf`);
}
rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
process.exit(failed ? 1 : 0);
