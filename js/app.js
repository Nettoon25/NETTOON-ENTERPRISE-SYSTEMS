/* NEMS application shell interactions. */
(function () {
  "use strict";

  const toast = document.getElementById("toast");
  let toastTimer = null;

  function notify(message) {
    if (!toast) return;
    toast.textContent = String(message || "");
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  window.NEMSApp = { toast: notify };

  document.addEventListener("click", event => {
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (!target) return;

    const themeButton = target.closest("#theme-toggle");
    if (themeButton) {
      const current = window.NEMSState?.theme ||
        (document.body.classList.contains("dark") ? "dark" : "light");
      const next = current === "dark" ? "light" : "dark";
      if (window.NEMSState?.setTheme) {
        window.NEMSState.setTheme(next);
      } else {
        document.body.classList.toggle("dark", next === "dark");
        document.documentElement.dataset.theme = next;
      }
      return;
    }

    const menuButton = target.closest("#menu-toggle");
    if (menuButton) {
      document.getElementById("sidebar")?.classList.toggle("open");
      return;
    }

    const dismissButton = target.closest("#dismiss-strip");
    if (dismissButton) {
      document.querySelector(".prototype-strip")?.remove();
      return;
    }

    // Notifications are intentionally handled only by activity.js.
    // Do not attach a second handler here.
    if (target.closest("#notifications")) return;

    if (target.closest("#export-overview")) {
      const data = window.NEMSCore?.dashboard?.() || {};
      const rows = [
        ["Metric", "Value"],
        ["People", data.people || 0],
        ["Departments", data.departments || 0],
        ["Governance records", data.governance || 0],
        ["Active documents", data.documents || 0],
        ["Shared documents", data.shared || 0]
      ];
      const csv = rows.map(row => row.map(value =>
        `"${String(value).replace(/"/g, '""')}"`
      ).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "nems-overview.csv";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify("Overview exported.");
    }
  });

  const search = document.getElementById("global-search");
  search?.addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    const query = search.value.trim().toLowerCase();
    const modules = window.NEMS_DEMO?.modules || {};
    const match = Object.entries(modules).find(([key, value]) =>
      key.toLowerCase().includes(query) ||
      String(value.title || "").toLowerCase().includes(query)
    );

    if (match) window.NEMSNavigation?.showPage?.(match[0]);
    else notify(query ? "No matching module found." : "Type a module name to search.");
  });

  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      search?.focus();
    }
    if (event.key === "Escape") {
      document.getElementById("sidebar")?.classList.remove("open");
    }
  });

  window.addEventListener("hashchange", () => {
    const page = location.hash.slice(1);
    if (page && window.NEMS_DEMO?.modules?.[page]) {
      window.NEMSNavigation?.showPage?.(page);
    }
  });
})();