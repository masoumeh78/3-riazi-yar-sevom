(() => {
  const STORAGE_KEY = "marsacademy-theme";
  const THEMES = ["dark", "light"];
  let theme = "dark";

  try {
    const savedTheme = localStorage.getItem(STORAGE_KEY);
    if (THEMES.includes(savedTheme)) theme = savedTheme;
  } catch (error) {
    console.warn("Unable to read the saved theme preference.", error);
  }

  const root = document.documentElement;
  root.dataset.theme = theme;
  const initialThemeColor = document.querySelector('meta[name="theme-color"]');
  if (initialThemeColor) {
    const isHomePage =
      location.pathname === "/" || location.pathname === "/index.html";
    initialThemeColor.content = isHomePage
      ? theme === "dark"
        ? "#303841"
        : "#FFFFFF"
      : theme === "dark"
        ? "#07142b"
        : "#f1eee7";
  }

  function updateHeroImage() {
    const heroImage = document.querySelector("[data-theme-image]");
    if (heroImage) heroImage.src = `/assets/images/hero/hero-${theme}.webp`;
  }

  function updateTheme(themeName) {
    if (!THEMES.includes(themeName)) {
      throw new TypeError(`Unsupported theme: ${themeName}`);
    }

    theme = themeName;
    root.dataset.theme = theme;
    const toggle = document.querySelector(".theme-toggle");
    if (toggle) {
      const nextTheme = theme === "dark" ? "light" : "dark";
      const label = `تغییر به حالت ${nextTheme === "light" ? "روشن" : "تاریک"}`;
      toggle.setAttribute("aria-label", label);
      toggle.setAttribute("title", label);
      toggle.setAttribute("aria-pressed", String(theme === "light"));
    }

    updateHeroImage();

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      const isHomePage =
        location.pathname === "/" || location.pathname === "/index.html";
      themeColor.content = isHomePage
        ? theme === "dark"
          ? "#303841"
          : "#FFFFFF"
        : theme === "dark"
          ? "#07142b"
          : "#f1eee7";
    }

    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (error) {
      console.warn("Unable to save the theme preference.", error);
    }
  }

  function setupToggle() {
    const toggle = document.querySelector(".theme-toggle");
    if (!toggle) return;

    updateTheme(theme);
    toggle.addEventListener("click", () => {
      updateTheme(theme === "dark" ? "light" : "dark");
    });
  }

  const path = location.pathname.replace(/\/+$/, "") || "/";
  if (path === "/" || path === "/index.html") {
    const heroImageObserver = new MutationObserver(() => {
      if (!document.querySelector("[data-theme-image]")) return;
      updateHeroImage();
      heroImageObserver.disconnect();
    });
    heroImageObserver.observe(root, { childList: true, subtree: true });
  }

  window.MarsAcademyTheme = { setupToggle };
})();
