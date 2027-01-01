// Writes the feature list from the Google Sheet into Advanced-Features.html,
// so search engines can read it. Run by .github/workflows/update-features.yml.
// Usage: node tools/update-features.js [--force]
// If the sheet fails to load, is empty or has lost half its features, nothing changes.
const fs = require("fs");
const path = require("path");
const list = require("../assets/js/feature-list.js");

const root = path.join(__dirname, "..");
const pagePath = path.join(root, "Advanced-Features.html");
const sitemapPath = path.join(root, "sitemap.xml");
const force = process.argv.includes("--force");

function between(html, name, content) {
  const start = `<!-- ${name}:start -->`;
  const end = `<!-- ${name}:end -->`;
  const a = html.indexOf(start);
  const b = html.indexOf(end);
  if (a < 0 || b < a) throw new Error(`Markers for ${name} are missing in the page`);
  if (content === undefined) return html.slice(a + start.length, b);
  return html.slice(0, a + start.length) + content + html.slice(b);
}

async function load(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()).categories;
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 10000));
    }
  }
}

async function main() {
  const page = fs.readFileSync(pagePath, "utf8");
  const url = process.env.FEATURES_URL || page.match(/const apiUrl = "([^"]+)"/)[1];
  const live = await load(url);
  const total = list.check(live);

  // The links point to demo systems, so they are left out of the page.
  const categories = live.map((c) => ({
    title: c.title,
    description: c.description,
    modules: c.modules.map((m) => ({
      title: m.title,
      features: m.features.map(({ icon, name, description, image }) => ({ icon, name, description, image })),
    })),
  }));

  const before = (between(page, "features").match(/class="feature-item /g) || []).length;
  if (!force && total < before / 2) {
    throw new Error(`The sheet has ${total} features, the page has ${before}. Nothing changed. Run with force if this is right.`);
  }

  const { main, sidebar } = list.render(categories);
  const data = JSON.stringify(categories).replace(/</g, "\\u003c");
  let next = between(page, "features", `${main}\n            `);
  next = between(next, "features-sidebar", `${sidebar}\n              `);
  next = between(next, "features-data", `\n  <script type="application/json" id="features-data">${data}</script>\n  `);

  if (next === page) return console.log(`No change (${total} features)`);
  fs.writeFileSync(pagePath, next);
  const now = new Date().toISOString().slice(0, 19) + "+00:00";
  const sitemap = fs.readFileSync(sitemapPath, "utf8");
  fs.writeFileSync(sitemapPath, sitemap.replace(/(\/Advanced-Features<\/loc>\s*<lastmod>)[^<]+/, (_, head) => head + now));
  console.log(`Page updated: ${before} to ${total} features`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
