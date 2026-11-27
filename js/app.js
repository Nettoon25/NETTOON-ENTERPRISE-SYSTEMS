(function () {
  const dashboard = document.getElementById("page-content").innerHTML;
  window.NEMSDashboard = dashboard;
  const toast = document.getElementById("toast");
  let toastTimer;
  function notify(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }
  window.NEMSApp = { toast: notify };
 
document.addEventListener("click", event => {
  const toggle = event.target.closest("#theme-toggle");
  if (!toggle) return;

  const currentTheme =
    window.NEMSState?.theme ||
    (document.body.classList.contains("dark") ? "dark" : "light");

  const nextTheme = currentTheme === "dark" ? "light" : "dark";

  if (window.NEMSState?.setTheme) {
    window.NEMSState.setTheme(nextTheme);
  } else {
    document.body.classList.toggle("dark", nextTheme === "dark");
  }

  document.documentElement.dataset.theme = nextTheme;
});

  document.getElementById("menu-toggle").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
  document.getElementById("dismiss-strip").addEventListener("click", () => document.querySelector(".prototype-strip").remove());
  document.getElementById("notifications").addEventListener("click", () => notify("You are all caught up in this demo workspace."));
  document.addEventListener("click", e => {
    if (!e.target.closest("#export-overview")) return;
    const d = window.NEMSCore?.dashboard() || {};
    const csv = "Metric,Value\nPeople,"+(d.people||0)+"\nDepartments,"+(d.departments||0)+"\nGovernance records,"+(d.governance||0)+"\nActive documents,"+(d.documents||0)+"\nShared documents,"+(d.shared||0)+"\n";
    const blob = new Blob([csv], {type:"text/csv"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "nems-demo-overview.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Demo overview exported.");
  });
  const search = document.getElementById("global-search");
  search.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      const query = search.value.trim().toLowerCase();
      const match = Object.entries(window.NEMS_DEMO.modules).find(([key, value]) => key.includes(query) || value.title.toLowerCase().includes(query));
      if (match) window.NEMSNavigation.showPage(match[0]);
      else notify(query ? "No matching module found." : "Type a module name to search.");
    }
  });
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); search.focus(); }
    if (e.key === "Escape") document.getElementById("sidebar").classList.remove("open");
  });
  window.addEventListener("hashchange", () => {
    const page = location.hash.slice(1);
    if (page && window.NEMS_DEMO.modules[page]) window.NEMSNavigation.showPage(page);
  });
})();