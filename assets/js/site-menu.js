// Runs the shared header and footer (private/header.html and private/footer.html) on every page.
(() => {
  const $ = id => document.getElementById(id);
  const header = $("header"), menu = $("mobile-menu"), button = $("menu-button");
  const setMenu = open => {
    menu.classList.toggle("hidden", !open);
    $("menu-icon").classList.toggle("hidden", open);
    $("close-icon").classList.toggle("hidden", !open);
    button.setAttribute("aria-expanded", open);
  };
  button.addEventListener("click", () => setMenu(menu.classList.contains("hidden")));
  menu.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !menu.classList.contains("hidden")) { setMenu(false); button.focus(); }
  });
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  $("current-year").textContent = new Date().getFullYear();
  if (window.lucide) lucide.createIcons();
})();
