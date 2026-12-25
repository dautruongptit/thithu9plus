// Builds the seeded study PDFs (../../src/main/resources/data/documents/*.pdf)
// from content/*.mjs. Usage: npm ci && node build.mjs [slug ...]
//
// Every numeric answer carries a check() that recomputes it; the build stops if
// the printed answer and the recomputed one differ.
// Needs a local Chromium/Chrome/Edge (set CHROME_PATH to choose one).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PDFDocument } from "pdf-lib";
import temml from "temml";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, "../../src/main/resources/data/documents");
const NOTE = "Tài liệu tự soạn, chưa được giáo viên thẩm định";
const MAX_BYTES = 300 * 1024;

/* ---------- text helpers ---------- */
const tex = (s, displayMode = false) =>
  temml.renderToString(s.replace(/(\d),(\d)/g, "$1{,}$2"), { displayMode, throwOnError: true });
const chem = (s) =>
  s.replace(/\^([0-9]*[+-])/g, (_, c) => `<sup>${c.replace("-", "−")}</sup>`)
    .replace(/([A-Za-z)\]])(\d+)/g, "$1<sub>$2</sub>");
/** $$..$$ display math, $..$ inline math, {{..}} chemical formula. */
const rich = (s) =>
  s.replace(/\$\$([^$]+)\$\$/g, (_, m) => tex(m, true))
    .replace(/\$([^$]+)\$/g, (_, m) => tex(m))
    .replace(/\{\{([^}]+)\}\}/g, (_, m) => `<span class="ce">${chem(m)}</span>`);

/* ---------- answer checks ---------- */
const num = (s) => {
  const m = s.replace(/[−–]/g, "-").replace(/(\d) (?=\d{3})/g, "$1").match(/-?\d+(?:,\d+)?/);
  if (!m) throw new Error(`no number in "${s}"`);
  return Number(m[0].replace(",", "."));
};
let checked = 0;
function verify(where, printed, check) {
  const want = num(printed);
  const dp = (printed.match(/,(\d+)/)?.[1] ?? "").length;
  const got = Number(check().toFixed(dp));
  if (Math.abs(got - want) > 1e-9) throw new Error(`${where}: printed ${printed}, recomputed ${check()}`);
  checked++;
}

/* ---------- rendering ---------- */
const L = "ABCD", l = "abcd";
function practice(doc) {
  let n = 0;
  const qs = [], as = [];
  for (const part of doc.parts) {
    qs.push(`<h2>${part.title}</h2>${part.hint ? `<p class="hint">${rich(part.hint)}</p>` : ""}${part.passage ? `<blockquote>${rich(part.passage)}</blockquote>` : ""}`);
    as.push(`<h3>${part.title}</h3>`);
    if (!part.continueNumbering) n = 0;
    for (const q of part.items) {
      n++;
      const where = `${doc.slug} / ${part.title} / câu ${n}`;
      const head = `<b class="no">Câu ${n}.</b> `;
      if (q.o) {
        if (q.o.length !== 4 || new Set(q.o).size !== 4 || !(q.a in q.o)) throw new Error(`${where}: bad options`);
        if (q.check) verify(where, q.o[q.a], q.check);
        qs.push(`<div class="q"><p>${head}${rich(q.q)}</p><ol class="opts ${q.wide ? "wide" : ""}">${q.o.map((o, i) => `<li><b>${L[i]}.</b> ${rich(o)}</li>`).join("")}</ol></div>`);
        as.push(`<p class="a">${head}<b class="key">${L[q.a]}</b> ${rich(q.s)}</p>`);
      } else if (q.tf) {
        if (q.tf.length !== 4) throw new Error(`${where}: needs 4 statements`);
        q.tf.forEach(([, truth, , check], i) => {
          if (!check) return;
          if (check() !== truth) throw new Error(`${where} ý ${l[i]}: marked ${truth}, recomputed ${check()}`);
          checked++;
        });
        qs.push(`<div class="q"><p>${head}${rich(q.q)}</p><ol class="tf">${q.tf.map(([t], i) => `<li><b>${l[i]})</b> ${rich(t)}</li>`).join("")}</ol></div>`);
        as.push(`<div class="a"><p>${head}</p><ol class="tf">${q.tf.map(([, truth, why], i) => `<li><b>${l[i]})</b> <b class="key">${truth ? "Đúng" : "Sai"}.</b> ${rich(why)}</li>`).join("")}</ol></div>`);
      } else {
        if (q.sa.length > 4) throw new Error(`${where}: short answer longer than 4 characters`);
        verify(where, q.sa, q.check);
        qs.push(`<div class="q"><p>${head}${rich(q.q)}</p></div>`);
        as.push(`<p class="a">${head}<b class="key">${q.sa}</b> ${rich(q.s)}</p>`);
      }
    }
  }
  return `${qs.join("\n")}<section class="answers"><h2>Đáp án và lời giải</h2>${as.join("\n")}</section>`;
}
const summary = (doc) => doc.sections.map(([h, body]) => `<section><h2>${h}</h2>${rich(body)}</section>`).join("\n");

