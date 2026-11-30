
/* NEMS navigation and page routing. */
(function () {
  "use strict";

  const nav = document.getElementById("main-nav");
  const crumb = document.getElementById("crumb-current");
  const content = document.getElementById("page-content");

  const iconURL = name =>
    `https://api.iconify.design/lucide/${name}.svg?color=%238b929e`;

  function moduleIcon(page) {
    const names = {
      people: "users",
      governance: "landmark",
      documents: "folder-open",
      workflows: "git-branch",
      performance: "chart-no-axes-combined",
      security: "shield-check",
      knowledge: "book-open",
      admin: "settings"
    };

    const name = names[page];

    return name
      ? `<img src="${iconURL(name)}" alt="" aria-hidden="true" style="width:20px;height:20px">`
      : "";
  }

  function showPage(page) {
    const item = window.NEMS_DEMO?.modules?.[page];

    if (!item) return;

    document.querySelectorAll(".nav-item[data-page]").forEach(element => {
      element.classList.toggle("active", element.dataset.page === page);
    });

    if (crumb) crumb.textContent = item.title;

    if (page === "dashboard") {
      if (location.hash) {
        history.replaceState(null, "", location.pathname + location.search);
      }

      if (content) {
        content.innerHTML = window.NEMSDashboard || "";
      }

      window.NEMSOverview?.render();
      window.NEMSActivity?.render();

    } else if (page === "governance" && window.NEMS_Governance) {
      if (location.hash !== "#governance") {
        history.replaceState(null, "", "#governance");
      }

      window.NEMS_Governance.render();

    } else if (page === "documents" && window.NEMS_Documents) {
      if (location.hash !== "#documents") {
        history.replaceState(null, "", "#documents");
      }

      window.NEMS_Documents.render();

    } else if (page === "people" && window.NEMSPeople) {
      if (location.hash !== "#people") {
        history.replaceState(null, "", "#people");
      }

      window.NEMSPeople.render();

    } else if (page === "workflows" && window.NEMSWorkflows) {
      if (location.hash !== "#workflows") {
        history.replaceState(null, "", "#workflows");
      }

      window.NEMSWorkflows.render();

    } else if (page === "performance" && window.NEMSPerformance) {
      if (location.hash !== "#performance") {
        history.replaceState(null, "", "#performance");
      }

      window.NEMSPerformance.render();

    } else if (page === "security" && window.NEMSSecurity) {
      if (location.hash !== "#security") {
        history.replaceState(null, "", "#security");
      }

      window.NEMSSecurity.render();

    } else if (page === "knowledge" && window.NEMSKnowledge) {
      if (location.hash !== "#knowledge") {
        history.replaceState(null, "", "#knowledge");
      }

      window.NEMSKnowledge.render();

    } else if (page === "admin" && window.NEMSAdmin) {
      if (location.hash !== "#admin") {
        history.replaceState(null, "", "#admin");
      }

      window.NEMSAdmin.render();

    } else {
      if (location.hash !== `#${page}`) {
        history.replaceState(null, "", `#${page}`);
      }

      if (content) {
        content.innerHTML = `
          <div class="page-heading">
            <div>
              <div class="eyebrow">
                NEMS MODULE
                <span class="eyebrow-line"></span>
                PROTOTYPE WORKSPACE
              </div>
              <h1>${item.title}</h1>
              <p class="page-subtitle">${item.description}</p>
            </div>

            <div class="heading-actions">
              <button class="button button-quiet" data-page="dashboard">
                Back to overview
              </button>
              <button class="button button-primary" id="module-action">
                New record
              </button>
            </div>
          </div>

          <section class="panel" style="min-height:250px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start">
            <div class="module-icon icon-red" style="width:42px;height:42px;margin-bottom:15px">
              ${moduleIcon(page)}
            </div>

            <div class="section-kicker">MODULE FOUNDATION</div>

            <h2 style="font:700 20px Manrope;margin:8px 0">
              This workspace is ready to be developed.
            </h2>

            <p style="max-width:560px;color:var(--muted);font-size:12px;line-height:1.7">
              ${item.description}
              We will build this module with its own data model,
              workflows, permissions and reusable interface components,
              then connect it to the wider NEMS environment.
            </p>

            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
              <span class="count-pill">IN DEVELOPMENT</span>
              <span class="count-pill" style="color:#64748b;background:var(--surface-2)">
                DEMO DATA ONLY
              </span>
            </div>
          </section>

          <div style="margin-top:16px;color:var(--muted);font-size:10px">
            Next: define the module's records, user journeys, actions and acceptance criteria.
          </div>
        `;
      }

      document.getElementById("module-action")?.addEventListener("click", () => {
        window.NEMSApp?.toast(
          "This module will be implemented in a later build phase."
        );
      });
    }

    document.getElementById("sidebar")?.classList.remove("open");
  }

  window.NEMSNavigation = { showPage };

  nav?.addEventListener("click", event => {
    const button = event.target.closest("[data-page]");

    if (button) {
      showPage(button.dataset.page);
    }
  });

  document.addEventListener("click", event => {
    const element = event.target.closest("[data-page]");

    if (element && !element.closest("#main-nav")) {
      showPage(element.dataset.page);
    }
  });

  if (
    location.hash &&
    window.NEMS_DEMO?.modules?.[location.hash.slice(1)]
  ) {
    showPage(location.hash.slice(1));
  }
})();
