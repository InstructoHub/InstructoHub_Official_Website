// Shared by the home page and the sign-up page: the live LMS sample, and the
// details a visitor picked on the home page (kept only in this browser tab).
window.Launch = (() => {
  const KEY = "ih-launch";
  const palettes = [["Orange and dark green", "#e16b3b", "#1b3942"], ["Peach and dark green", "#ffdace", "#1b3942"], ["Yellow and navy", "#f2b705", "#14284b"], ["Green and forest", "#3fa66a", "#123524"], ["Sky and indigo", "#4aa8e0", "#2a2460"], ["Red and charcoal", "#c8323c", "#26262b"]];
  const kinds = {
    School: ["Your Institution", [["calculator", "Class 8 Mathematics"], ["leaf", "Class 9 Science"], ["globe", "Social Science"]]],
    College: ["Your Institution", [["flask-conical", "Engineering Chemistry"], ["cog", "Machine Design"], ["cpu", "Computer Programming"]]],
    Business: ["Your Company", [["user-check", "New Joiner Onboarding"], ["shield-check", "Workplace Safety"], ["handshake", "Customer Service"]]]
  };
  const all = sel => document.querySelectorAll(sel);
  const textOn = hex => {
    const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    return 1.05 / (.2126 * r + .7152 * g + .0722 * b + .05) >= 4.5 ? "#ffffff" : "#1b1b1b";
  };
  const slug = name => name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 63);
  const setColours = (a, b) => [["--c1", a], ["--c2", b], ["--on1", textOn(a)], ["--on2", textOn(b)]].forEach(v => document.documentElement.style.setProperty(...v));
  const setName = name => {
    all("[data-name]").forEach(e => e.textContent = name);
    all("[data-mono]").forEach(e => e.textContent = name.split(/\s+/).slice(0, 2).map(w => Array.from(w)[0] || "").join("").toUpperCase());
  };
  const setAddress = s => all("[data-url]").forEach(e => e.textContent = s);
  const setKind = kind => {
    all("[data-cards]").forEach(e => e.innerHTML = kinds[kind][1].map(([i, t]) => `<div class="card"><div class="cover"><i data-lucide="${i}"></i></div><p>${t}</p></div>`).join(""));
    if (window.lucide) lucide.createIcons();
  };
  const press = (box, btn) => box.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === btn));
  // Draws the colour buttons. onPick gets the two colours.
  const swatches = (box, onPick) => palettes.forEach(([label, a, b]) => {
    const btn = document.createElement("button");
    btn.type = "button"; btn.title = label; btn.setAttribute("aria-label", label);
    btn.dataset.pair = a + b;
    btn.style.background = `linear-gradient(90deg, ${a} 50%, ${b} 50%)`;
    btn.addEventListener("click", () => onPick(a, b));
    box.append(btn);
  });
  const markSwatch = (box, a, b) => press(box, box.querySelector(`[data-pair="${(a + b).toLowerCase()}"]`));
  const save = state => { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage off: the form just starts empty */ } };
  const load = () => {
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY)) || {}, hex = /^#[0-9a-f]{6}$/i;
      return { name: String(s.name || "").slice(0, 40), c1: hex.test(s.c1) ? s.c1 : "", c2: hex.test(s.c2) ? s.c2 : "", kind: Object.hasOwn(kinds, s.kind) ? s.kind : "" };
    } catch (e) { return { name: "", c1: "", c2: "", kind: "" }; }
  };
  return { palettes, kinds, slug, setColours, setName, setAddress, setKind, press, swatches, markSwatch, save, load };
})();