const mathCss = readFileSync(join(here, "node_modules/temml/dist/Temml-Local.css"), "utf8");
const css = readFileSync(join(here, "style.css"), "utf8");
const page = (doc) => `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>${doc.title}</title>
<style>${mathCss}\n${css}</style></head><body${doc.compact ? ' class="compact"' : ""}>
<header><span class="subject">${doc.subject}</span><h1>${doc.title}</h1><p>${rich(doc.intro)}</p></header>
${doc.parts ? practice(doc) : summary(doc)}
<footer>${NOTE}. Nếu thấy chỗ sai, bạn hãy đối chiếu sách giáo khoa và báo lại cho Sĩ Tử 9+.</footer></body></html>`;

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const pw = join(process.env.LOCALAPPDATA ?? join(homedir(), ".cache"), "ms-playwright");
  const builds = existsSync(pw) ? readdirSync(pw).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse() : [];
  const candidates = [
    ...builds.flatMap((d) => [join(pw, d, "chrome-win64/chrome.exe"), join(pw, d, "chrome-linux64/chrome")]),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium",
  ];
  const hit = candidates.find((p) => existsSync(p));
  if (!hit) throw new Error("No Chromium found; set CHROME_PATH");
  return hit;
}

const only = process.argv.slice(2);
const chrome = findChrome();
const tmp = mkdtempSync(join(tmpdir(), "docpdf-"));
mkdirSync(outDir, { recursive: true });
try {
  for (const f of readdirSync(join(here, "content")).filter((x) => x.endsWith(".mjs")).sort()) {
    for (const doc of (await import(pathToFileURL(join(here, "content", f)))).default) {
      if (only.length && !only.includes(doc.slug)) continue;
      const html = join(tmp, `${doc.slug}.html`), pdf = join(outDir, `${doc.slug}.pdf`);
      writeFileSync(html, page(doc));
      execFileSync(chrome, ["--headless", "--disable-gpu", "--no-pdf-header-footer", `--user-data-dir=${join(tmp, "profile")}`,
        `--print-to-pdf=${pdf}`, pathToFileURL(html).href], { stdio: "pipe" });
      // Chromium leaves the accessibility tag tree uncompressed; object streams shrink it ~4x.
      const packed = await PDFDocument.load(readFileSync(pdf), { updateMetadata: false });
      writeFileSync(pdf, await packed.save({ useObjectStreams: true }));
      const size = statSync(pdf).size;
      if (size > MAX_BYTES) throw new Error(`${doc.slug}.pdf is ${size} bytes (limit ${MAX_BYTES})`);
      console.log(`${doc.slug}.pdf  ${(size / 1024).toFixed(0)} KB`);
    }
  }
  console.log(`${checked} answers recomputed and matched`);
} finally {
  try { rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* temp dir, best effort */ }
}
