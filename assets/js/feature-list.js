// Builds the feature list on /Advanced-Features.
// Used by the page in the browser and by tools/update-features.js (daily job).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.FeatureList = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const ICONS = {
    "Administration & Management": "server-cog",
    "Content & Course Management": "book-open-check",
    "AI-Powered Suite": "sparkles",
    "Assessment & Grading": "graduation-cap",
    "Communication & Collaboration": "message-circle",
    "Analytics & Reporting": "pie-chart",
    "User Experience & Integrations": "globe-2",
  };
  const esc = (v) =>
    String(v == null ? "" : v).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const slugify = (text) =>
    text.toLowerCase().replace(/ & /g, "-").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  // Throws if the data is not a usable feature list.
  function check(categories) {
    if (!Array.isArray(categories) || !categories.length) throw new Error("No feature groups found");
    let total = 0;
    for (const c of categories) {
      if (!c || !c.title || !Array.isArray(c.modules)) throw new Error("A feature group has no title or modules");
      for (const m of c.modules) {
        if (!m || !m.title || !Array.isArray(m.features)) throw new Error("A module has no title or features");
        for (const f of m.features) if (!f || !f.name) throw new Error("A feature has no name");
        total += m.features.length;
      }
    }
    if (!total) throw new Error("No features found");
    return total;
  }

  function flatten(categories) {
    return categories.flatMap((c) =>
      c.modules.flatMap((m) =>
        m.features.map((f) => ({ ...f, categoryName: c.title, moduleName: m.title }))));
  }

  function render(categories) {
    let index = 0;
    const feature = (f) => `
                <div class="feature-item cursor-pointer group hover:bg-neutral-50 p-4 -m-4 rounded-xl transition-colors"
                  onClick="openModal(${index++})">
                  <h4 class="text-lg font-semibold text-secondary mb-1 flex items-center gap-2 group-hover:text-brand transition-colors">
                    <i data-lucide="${esc(f.icon)}" class="w-5 h-5 text-brand"></i>
                    <span>${esc(f.name)}</span>
                  </h4>
                  <p class="text-secondary/70 pl-7 text-sm">${esc(f.description)}</p>
                </div>`;
    const module = (m) => `
            <div>
              <h3 class="text-2xl font-semibold text-secondary mb-6 border-b border-neutral-200 pb-3">${esc(m.title)}</h3>
              <div class="grid md:grid-cols-2 gap-x-8 gap-y-6" id="module-${slugify(m.title)}">${m.features.map(feature).join("")}
              </div>
            </div>`;
    const main = categories.map((c) => `
          <article id="${slugify(c.title)}">
            <div class="flex items-center gap-4 mb-5">
              <div class="bg-brand/10 text-brand p-3 rounded-lg inline-block">
                <i data-lucide="${ICONS[c.title] || "folder"}" class="w-8 h-8"></i>
              </div>
              <h2 class="text-3xl font-bold text-secondary">${esc(c.title)}</h2>
            </div>
            <p class="text-lg text-secondary/70 mb-10">${esc(c.description)}</p>
            <div class="space-y-12">${c.modules.map(module).join("")}
            </div>
          </article>`).join("");
    const sidebar = categories.map((c) => `
              <a href="#${slugify(c.title)}" class="font-medium text-secondary/70 hover:text-brand border-l-2 border-transparent hover:border-brand pl-3 transition-all">${esc(c.title)}</a>`).join("");
    return { main, sidebar };
  }

  return { check, flatten, render, slugify };
});
