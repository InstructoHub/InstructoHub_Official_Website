// Writes the one shared header and footer into every page.
// Edit private/header.html or private/footer.html only; the copies inside the pages
// (between the "header:start" and "header:end" comments) are replaced each time.
// Run by .github/workflows/build-pages.yml after a push, or by hand: node tools/build-pages.js
// A page that still loads the header by script (the old way) is converted.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const SCRIPT = '<script src="/assets/js/site-menu.js?v=1"></script>';
const read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
const header = read("private/header.html").trim();
const footer = read("private/footer.html").trim();
if (!header.includes('id="header"') || !header.endsWith("</header>")) throw new Error("private/header.html looks broken");
if (!footer.startsWith("<footer") || !footer.endsWith("</footer>")) throw new Error("private/footer.html looks broken");

const block = (name, html) => `<!-- ${name}:start (edit private/${name}.html, not here) -->\n${html}\n<!-- ${name}:end -->`;

// Marks the menu link of the page being written, so the menu can highlight it.
function headerFor(file) {
  const url = "/" + file.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
  const here = url === "/" ? "/" : url.replace(/\/$/, "");
  const link = here.startsWith("/blogs/") ? "/blogs" : here;
  return header.replace(/<a href="([^"]+)"(?! class="flex-shrink-0")/g, (a, href) => href === link ? `${a} aria-current="${link === here ? "page" : "true"}"` : a);
}

function build(file, html) {
  // Old way: an empty placeholder that a script filled after the page opened.
  html = html.replace(/<script>(?:(?!<\/script>)[\s\S])*?fetch\("\/private\/header\.html"\)[\s\S]*?<\/script>\s*?\n?/, "");
  for (const [name, content] of [["header", headerFor(file)], ["footer", `${footer}\n${SCRIPT}`]]) {
    const old = new RegExp(`<div id="${name}-placeholder">\\s*</div>`);
    const marked = new RegExp(`<!-- ${name}:start[^>]*-->[\\s\\S]*?<!-- ${name}:end -->`, "g");
    const found = (html.match(marked) || []).length + (old.test(html) ? 1 : 0);
    if (found !== 1) throw new Error(`${file}: expected one ${name}, found ${found}`);
    html = html.replace(marked, () => block(name, content)).replace(old, () => block(name, content));
  }
  return html;
}

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const f = path.posix.join(dir, e.name);
    if (e.isDirectory()) { if (!e.name.startsWith(".") && e.name !== "node_modules") walk(f); }
    else if (f.endsWith(".html")) files.push(f);
  }
})("");

// Build everything first, so a mistake in one page means nothing is written.
const out = [];
for (const file of files) {
  const raw = fs.readFileSync(path.join(root, file), "utf8");
  if (!/<!-- (?:header|footer):start|id="(?:header|footer)-placeholder"/.test(raw)) continue;
  const crlf = raw.includes("\r\n");
  let html = build(file, raw.replace(/\r\n/g, "\n"));
  if (crlf) html = html.replace(/\n/g, "\r\n");
  out.push([file, html, html !== raw]);
}
if (!out.some(([f]) => f === "index.html")) throw new Error("index.html has lost its header markers");
for (const [file, html, changed] of out) if (changed) fs.writeFileSync(path.join(root, file), html);
console.log(`${out.length} pages checked, ${out.filter(o => o[2]).length} updated`);
