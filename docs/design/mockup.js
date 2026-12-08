(() => {
  const root = document.documentElement;
  const params = new URLSearchParams(window.location.search);
  const forced = params.get("theme");
  const stored = (() => {
    try {
      return localStorage.getItem("morrow-mockup-theme");
    } catch {
      return null;
    }
  })();
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = forced === "dark" || forced === "light" ? forced : stored || (prefersDark ? "dark" : "light");

  const button = document.querySelector("[data-theme-toggle]");
  const paint = () => {
    if (!button) return;
    const dark = root.dataset.theme === "dark";
    button.textContent = dark ? "Light" : "Dark";
    button.setAttribute("aria-label", dark ? "Switch mockup to light theme" : "Switch mockup to dark theme");
  };

  if (button) {
    paint();
    button.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("morrow-mockup-theme", root.dataset.theme);
      } catch {
        // Theme preference is not important enough to fail over.
      }
      paint();
    });
  }
})();
