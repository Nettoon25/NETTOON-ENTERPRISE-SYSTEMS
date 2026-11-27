(function () {
  const STORAGE_KEY = "nems-prototype-preferences-v1";
  let preferences = {};
  try { preferences = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch (_) {}

  function applyTheme(theme, announce, persist = true) {
    const normalized = theme === "dark" ? "dark" : "light";
    preferences.theme = normalized;
    document.documentElement.dataset.theme = normalized;
    document.documentElement.style.colorScheme = normalized;
    document.body.classList.toggle("dark", normalized === "dark");
    const toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.setAttribute("aria-pressed", String(normalized === "dark"));
      toggle.setAttribute("aria-label", `Switch to ${normalized === "dark" ? "light" : "dark"} theme`);
      toggle.title = `Switch to ${normalized === "dark" ? "light" : "dark"} theme`;
    }
    if (persist) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences)); } catch (_) {} }
    if (announce) window.dispatchEvent(new CustomEvent("nems:state-change", { detail: { theme: normalized } }));
  }

  window.NEMSState = {
    get theme() { return preferences.theme || "light"; },
    setTheme(theme) { applyTheme(theme, true); }
  };
  applyTheme(window.NEMSState.theme, false);
  window.addEventListener("storage", event => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try { preferences = JSON.parse(event.newValue) || {}; applyTheme(preferences.theme, true, false); } catch (_) {}
  });
})();
