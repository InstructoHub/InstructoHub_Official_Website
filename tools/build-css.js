// Makes the one styling file, assets/css/site.css, from the classes used in the pages,
// and links it in every page. Run by .github/workflows/build-pages.yml after a push,
// or by hand: node tools/build-css.js
// A page that still loads Tailwind from cdn.tailwindcss.com (the slow way) is converted.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const root = path.join(__dirname, "..");
const out = path.join(root, "assets/css/site.css");
const cli = process.env.TAILWIND_CLI ? [process.execPath, [process.env.TAILWIND_CLI]] : ["npx", ["-y", "tailwindcss@3.4.19"]];
const tmp = path.join(require("os").tmpdir(), `site-${process.pid}.css`);
execFileSync(cli[0], [...cli[1], "-c", "tools/css/tailwind.config.js", "-i", "tools/css/site.in.css", "-o", tmp, "--minify"], { cwd: root, stdio: "inherit" });
const css = fs.readFileSync(tmp, "utf8");
fs.unlinkSync(tmp);
if (css.length < 20000 || !css.includes(".bg-brand")) throw new Error("The new styling file looks broken, nothing was changed");

// The version changes with the content, so visitors never keep an old styling file.
const version = crypto.createHash("sha256").update(css).digest("hex").slice(0, 8);
const link = `<link rel="stylesheet" href="/assets/css/site.css?v=${version}">`;

const pages = ["", "blogs", "policy"].flatMap(d =>
  fs.readdirSync(path.join(root, d)).filter(f => f.endsWith(".html")).map(f => path.posix.join(d, f)));
const changed = [];
for (const file of pages) {
  const raw = fs.readFileSync(path.join(root, file), "utf8");
  let html = raw
    .replace(/[ \t]*<script src="https:\/\/cdn\.tailwindcss\.com[^"]*"><\/script>\r?\n?/g, "")
    .replace(/[ \t]*<script>\s*tailwind\.config\s*=(?:(?!<\/script>)[\s\S])*<\/script>\r?\n?/g, "");
  if (/site\.css\?v=/.test(html)) html = html.replace(/<link rel="stylesheet" href="\/assets\/css\/site\.css\?v=[^"]*">/, link);
  // Last in the head, where the old tool put its styles, so the same rules win.
  else if (html !== raw) html = html.replace(/<\/head>/, `  ${link}${raw.includes("\r\n") ? "\r\n" : "\n"}</head>`);
  if (/cdn\.tailwindcss|tailwind\.config/.test(html)) throw new Error(`${file}: could not remove the old Tailwind tool`);
  if (html !== raw) changed.push([file, html]);
}
fs.writeFileSync(out, css);
for (const [file, html] of changed) fs.writeFileSync(path.join(root, file), html);
console.log(`site.css ${(css.length / 1024).toFixed(1)} KB, ${pages.length} pages checked, ${changed.length} updated`);
