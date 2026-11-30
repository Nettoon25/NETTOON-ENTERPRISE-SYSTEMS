
/*
 * NEMS Forms & Workflows
 * Version: 1.0.0
 *
 * Responsibilities:
 * - Manage reusable internal form definitions.
 * - Create and track form submissions.
 * - Coordinate sequential review and approval decisions.
 * - Preserve submission and decision history.
 * - Reference the Integration department directory and People & HR.
 * - Record significant activity through NEMS Integration.
 *
 * Storage:
 * - Local browser storage for this prototype.
 *
 * Ownership:
 * - Forms & Workflows owns form definitions, submissions,
 *   workflow stages, review decisions and approval history.
 * - Integration owns the department directory and shared activity.
 * - People & HR owns personnel identities.
 *
 * This prototype does not provide secure authentication or
 * server-side authorization.
 */

(function () {
  "use strict";

  if (window.NEMSWorkflows) return;

  const VERSION = "1.0.0";
  const STORAGE_KEY = "nems-workflows-demo-v1";

  const STATUS = {
    DRAFT: "Draft",
    SUBMITTED: "Submitted",
    REVIEW: "Under review",
    CHANGES: "Changes requested",
    REJECTED: "Rejected",
    APPROVED: "Approved",
    COMPLETED: "Completed"
  };

  const FORM_STATUS = {
    DRAFT: "Draft",
    PUBLISHED: "Published",
    ARCHIVED: "Archived"
  };

  const FIELD_TYPES = [
    "text",
    "textarea",
    "number",
    "date",
    "email",
    "select",
    "checkbox"
  ];

  const DEFAULT_TEMPLATES = [
    {
      name: "Leave request",
      category: "People & HR",
      description: "Request annual, sick or other approved leave.",
      fields: [
        { label: "Leave type", type: "select", required: true, options: ["Annual leave", "Sick leave", "Compassionate leave", "Unpaid leave"] },
        { label: "Start date", type: "date", required: true },
        { label: "End date", type: "date", required: true },
        { label: "Reason", type: "textarea", required: true }
      ]
    },
    {
      name: "Expense claim",
      category: "Finance",
      description: "Submit an expense for review and reimbursement.",
      fields: [
        { label: "Expense description", type: "text", required: true },
        { label: "Expense category", type: "select", required: true, options: ["Travel", "Transport", "Office supplies", "Communication", "Other"] },
        { label: "Amount", type: "number", required: true },
        { label: "Date incurred", type: "date", required: true },
        { label: "Supporting details", type: "textarea", required: false }
      ]
    },
    {
      name: "Procurement request",
      category: "Administration",
      description: "Request the purchase of goods or services.",
      fields: [
        { label: "Item or service", type: "text", required: true },
        { label: "Quantity", type: "number", required: true },
        { label: "Estimated cost", type: "number", required: true },
        { label: "Business justification", type: "textarea", required: true },
        { label: "Required by", type: "date", required: false }
      ]
    },
    {
      name: "Internal request",
      category: "General",
      description: "Submit a general internal company request.",
      fields: [
        { label: "Request title", type: "text", required: true },
        { label: "Request category", type: "select", required: true, options: ["Operational", "Administrative", "Technical", "Other"] },
        { label: "Request details", type: "textarea", required: true },
        { label: "Required by", type: "date", required: false }
      ]
    },
    {
      name: "Asset request",
      category: "Administration",
      description: "Request company equipment or an assigned asset.",
      fields: [
        { label: "Asset requested", type: "text", required: true },
        { label: "Quantity", type: "number", required: true },
        { label: "Purpose", type: "textarea", required: true },
        { label: "Required by", type: "date", required: false }
      ]
    }
  ];

  let state = loadState();
  let activeTab = "submissions";
  let searchQuery = "";
  let statusFilter = "All";
  let modal = null;

  let originalShowPage = null;
  let wrappedShowPage = null;

  /* ---------------------------------------------------------
     UTILITIES
  --------------------------------------------------------- */

  function uid(prefix) {
    return (prefix || "WF") + "-" +
      Date.now().toString(36).toUpperCase() + "-" +
      Math.random().toString(36).slice(2, 7).toUpperCase();
  }

  function now() {
    return new Date().toISOString();
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function slug(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function formatDate(value) {
    if (!value) return "Not recorded";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Not recorded";

    return date.toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function formatDateTime(value) {
    if (!value) return "Not recorded";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Not recorded";

    return date.toLocaleString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function notify(message) {
    if (window.NEMSApp?.toast) {
      window.NEMSApp.toast(message);
      return;
    }

    const toast = document.getElementById("toast");
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2600);
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("NEMS Workflows: storage error", error);
      notify("Unable to save Forms & Workflows data. Check browser storage.");
      return false;
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          version: VERSION,
          forms: [],
          submissions: []
        };
      }

      const parsed = JSON.parse(raw);

      return {
        version: VERSION,
        forms: Array.isArray(parsed.forms) ? parsed.forms : [],
        submissions: Array.isArray(parsed.submissions)
          ? parsed.submissions
          : []
      };
    } catch (error) {
      console.error("NEMS Workflows: unable to load saved data", error);

      return {
        version: VERSION,
        forms: [],
        submissions: []
      };
    }
  }

  function createHistoryEntry(action, detail, actor) {
    return {
      id: uid("HIS"),
      action: String(action || ""),
      detail: String(detail || ""),
      actor: actor || getActorName(),
      actorId: getActorId(),
      createdAt: now()
    };
  }

  function getActorId() {
    try {
      return window.NEMSActivity?.getCurrentActor?.() || null;
    } catch (_) {
      return null;
    }
  }

  function getActorName() {
    const actorId = getActorId();

    if (actorId) {
      try {
        const person = window.NEMSIntegration?.getPerson?.(actorId);

        if (person) {
          return person.fullName ||
            person.name ||
            [person.firstName, person.middleName, person.lastName]
              .filter(Boolean)
              .join(" ") ||
            actorId;
        }
      } catch (_) {}
    }

    return "NETTOON Operator";
  }

  function emitActivity(action, detail, entity) {
    try {
      const integration = window.NEMSIntegration;

      if (typeof integration?.emit === "function") {
        integration.emit({
          module: "workflows",
          action: action,
          detail: detail,
          entityId: entity?.id || null,
          entityType: entity?.type || "workflow",
          entityName: entity?.name || entity?.title || "",
          actorId: getActorId(),
          actor: getActorName()
        });
      }
    } catch (error) {
      console.warn("NEMS Workflows: activity event was not recorded.", error);
    }
  }

  function icon(name) {
    return '<img src="https://api.iconify.design/lucide/' +
      encodeURIComponent(name) +
      '.svg?color=%238b929e" alt="" aria-hidden="true">';
  }

  function statusClass(status) {
    return slug(status);
  }

  function statusBadge(status) {
    return '<span class="wf-status ' + statusClass(status) + '">' +
      escapeHTML(status) +
      "</span>";
  }

  function emptyState(title, description, actionLabel, action) {
    return `
      <div class="wf-empty">
        <strong>${escapeHTML(title)}</strong>
        <p>${escapeHTML(description)}</p>
        ${actionLabel ? `
          <button class="wf-button secondary" data-wf-action="${escapeHTML(action)}">
            ${escapeHTML(actionLabel)}
          </button>
        ` : ""}
      </div>
    `;
  }

  function normalizeFields(fields) {
    if (!Array.isArray(fields)) return [];

    return fields.map((field, index) => ({
      id: field.id || uid("FLD"),
      label: String(field.label || "Untitled field"),
      type: FIELD_TYPES.includes(field.type) ? field.type : "text",
      required: Boolean(field.required),
      options: Array.isArray(field.options)
        ? field.options.map(String).filter(Boolean)
        : [],
      order: index
    }));
  }

  function getForm(formId) {
    return state.forms.find(form => form.id === formId) || null;
  }

  function getSubmission(submissionId) {
    return state.submissions.find(item => item.id === submissionId) || null;
  }

  function getDepartmentOptions() {
    try {
      const departments = window.NEMSIntegration?.departments?.();

      if (Array.isArray(departments)) {
        return departments
          .filter(item => item && item.status !== "Inactive")
          .map(item => ({
            id: item.id,
            name: item.name || item.code || item.id
          }));
      }
    } catch (error) {
      console.warn("NEMS Workflows: department lookup unavailable.", error);
    }

    return [];
  }

  function getPeopleOptions() {
    try {
      const api = window.NEMSPeople || window.NEMSPeopleHR;

      if (Array.isArray(api?.people)) return api.people;
      if (Array.isArray(api?.getPeople?.())) return api.getPeople();
      if (Array.isArray(api?.getAll?.())) return api.getAll();
    } catch (error) {
      console.warn("NEMS Workflows: People lookup unavailable.", error);
    }

    return [];
  }

  function personLabel(person) {
    return person.fullName ||
      person.name ||
      [person.firstName, person.middleName, person.lastName]
        .filter(Boolean)
        .join(" ") ||
      person.id ||
      person.personnelId ||
      "Unnamed person";
  }

  function getPersonName(personId) {
    if (!personId) return "";

    try {
      const person = window.NEMSIntegration?.getPerson?.(personId);
      if (person) return personLabel(person);
    } catch (_) {}

    const person = getPeopleOptions().find(item =>
      item.id === personId ||
      item.personId === personId ||
      item.personnelId === personId
    );

    return person ? personLabel(person) : personId;
  }

  function createDefaultWorkflow(departmentId) {
    return [
      {
        id: uid("STG"),
        name: "Department review",
        departmentId: departmentId || "",
        approverId: "",
        order: 1
      },
      {
        id: uid("STG"),
        name: "Final approval",
        departmentId: "",
        approverId: "",
        order: 2
      }
    ];
  }

  function getNextStage(submission) {
    const stages = Array.isArray(submission.workflow)
      ? submission.workflow
      : [];

    return stages.find(stage => !stage.decision) || null;
  }

  function currentStageName(submission) {
    if (submission.status === STATUS.APPROVED ||
        submission.status === STATUS.COMPLETED ||
        submission.status === STATUS.REJECTED) {
      return submission.status;
    }

    const stage = getNextStage(submission);
    return stage ? stage.name : "Awaiting completion";
  }

  /* ---------------------------------------------------------
     MODULE STYLESHEET
  --------------------------------------------------------- */

  function loadStylesheet() {
    const existing = document.querySelector(
      'link[data-nems-workflows-style="true"]'
    );

    if (existing) return;

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "css/workflows.css";
    link.dataset.nemsWorkflowsStyle = "true";
    document.head.appendChild(link);
  }

  /* ---------------------------------------------------------
     NAVIGATION INTEGRATION
  --------------------------------------------------------- */

  function showModule() {
    const page = document.getElementById("page-content");
    if (!page) return;

    closeModal();
    render();
    document.getElementById("sidebar")?.classList.remove("open");
  }

  function installNavigationAdapter() {
    const navigation = window.NEMSNavigation;

    if (navigation && typeof navigation.showPage === "function" &&
        !navigation.showPage.__nemsWorkflowsWrapped) {
      originalShowPage = navigation.showPage;

      wrappedShowPage = function (pageName, ...args) {
        if (pageName === "workflows") {
          showModule();
          return;
        }

        return originalShowPage.call(this, pageName, ...args);
      };

      wrappedShowPage.__nemsWorkflowsWrapped = true;
      navigation.showPage = wrappedShowPage;
    }

    document.addEventListener("click", function (event) {
      const target = event.target instanceof Element
        ? event.target
        : event.target?.parentElement;

      if (!target) return;

      const pageLink = target.closest('[data-page="workflows"]');

      if (pageLink) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showModule();
      }
    }, true);

    if (location.hash.replace(/^#/, "") === "workflows") {
      showModule();
    }
  }

  /* ---------------------------------------------------------
     DASHBOARD
  --------------------------------------------------------- */

  function render() {
    const page = document.getElementById("page-content");
    if (!page) return;

    loadStylesheet();

    const publishedForms = state.forms.filter(
      form => form.status === FORM_STATUS.PUBLISHED
    ).length;

    const pending = state.submissions.filter(item =>
      [STATUS.SUBMITTED, STATUS.REVIEW].includes(item.status)
    ).length;

    const approved = state.submissions.filter(item =>
      [STATUS.APPROVED, STATUS.COMPLETED].includes(item.status)
    ).length;

    const drafts = state.submissions.filter(item =>
      item.status === STATUS.DRAFT
    ).length;

    page.innerHTML = `
      <div class="wf-page">
        <div class="wf-heading">
          <div>
            <div class="wf-eyebrow">COMPANY OPERATIONS / WORKFLOW MANAGEMENT</div>
            <h1>Forms &amp; workflows</h1>
            <p>Manage internal requests, submissions, reviews and approval pathways.</p>
          </div>
          <button class="wf-button" data-wf-action="new-submission">
            ${icon("plus")}
            New submission
          </button>
        </div>

        <div class="wf-metrics">
          <article class="wf-metric">
            <div class="wf-metric-label">Published forms</div>
            <div class="wf-metric-value">${publishedForms}</div>
            <div class="wf-metric-note">Available for internal use</div>
          </article>

          <article class="wf-metric">
            <div class="wf-metric-label">Awaiting review</div>
            <div class="wf-metric-value">${pending}</div>
            <div class="wf-metric-note">Submitted or under review</div>
          </article>

          <article class="wf-metric">
            <div class="wf-metric-label">Approved</div>
            <div class="wf-metric-value">${approved}</div>
            <div class="wf-metric-note">Approved or completed records</div>
          </article>

          <article class="wf-metric">
            <div class="wf-metric-label">Draft submissions</div>
            <div class="wf-metric-value">${drafts}</div>
            <div class="wf-metric-note">Not yet submitted</div>
          </article>
        </div>

        <div class="wf-main-grid">
          <section class="wf-panel">
            <div class="wf-section-heading">
              <div>
                <h2>Start a request</h2>
                <p>Create a submission using an available company form.</p>
              </div>
              <button class="wf-button secondary small" data-wf-action="new-form">
                Create form
              </button>
            </div>

            ${renderQuickForms()}
          </section>

          <section class="wf-panel">
            <div class="wf-section-heading">
              <div>
                <h2>Workflow overview</h2>
                <p>Current submission distribution.</p>
              </div>
            </div>

            ${renderWorkflowSummary()}
          </section>
        </div>

        <div class="wf-toolbar">
          <div class="wf-tabs" role="tablist" aria-label="Forms and workflow sections">
            ${renderTab("submissions", "Submissions")}
            ${renderTab("forms", "Form library")}
            ${renderTab("reviews", "Reviews & approvals")}
            ${renderTab("activity", "History")}
          </div>
        </div>

        <div id="wf-tab-content">
          ${renderActiveTab()}
        </div>

        <footer class="page-footer">
          <span><b>NETTOON</b> Forms &amp; Workflows</span>
          <span>Prototype module · ${escapeHTML(VERSION)}</span>
        </footer>
      </div>
    `;

    ensureModalHost();
  }

  function renderTab(id, label) {
    return `
      <button class="wf-tab ${activeTab === id ? "active" : ""}"
        role="tab"
        aria-selected="${activeTab === id}"
        data-wf-tab="${id}">
        ${label}
      </button>
    `;
  }

  function renderQuickForms() {
    const forms = state.forms.filter(
      form => form.status === FORM_STATUS.PUBLISHED
    ).slice(0, 4);

    if (!forms.length) {
      return emptyState(
        "No published forms yet",
        "Create a form or start with one of the built-in templates.",
        "Create your first form",
        "new-form"
      );
    }

    return `
      <div class="wf-quick-list">
        ${forms.map(form => `
          <div class="wf-quick-item">
            <span class="wf-symbol">${icon("file-text")}</span>
            <div>
              <strong>${escapeHTML(form.name)}</strong>
              <small>${escapeHTML(form.category || "General")} · ${form.fields.length} fields</small>
            </div>
            <button class="wf-button secondary small"
              data-wf-action="use-form"
              data-id="${escapeHTML(form.id)}">
              Use form
            </button>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderWorkflowSummary() {
    const counts = [
      { label: "Draft", value: STATUS.DRAFT },
      { label: "Submitted", value: STATUS.SUBMITTED },
      { label: "Under review", value: STATUS.REVIEW },
      { label: "Changes requested", value: STATUS.CHANGES },
      { label: "Approved", value: STATUS.APPROVED },
      { label: "Rejected", value: STATUS.REJECTED }
    ];

    return `
      <div class="wf-quick-list">
        ${counts.map(item => {
          const count = state.submissions.filter(
            submission => submission.status === item.value
          ).length;

          return `
            <div class="wf-row">
              <span style="font-size:11px">${escapeHTML(item.label)}</span>
              <strong style="font-size:12px">${count}</strong>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderActiveTab() {
    if (activeTab === "forms") return renderForms();
    if (activeTab === "reviews") return renderReviews();
    if (activeTab === "activity") return renderActivity();
    return renderSubmissions();
  }

  function renderTabContent() {
    const container = document.getElementById("wf-tab-content");
    if (container) container.innerHTML = renderActiveTab();
  }

  /* ---------------------------------------------------------
     SUBMISSIONS
  --------------------------------------------------------- */

  function renderSubmissions() {
    let submissions = [...state.submissions];

    if (statusFilter !== "All") {
      submissions = submissions.filter(
        item => item.status === statusFilter
      );
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();

      submissions = submissions.filter(item => {
        const form = getForm(item.formId);

        return [
          item.reference,
          item.title,
          item.submitterName,
          item.departmentName,
          form?.name,
          item.status
        ].join(" ").toLowerCase().includes(query);
      });
    }

    submissions.sort((a, b) =>
      new Date(b.updatedAt || b.createdAt) -
      new Date(a.updatedAt || a.createdAt)
    );

    return `
      <section class="wf-panel">
        <div class="wf-section-heading">
          <div>
            <h2>Submission register</h2>
            <p>All requests and forms submitted within the workspace.</p>
          </div>
          <button class="wf-button small" data-wf-action="new-submission">
            ${icon("plus")} New submission
          </button>
        </div>

        <div class="wf-toolbar">
          <input class="wf-search"
            id="wf-search"
            type="search"
            placeholder="Search submissions..."
            value="${escapeHTML(searchQuery)}">

          <select class="wf-search" id="wf-status-filter" aria-label="Filter by status">
            ${["All", ...Object.values(STATUS)].map(value => `
              <option value="${escapeHTML(value)}"
                ${statusFilter === value ? "selected" : ""}>
                ${escapeHTML(value === "All" ? "All statuses" : value)}
              </option>
            `).join("")}
          </select>
        </div>

        ${submissions.length ? `
          <div class="wf-record-list">
            ${submissions.map(renderSubmissionCard).join("")}
          </div>
        ` : emptyState(
          "No matching submissions",
          state.submissions.length
            ? "Try changing the search or status filter."
            : "Submissions created from published forms will appear here.",
          state.forms.some(form => form.status === FORM_STATUS.PUBLISHED)
            ? "Create a submission"
            : "Create a form",
          state.forms.some(form => form.status === FORM_STATUS.PUBLISHED)
            ? "new-submission"
            : "new-form"
        )}
      </section>
    `;
  }

  function renderSubmissionCard(item) {
    const form = getForm(item.formId);

    return `
      <article class="wf-item-card">
        <div class="wf-card-heading">
          <div>
            <div class="wf-card-title">${escapeHTML(item.title || form?.name || "Untitled submission")}</div>
            <div class="wf-card-description">
              ${escapeHTML(item.reference)} · ${escapeHTML(form?.name || "Form unavailable")}
            </div>
          </div>
          ${statusBadge(item.status)}
        </div>

        <div class="wf-card-meta">
          <span>Submitted by: ${escapeHTML(item.submitterName || "Unknown")}</span>
          <span>Department: ${escapeHTML(item.departmentName || "Not assigned")}</span>
          <span>Updated: ${formatDate(item.updatedAt || item.createdAt)}</span>
          <span>Stage: ${escapeHTML(currentStageName(item))}</span>
        </div>

        <div class="wf-card-footer">
          <span class="wf-help">${item.history?.length || 0} history entries</span>
          <div class="wf-actions">
            <button class="wf-button secondary small"
              data-wf-action="view-submission"
              data-id="${escapeHTML(item.id)}">
              View record
            </button>

            ${item.status === STATUS.DRAFT ? `
              <button class="wf-button small"
                data-wf-action="submit-draft"
                data-id="${escapeHTML(item.id)}">
                Submit
              </button>
            ` : ""}
          </div>
        </div>
      </article>
    `;
  }

  function renderReviews() {
    const reviews = state.submissions.filter(item =>
      [STATUS.SUBMITTED, STATUS.REVIEW, STATUS.CHANGES].includes(item.status)
    );

    return `
      <section class="wf-panel">
        <div class="wf-section-heading">
          <div>
            <h2>Reviews &amp; approvals</h2>
            <p>Review submitted requests and record decisions.</p>
          </div>
        </div>

        ${reviews.length ? `
          <div class="wf-record-list">
            ${reviews.map(item => {
              const form = getForm(item.formId);
              const stage = getNextStage(item);

              return `
                <article class="wf-item-card">
                  <div class="wf-card-heading">
                    <div>
                      <div class="wf-card-title">${escapeHTML(item.title)}</div>
                      <div class="wf-card-description">
                        ${escapeHTML(item.reference)} · ${escapeHTML(form?.name || "Form")}
                      </div>
                    </div>
                    ${statusBadge(item.status)}
                  </div>

                  <div class="wf-card-meta">
                    <span>Requester: ${escapeHTML(item.submitterName)}</span>
                    <span>Department: ${escapeHTML(item.departmentName || "Not assigned")}</span>
                    <span>Next stage: ${escapeHTML(stage?.name || "No pending stage")}</span>
                  </div>

                  <div class="wf-card-footer">
                    <span class="wf-help">Current stage: ${escapeHTML(currentStageName(item))}</span>
                    <div class="wf-actions">
                      <button class="wf-button secondary small"
                        data-wf-action="view-submission"
                        data-id="${escapeHTML(item.id)}">
                        Open review
                      </button>
                    </div>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        ` : emptyState(
          "No items awaiting review",
          "Submitted requests requiring a review decision will appear here."
        )}
      </section>
    `;
  }

  function renderForms() {
    const forms = [...state.forms].sort((a, b) =>
      new Date(b.updatedAt || b.createdAt) -
      new Date(a.updatedAt || a.createdAt)
    );

    return `
      <section class="wf-panel">
        <div class="wf-section-heading">
          <div>
            <h2>Form library</h2>
            <p>Create reusable forms for internal company processes.</p>
          </div>
          <button class="wf-button small" data-wf-action="new-form">
            ${icon("plus")} Create form
          </button>
        </div>

        <div class="wf-toolbar">
          <input class="wf-search"
            id="wf-search"
            type="search"
            placeholder="Search forms..."
            value="${escapeHTML(searchQuery)}">
        </div>

        ${forms.length ? `
          <div class="wf-record-list">
            ${forms.filter(form =>
              !searchQuery ||
              [form.name, form.category, form.description]
                .join(" ").toLowerCase().includes(searchQuery.toLowerCase())
            ).map(form => {
              const uses = state.submissions.filter(
                item => item.formId === form.id
              ).length;

              return `
                <article class="wf-item-card">
                  <div class="wf-card-heading">
                    <div>
                      <div class="wf-card-title">${escapeHTML(form.name)}</div>
                      <div class="wf-card-description">${escapeHTML(form.description || "No description provided.")}</div>
                    </div>
                    ${statusBadge(form.status)}
                  </div>

                  <div class="wf-card-meta">
                    <span>Category: ${escapeHTML(form.category || "General")}</span>
                    <span>Fields: ${form.fields.length}</span>
                    <span>Submissions: ${uses}</span>
                    <span>Updated: ${formatDate(form.updatedAt || form.createdAt)}</span>
                  </div>

                  <div class="wf-card-footer">
                    <span class="wf-help">Version ${Number(form.version || 1)}</span>
                    <div class="wf-actions">
                      ${form.status === FORM_STATUS.PUBLISHED ? `
                        <button class="wf-button small"
                          data-wf-action="use-form"
                          data-id="${escapeHTML(form.id)}">
                          Use form
                        </button>
                      ` : ""}

                      <button class="wf-button secondary small"
                        data-wf-action="edit-form"
                        data-id="${escapeHTML(form.id)}">
                        Edit
                      </button>

                      <button class="wf-button secondary small"
                        data-wf-action="toggle-form"
                        data-id="${escapeHTML(form.id)}">
                        ${form.status === FORM_STATUS.PUBLISHED ? "Archive" : "Publish"}
                      </button>
                    </div>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        ` : emptyState(
          "Your form library is empty",
          "Create a reusable form or choose a template to get started.",
          "Create your first form",
          "new-form"
        )}
      </section>
    `;
  }

  function renderActivity() {
    const entries = state.submissions
      .flatMap(item => (item.history || []).map(entry => ({
        ...entry,
        reference: item.reference,
        submissionTitle: item.title
      })))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return `
      <section class="wf-panel">
        <div class="wf-section-heading">
          <div>
            <h2>Workflow history</h2>
            <p>Recorded actions and decisions across submissions.</p>
          </div>
        </div>

        ${entries.length ? `
          <div class="wf-history">
            ${entries.map(entry => `
              <div class="wf-history-item">
                <strong>${escapeHTML(entry.action)}</strong>
                <p>${escapeHTML(entry.submissionTitle)} · ${escapeHTML(entry.reference)}</p>
                <p>${escapeHTML(entry.detail || "")}</p>
                <time>${formatDateTime(entry.createdAt)} · ${escapeHTML(entry.actor || "System")}</time>
              </div>
            `).join("")}
          </div>
        ` : emptyState(
          "No workflow history yet",
          "Submission creation, review and approval events will be recorded here."
        )}
      </section>
    `;
  }

  /* ---------------------------------------------------------
     MODAL HOST AND FORM BUILDER
  --------------------------------------------------------- */

  function ensureModalHost() {
    if (document.getElementById("wf-modal-backdrop")) return;

    const backdrop = document.createElement("div");
    backdrop.className = "wf-modal-backdrop";
    backdrop.id = "wf-modal-backdrop";
    backdrop.setAttribute("aria-hidden", "true");

    backdrop.innerHTML = `
      <div class="wf-modal" role="dialog" aria-modal="true"
        aria-labelledby="wf-modal-title">
        <div id="wf-modal-content"></div>
      </div>
    `;

    backdrop.addEventListener("click", event => {
      if (event.target === backdrop) closeModal();
    });

    document.body.appendChild(backdrop);
  }

  function openModal(title, description, content, footer, wide) {
    ensureModalHost();

    const backdrop = document.getElementById("wf-modal-backdrop");
    const modalElement = backdrop.querySelector(".wf-modal");

    modalElement.classList.toggle("wide", Boolean(wide));

    document.getElementById("wf-modal-content").innerHTML = `
      <div class="wf-modal-heading">
        <div>
          <h2 id="wf-modal-title">${escapeHTML(title)}</h2>
          <p>${escapeHTML(description || "")}</p>
        </div>
        <button class="wf-close" type="button" data-wf-action="close-modal"
          aria-label="Close dialog">&times;</button>
      </div>

      <div class="wf-modal-body">${content}</div>

      ${footer ? `<div class="wf-modal-footer">${footer}</div>` : ""}
    `;

    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
    modal = title;

    const firstInput = backdrop.querySelector(
      "input:not([type=hidden]), select, textarea, button"
    );

    firstInput?.focus();
  }

  function closeModal() {
    const backdrop = document.getElementById("wf-modal-backdrop");
    if (!backdrop) return;

    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
    modal = null;
  }

  function openNewForm(existingForm) {
    const form = existingForm || {
      id: "",
      name: "",
      category: "General",
      description: "",
      status: FORM_STATUS.DRAFT,
      fields: [],
      workflow: [],
      version: 1
    };

    const isEdit = Boolean(existingForm);

    const templateOptions = DEFAULT_TEMPLATES.map((template, index) => `
      <option value="${index}">${escapeHTML(template.name)} · ${escapeHTML(template.category)}</option>
    `).join("");

    openModal(
      isEdit ? "Edit form" : "Create a form",
      "Define the form details, fields and review pathway.",
      `
        <form id="wf-form-builder">
          <input type="hidden" name="formId" value="${escapeHTML(form.id)}">

          <div class="wf-form-grid">
            <div class="wf-field">
              <label for="wf-form-name">Form name *</label>
              <input id="wf-form-name" name="name" required maxlength="100"
                value="${escapeHTML(form.name)}"
                placeholder="e.g. Staff leave request">
            </div>

            <div class="wf-field">
              <label for="wf-form-category">Category</label>
              <input id="wf-form-category" name="category" maxlength="60"
                value="${escapeHTML(form.category || "General")}"
                placeholder="e.g. People & HR">
            </div>

            <div class="wf-field full">
              <label for="wf-form-description">Description</label>
              <textarea id="wf-form-description" name="description"
                maxlength="500"
                placeholder="Explain the purpose of this form...">${escapeHTML(form.description || "")}</textarea>
            </div>

            ${!isEdit ? `
              <div class="wf-field full">
                <label for="wf-template">Start from a template (optional)</label>
                <select id="wf-template" name="template">
                  <option value="">Blank form</option>
                  ${templateOptions}
                </select>
                <span class="wf-help">Choosing a template replaces the current field list.</span>
              </div>
            ` : ""}
          </div>

          <div class="wf-field-builder">
            <div class="wf-section-heading">
              <div>
                <h2>Form fields</h2>
                <p>Define the information a requester must provide.</p>
              </div>
              <button type="button" class="wf-button secondary small"
                data-wf-action="add-builder-field">
                ${icon("plus")} Add field
              </button>
            </div>

            <div id="wf-builder-fields">
              ${renderBuilderFields(form.fields)}
            </div>
          </div>

          <div class="wf-field-builder">
            <div class="wf-section-heading">
              <div>
                <h2>Approval pathway</h2>
                <p>Define the stages a submission should pass through.</p>
              </div>
              <button type="button" class="wf-button secondary small"
                data-wf-action="add-builder-stage">
                ${icon("plus")} Add stage
              </button>
            </div>

            <div id="wf-builder-stages">
              ${renderBuilderStages(form.workflow || [])}
            </div>

            <span class="wf-help">
              Stages are processed in order. A reviewer records a decision at each stage.
            </span>
          </div>
        </form>
      `,
      `
        <button class="wf-button secondary" data-wf-action="close-modal">Cancel</button>
        <button class="wf-button" data-wf-action="save-form">
          ${isEdit ? "Save changes" : "Save form"}
        </button>
      `,
      true
    );

    if (!form.fields.length) addBuilderField();
  }

  function renderBuilderFields(fields) {
    if (!fields.length) {
      return '<div class="wf-help" id="wf-no-fields">No fields added yet.</div>';
    }

    return fields.map(field => `
      <div class="wf-field-builder-row" data-field-row>
        <input type="text" data-field-label maxlength="100"
          aria-label="Field label"
          placeholder="Field label"
          value="${escapeHTML(field.label)}">

        <select data-field-type aria-label="Field type">
          ${FIELD_TYPES.map(type => `
            <option value="${type}" ${field.type === type ? "selected" : ""}>
              ${type.charAt(0).toUpperCase() + type.slice(1)}
            </option>
          `).join("")}
        </select>

        <label style="font-size:10px;display:flex;align-items:center;gap:4px">
          <input type="checkbox" data-field-required
            ${field.required ? "checked" : ""}>
          Required
        </label>

        <button type="button" class="wf-icon-button"
          data-wf-action="remove-builder-field"
          aria-label="Remove field">
          ${icon("trash-2")}
        </button>

        ${field.type === "select" ? `
          <input type="text" data-field-options
            placeholder="Options separated by commas"
            value="${escapeHTML((field.options || []).join(", "))}"
            style="grid-column:1/-1">
        ` : ""}
      </div>
    `).join("");
  }

  function renderBuilderStages(stages) {
    const departments = getDepartmentOptions();

    if (!stages.length) {
      return '<div class="wf-help" id="wf-no-stages">No approval stages configured. A submission will still be recorded and can be reviewed manually.</div>';
    }

    return stages.map((stage, index) => `
      <div class="wf-field-builder-row" data-stage-row>
        <input type="text" data-stage-name
          aria-label="Stage name"
          placeholder="Stage name"
          value="${escapeHTML(stage.name || "Review stage")}">

        <select data-stage-department aria-label="Responsible department">
          <option value="">Any department</option>
          ${departments.map(department => `
            <option value="${escapeHTML(department.id)}"
              ${stage.departmentId === department.id ? "selected" : ""}>
              ${escapeHTML(department.name)}
            </option>
          `).join("")}
        </select>

        <span class="wf-help">Stage ${index + 1}</span>

        <button type="button" class="wf-icon-button"
          data-wf-action="remove-builder-stage"
          aria-label="Remove stage">
          ${icon("trash-2")}
        </button>
      </div>
    `).join("");
  }

  function readBuilderFields() {
    const rows = Array.from(
      document.querySelectorAll("#wf-builder-fields [data-field-row]")
    );

    return rows.map((row, index) => {
      const type = row.querySelector("[data-field-type]")?.value || "text";
      const options = row.querySelector("[data-field-options]")?.value || "";

      return {
        id: uid("FLD"),
        label: row.querySelector("[data-field-label]")?.value.trim() || "",
        type: type,
        required: Boolean(row.querySelector("[data-field-required]")?.checked),
        options: type === "select"
          ? options.split(",").map(item => item.trim()).filter(Boolean)
          : [],
        order: index
      };
    });
  }

  function readBuilderStages() {
    return Array.from(
      document.querySelectorAll("#wf-builder-stages [data-stage-row]")
    ).map((row, index) => ({
      id: uid("STG"),
      name: row.querySelector("[data-stage-name]")?.value.trim() || "Review stage",
      departmentId: row.querySelector("[data-stage-department]")?.value || "",
      approverId: "",
      order: index + 1,
      decision: null
    }));
  }

  function addBuilderField() {
    const container = document.getElementById("wf-builder-fields");
    if (!container) return;

    container.querySelector("#wf-no-fields")?.remove();

    const current = readBuilderFields();
    current.push({
      label: "",
      type: "text",
      required: false,
      options: []
    });

    container.innerHTML = renderBuilderFields(current);
    container.querySelector("[data-field-row]:last-child [data-field-label]")?.focus();
  }

  function addBuilderStage() {
    const container = document.getElementById("wf-builder-stages");
    if (!container) return;

    container.querySelector("#wf-no-stages")?.remove();

    const current = readBuilderStages();
    current.push({
      name: "Review stage",
      departmentId: "",
      approverId: ""
    });

    container.innerHTML = renderBuilderStages(current);
    container.querySelector("[data-stage-row]:last-child [data-stage-name]")?.focus();
  }

  function saveForm() {
    const formElement = document.getElementById("wf-form-builder");
    if (!formElement) return;

    const data = new FormData(formElement);
    const name = String(data.get("name") || "").trim();

    if (!name) {
      notify("Enter a form name.");
      document.getElementById("wf-form-name")?.focus();
      return;
    }

    let fields = readBuilderFields();

    if (fields.some(field => !field.label)) {
      notify("Every form field needs a label.");
      return;
    }

    fields = normalizeFields(fields);

    for (const field of fields) {
      if (field.type === "select" && !field.options.length) {
        notify('Add options to the "' + field.label + '" field.');
        return;
      }
    }

    const stages = readBuilderStages();

    if (stages.some(stage => !stage.name)) {
      notify("Every approval stage needs a name.");
      return;
    }

    const formId = String(data.get("formId") || "");
    const existing = formId ? getForm(formId) : null;

    const form = {
      id: existing?.id || uid("FRM"),
      name: name,
      category: String(data.get("category") || "General").trim() || "General",
      description: String(data.get("description") || "").trim(),
      status: existing?.status || FORM_STATUS.DRAFT,
      fields: fields,
      workflow: stages,
      version: existing ? Number(existing.version || 1) + 1 : 1,
      createdAt: existing?.createdAt || now(),
      updatedAt: now(),
      createdBy: existing?.createdBy || getActorName()
    };

    if (existing) {
      const index = state.forms.findIndex(item => item.id === formId);
      state.forms[index] = form;
    } else {
      state.forms.unshift(form);
    }

    if (!persist()) return;

    emitActivity(
      existing ? "Form updated" : "Form created",
      form.name,
      { id: form.id, type: "form", name: form.name }
    );

    closeModal();
    render();
    notify(existing ? "Form updated." : "Form created.");
  }

  function toggleForm(formId) {
    const form = getForm(formId);
    if (!form) return;

    if (form.status === FORM_STATUS.PUBLISHED) {
      form.status = FORM_STATUS.ARCHIVED;
    } else {
      if (!form.fields.length) {
        notify("Add at least one field before publishing this form.");
        return;
      }

      form.status = FORM_STATUS.PUBLISHED;
    }

    form.updatedAt = now();

    if (!persist()) return;

    emitActivity(
      form.status === FORM_STATUS.PUBLISHED ? "Form published" : "Form archived",
      form.name,
      { id: form.id, type: "form", name: form.name }
    );

    render();
    notify(form.status === FORM_STATUS.PUBLISHED
      ? "Form published."
      : "Form archived.");
  }

  function applyTemplate(index) {
    const template = DEFAULT_TEMPLATES[Number(index)];
    if (!template) return;

    const name = document.getElementById("wf-form-name");
    const category = document.getElementById("wf-form-category");
    const description = document.querySelector(
      '#wf-form-builder [name="description"]'
    );
    const fields = document.getElementById("wf-builder-fields");

    if (name) name.value = template.name;
    if (category) category.value = template.category;
    if (description) description.value = template.description;

    if (fields) {
      fields.innerHTML = renderBuilderFields(normalizeFields(template.fields));
    }
  }

  /* ---------------------------------------------------------
     SUBMISSION CREATION
  --------------------------------------------------------- */

  function openNewSubmission(formId) {
    const availableForms = state.forms.filter(
      form => form.status === FORM_STATUS.PUBLISHED
    );

    const selectedForm = getForm(formId) ||
      availableForms[0] ||
      null;

    if (!selectedForm) {
      closeModal();
      notify("Publish a form before creating a submission.");
      activeTab = "forms";
      render();
      return;
    }

    const departments = getDepartmentOptions();

    openModal(
      "New submission",
      "Complete the form and submit it into the review process.",
      `
        <form id="wf-submission-form">
          <input type="hidden" name="formId" value="${escapeHTML(selectedForm.id)}">

          <div class="wf-form-grid">
            <div class="wf-field full">
              <label for="wf-submission-form-select">Form</label>
              <select id="wf-submission-form-select" name="selectedForm">
                ${availableForms.map(form => `
                  <option value="${escapeHTML(form.id)}"
                    ${form.id === selectedForm.id ? "selected" : ""}>
                    ${escapeHTML(form.name)}
                  </option>
                `).join("")}
              </select>
            </div>

            <div class="wf-field">
              <label for="wf-submitter">Submitted by</label>
              <input id="wf-submitter" name="submitter"
                value="${escapeHTML(getActorName())}"
                maxlength="120">
            </div>

            <div class="wf-field">
              <label for="wf-department">Department</label>
              <select id="wf-department" name="department">
                <option value="">Not assigned</option>
                ${departments.map(department => `
                  <option value="${escapeHTML(department.id)}">
                    ${escapeHTML(department.name)}
                  </option>
                `).join("")}
              </select>
            </div>

            <div class="wf-field full">
              <label for="wf-submission-title">Submission title</label>
              <input id="wf-submission-title" name="title"
                maxlength="150"
                placeholder="Optional title for this request">
            </div>
          </div>

          <div id="wf-dynamic-fields">
            ${renderSubmissionFields(selectedForm)}
          </div>

          <div class="wf-notice">
            Submitting this form records the request and starts its configured
            approval pathway. You can also save it as a draft.
          </div>
        </form>
      `,
      `
        <button class="wf-button secondary" data-wf-action="close-modal">Cancel</button>
        <button class="wf-button secondary" data-wf-action="save-submission-draft">
          Save draft
        </button>
        <button class="wf-button" data-wf-action="create-submission">
          Submit request
        </button>
      `,
      true
    );
  }

  function renderSubmissionFields(form) {
    return `
      <div class="wf-field-builder">
        <div class="wf-section-heading">
          <div>
            <h2>${escapeHTML(form.name)}</h2>
            <p>${escapeHTML(form.description || "Complete the required information.")}</p>
          </div>
        </div>

        <div class="wf-form-grid">
          ${form.fields.map(field => {
            const id = "wf-input-" + escapeHTML(field.id);
            const required = field.required ? "required" : "";

            if (field.type === "textarea") {
              return `
                <div class="wf-field full">
                  <label for="${id}">${escapeHTML(field.label)}${field.required ? " *" : ""}</label>
                  <textarea id="${id}" data-submission-field="${escapeHTML(field.id)}"
                    ${required}></textarea>
                </div>
              `;
            }

            if (field.type === "select") {
              return `
                <div class="wf-field">
                  <label for="${id}">${escapeHTML(field.label)}${field.required ? " *" : ""}</label>
                  <select id="${id}" data-submission-field="${escapeHTML(field.id)}" ${required}>
                    <option value="">Select an option</option>
                    ${(field.options || []).map(option => `
                      <option value="${escapeHTML(option)}">${escapeHTML(option)}</option>
                    `).join("")}
                  </select>
                </div>
              `;
            }

            if (field.type === "checkbox") {
              return `
                <div class="wf-field">
                  <label style="display:flex;align-items:center;gap:8px">
                    <input type="checkbox"
                      data-submission-field="${escapeHTML(field.id)}"
                      ${required}>
                    ${escapeHTML(field.label)}${field.required ? " *" : ""}
                  </label>
                </div>
              `;
            }

            return `
              <div class="wf-field">
                <label for="${id}">${escapeHTML(field.label)}${field.required ? " *" : ""}</label>
                <input id="${id}" type="${escapeHTML(field.type)}"
                  data-submission-field="${escapeHTML(field.id)}"
                  ${required}>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function collectSubmissionValues(form) {
    const values = {};

    for (const field of form.fields) {
      const element = document.querySelector(
        '[data-submission-field="' + CSS.escape(field.id) + '"]'
      );

      if (!element) continue;

      let value;

      if (field.type === "checkbox") {
        value = element.checked;
      } else {
        value = element.value.trim();
      }

      if (field.required && (value === "" || value === false)) {
        notify('Complete the required field: "' + field.label + '".');
        element.focus();
        return null;
      }

      values[field.id] = value;
    }

    return values;
  }

  function createSubmission(asDraft) {
    const formElement = document.getElementById("wf-submission-form");
    if (!formElement) return;

    const data = new FormData(formElement);
    const formId = String(data.get("selectedForm") || data.get("formId") || "");
    const form = getForm(formId);

    if (!form || form.status !== FORM_STATUS.PUBLISHED) {
      notify("The selected form is no longer available.");
      return;
    }

    const values = collectSubmissionValues(form);
    if (!values) return;

    const departmentId = String(data.get("department") || "");
    const department = getDepartmentOptions().find(
      item => item.id === departmentId
    );

    const submitter = String(data.get("submitter") || "").trim() ||
      getActorName();

    const title = String(data.get("title") || "").trim() || form.name;

    const submission = {
      id: uid("SUB"),
      reference: "NEMS-WF-" + Date.now().toString().slice(-8),
      formId: form.id,
      formVersion: form.version,
      title: title,
      values: values,
      submitterName: submitter,
      submitterId: getActorId(),
      departmentId: departmentId || null,
      departmentName: department?.name || "",
      status: asDraft ? STATUS.DRAFT : STATUS.SUBMITTED,
      workflow: (form.workflow || []).map((stage, index) => ({
        id: uid("STG"),
        name: stage.name,
        departmentId: stage.departmentId || "",
        approverId: stage.approverId || "",
        order: index + 1,
        decision: null,
        decidedAt: null,
        decidedBy: null,
        comment: ""
      })),
      history: [],
      createdAt: now(),
      updatedAt: now()
    };

    submission.history.push(createHistoryEntry(
      asDraft ? "Draft created" : "Submission created",
      asDraft
        ? "The submission was saved as a draft."
        : "The request was submitted for review."
    ));

    if (!asDraft && submission.workflow.length) {
      submission.status = STATUS.SUBMITTED;
    }

    state.submissions.unshift(submission);

    if (!persist()) {
      state.submissions.shift();
      return;
    }

    emitActivity(
      asDraft ? "Submission draft created" : "Submission submitted",
      submission.title + " · " + submission.reference,
      {
        id: submission.id,
        type: "submission",
        name: submission.title
      }
    );

    closeModal();
    activeTab = "submissions";
    searchQuery = "";
    statusFilter = "All";
    render();

    notify(asDraft ? "Draft saved." : "Submission created.");
  }

  function submitDraft(submissionId) {
    const submission = getSubmission(submissionId);
    if (!submission || submission.status !== STATUS.DRAFT) return;

    submission.status = STATUS.SUBMITTED;
    submission.updatedAt = now();

    submission.history.push(createHistoryEntry(
      "Submission submitted",
      "The saved draft was submitted for review."
    ));

    if (!persist()) return;

    emitActivity(
      "Submission submitted",
      submission.title + " · " + submission.reference,
      { id: submission.id, type: "submission", name: submission.title }
    );

    render();
    notify("Submission sent for review.");
  }

  /* ---------------------------------------------------------
     SUBMISSION DETAIL AND DECISIONS
  --------------------------------------------------------- */

  function openSubmission(submissionId) {
    const submission = getSubmission(submissionId);
    if (!submission) return;

    const form = getForm(submission.formId);
    const fields = form?.fields || [];

    const valuesHTML = fields.map(field => {
      const value = submission.values?.[field.id];

      return `
        <div class="wf-field">
          <label>${escapeHTML(field.label)}</label>
          <div class="wf-notice">${escapeHTML(
            value === true ? "Yes" :
            value === false ? "No" :
            value == null || value === "" ? "Not provided" :
            String(value)
          )}</div>
        </div>
      `;
    }).join("");

    const canReview = [
      STATUS.SUBMITTED,
      STATUS.REVIEW,
      STATUS.CHANGES
    ].includes(submission.status);

    const history = (submission.history || [])
      .slice()
      .reverse();

    openModal(
      submission.title,
      submission.reference + " · " + (form?.name || "Form submission"),
      `
        <div class="wf-row" style="margin-bottom:14px">
          <div>
            <div class="wf-help">CURRENT STATUS</div>
            ${statusBadge(submission.status)}
          </div>
          <div style="text-align:right">
            <div class="wf-help">CURRENT STAGE</div>
            <strong style="font-size:12px">${escapeHTML(currentStageName(submission))}</strong>
          </div>
        </div>

        <div class="wf-form-grid">
          <div class="wf-field">
            <label>Submitted by</label>
            <div class="wf-notice">${escapeHTML(submission.submitterName)}</div>
          </div>
          <div class="wf-field">
            <label>Department</label>
            <div class="wf-notice">${escapeHTML(submission.departmentName || "Not assigned")}</div>
          </div>
          <div class="wf-field">
            <label>Created</label>
            <div class="wf-notice">${formatDateTime(submission.createdAt)}</div>
          </div>
          <div class="wf-field">
            <label>Last updated</label>
            <div class="wf-notice">${formatDateTime(submission.updatedAt)}</div>
          </div>
        </div>

        <div class="wf-field-builder">
          <div class="wf-section-heading">
            <div>
              <h2>Submitted information</h2>
              <p>Values captured from the original form version.</p>
            </div>
          </div>
          <div class="wf-form-grid">
            ${valuesHTML || '<div class="wf-help">No form fields available.</div>'}
          </div>
        </div>

        <div class="wf-field-builder">
          <div class="wf-section-heading">
            <div>
              <h2>Approval pathway</h2>
              <p>Review stages and their recorded decisions.</p>
            </div>
          </div>

          ${(submission.workflow || []).length ? `
            <div class="wf-record-list">
              ${submission.workflow.map((stage, index) => `
                <div class="wf-quick-item">
                  <span class="wf-symbol">${icon(stage.decision ? "check" : "clock")}</span>
                  <div>
                    <strong>${index + 1}. ${escapeHTML(stage.name)}</strong>
                    <small>
                      ${escapeHTML(getDepartmentName(stage.departmentId) || "No department assigned")}
                      ${stage.decidedBy ? " · " + escapeHTML(stage.decidedBy) : ""}
                    </small>
                    ${stage.comment ? `<small>${escapeHTML(stage.comment)}</small>` : ""}
                  </div>
                  <span class="wf-status ${stage.decision ? statusClass(stage.decision) : "pending"}">
                    ${escapeHTML(stage.decision || "Pending")}
                  </span>
                </div>
              `).join("")}
            </div>
          ` : '<div class="wf-notice">No approval stages were configured for this form. Review decisions can still be recorded manually.</div>'}
        </div>

        <div class="wf-field-builder">
          <div class="wf-section-heading">
            <div>
              <h2>Decision history</h2>
              <p>Previous decisions are retained and are not overwritten.</p>
            </div>
          </div>

          ${history.length ? `
            <div class="wf-history">
              ${history.map(entry => `
                <div class="wf-history-item">
                  <strong>${escapeHTML(entry.action)}</strong>
                  <p>${escapeHTML(entry.detail || "")}</p>
                  <time>${formatDateTime(entry.createdAt)} · ${escapeHTML(entry.actor || "System")}</time>
                </div>
              `).join("")}
            </div>
          ` : '<div class="wf-help">No history recorded.</div>'}
        </div>

        ${canReview ? `
          <div class="wf-field-builder">
            <div class="wf-section-heading">
              <div>
                <h2>Record a decision</h2>
                <p>Record a decision for the current review stage.</p>
              </div>
            </div>

            <div class="wf-field">
              <label for="wf-decision-comment">Decision comment</label>
              <textarea id="wf-decision-comment"
                placeholder="Add review notes, reasons or instructions..."></textarea>
            </div>
          </div>
        ` : ""}
      `,
      `
        ${canReview ? `
          <button class="wf-button danger"
            data-wf-action="decision-reject"
            data-id="${escapeHTML(submission.id)}">
            Reject
          </button>
          <button class="wf-button secondary"
            data-wf-action="decision-changes"
            data-id="${escapeHTML(submission.id)}">
            Request changes
          </button>
          <button class="wf-button"
            data-wf-action="decision-approve"
            data-id="${escapeHTML(submission.id)}">
            Approve stage
          </button>
        ` : ""}
        <button class="wf-button secondary" data-wf-action="close-modal">Close</button>
      `,
      true
    );
  }

  function getDepartmentName(departmentId) {
    if (!departmentId) return "";

    const department = getDepartmentOptions().find(
      item => item.id === departmentId
    );

    return department?.name || departmentId;
  }

  function recordDecision(submissionId, decision) {
    const submission = getSubmission(submissionId);
    if (!submission) return;

    if (![STATUS.SUBMITTED, STATUS.REVIEW, STATUS.CHANGES].includes(submission.status)) {
      notify("This submission is not awaiting a decision.");
      return;
    }

    const comment = document.getElementById("wf-decision-comment")
      ?.value.trim() || "";

    if (decision === "Rejected" && !comment) {
      notify("Add a reason before rejecting this submission.");
      document.getElementById("wf-decision-comment")?.focus();
      return;
    }

    if (decision === "Changes requested" && !comment) {
      notify("Explain what changes are required.");
      document.getElementById("wf-decision-comment")?.focus();
      return;
    }

    const stage = getNextStage(submission);

    if (decision === "Changes requested") {
      submission.status = STATUS.CHANGES;

      submission.history.push(createHistoryEntry(
        "Changes requested",
        comment || "Changes were requested before the next review."
      ));
    } else if (decision === "Rejected") {
      if (stage) {
        stage.decision = STATUS.REJECTED;
        stage.decidedAt = now();
        stage.decidedBy = getActorName();
        stage.comment = comment;
      }

      submission.status = STATUS.REJECTED;

      submission.history.push(createHistoryEntry(
        "Submission rejected",
        comment
      ));
    } else if (decision === "Approved") {
      if (stage) {
        stage.decision = STATUS.APPROVED;
        stage.decidedAt = now();
        stage.decidedBy = getActorName();
        stage.comment = comment;
      }

      const nextStage = getNextStage(submission);

      if (nextStage) {
        submission.status = STATUS.REVIEW;

        submission.history.push(createHistoryEntry(
          "Review stage approved",
          (stage?.name || "Review stage") +
          " approved. The submission has moved to " +
          nextStage.name + ". " + comment
        ));
      } else {
        submission.status = STATUS.APPROVED;

        submission.history.push(createHistoryEntry(
          "Submission approved",
          comment || "All configured approval stages have been approved."
        ));
      }
    }

    submission.updatedAt = now();

    if (!persist()) return;

    emitActivity(
      decision === "Approved" ? "Submission approved" :
      decision === "Rejected" ? "Submission rejected" :
      "Changes requested",
      submission.title + " · " + submission.reference,
      { id: submission.id, type: "submission", name: submission.title }
    );

    closeModal();
    render();

    notify(
      decision === "Approved" ? "Approval decision recorded." :
      decision === "Rejected" ? "Submission rejected." :
      "Changes requested."
    );
  }

  /* ---------------------------------------------------------
     EVENT HANDLING
  --------------------------------------------------------- */

  document.addEventListener("click", function (event) {
    const target = event.target instanceof Element
      ? event.target
      : event.target?.parentElement;

    if (!target) return;

    const tab = target.closest("[data-wf-tab]");

    if (tab) {
      activeTab = tab.dataset.wfTab;
      searchQuery = "";
      statusFilter = "All";

      document.querySelectorAll(".wf-tab").forEach(button => {
        const active = button.dataset.wfTab === activeTab;
        button.classList.toggle("active", active);
        button.setAttribute("aria-selected", String(active));
      });

      renderTabContent();
      return;
    }

    const actionButton = target.closest("[data-wf-action]");
    if (!actionButton) return;

    const action = actionButton.dataset.wfAction;
    const id = actionButton.dataset.id;

    switch (action) {
      case "close-modal":
        closeModal();
        break;

      case "new-form":
        openNewForm();
        break;

      case "edit-form":
        openNewForm(getForm(id));
        break;

      case "save-form":
        saveForm();
        break;

      case "add-builder-field":
        addBuilderField();
        break;

      case "remove-builder-field": {
        const row = actionButton.closest("[data-field-row]");
        row?.remove();

        if (!document.querySelector("#wf-builder-fields [data-field-row]")) {
          document.getElementById("wf-builder-fields").innerHTML =
            '<div class="wf-help" id="wf-no-fields">No fields added yet.</div>';
        }
        break;
      }

      case "add-builder-stage":
        addBuilderStage();
        break;

      case "remove-builder-stage": {
        const row = actionButton.closest("[data-stage-row]");
        row?.remove();

        if (!document.querySelector("#wf-builder-stages [data-stage-row]")) {
          document.getElementById("wf-builder-stages").innerHTML =
            '<div class="wf-help" id="wf-no-stages">No approval stages configured.</div>';
        }
        break;
      }

      case "toggle-form":
        toggleForm(id);
        break;

      case "use-form":
        openNewSubmission(id);
        break;

      case "new-submission":
        openNewSubmission();
        break;

      case "create-submission":
        createSubmission(false);
        break;

      case "save-submission-draft":
        createSubmission(true);
        break;

      case "view-submission":
        openSubmission(id);
        break;

      case "submit-draft":
        submitDraft(id);
        break;

      case "decision-approve":
        recordDecision(id, "Approved");
        break;

      case "decision-reject":
        recordDecision(id, "Rejected");
        break;

      case "decision-changes":
        recordDecision(id, "Changes requested");
        break;

      default:
        break;
    }
  });

  document.addEventListener("change", function (event) {
    const target = event.target;

    if (target.id === "wf-template") {
      applyTemplate(target.value);
    }

    if (target.id === "wf-submission-form-select") {
      const form = getForm(target.value);
      const container = document.getElementById("wf-dynamic-fields");

      if (form && container) {
        container.innerHTML = renderSubmissionFields(form);
        const hidden = document.querySelector(
          '#wf-submission-form input[name="formId"]'
        );
        if (hidden) hidden.value = form.id;
      }
    }

    if (target.id === "wf-status-filter") {
      statusFilter = target.value;
      renderTabContent();
    }
  });

  document.addEventListener("input", function (event) {
    if (event.target.id === "wf-search") {
      searchQuery = event.target.value;
      renderTabContent();

      const input = document.getElementById("wf-search");
      if (input) {
        input.focus();
        input.setSelectionRange(searchQuery.length, searchQuery.length);
      }
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && modal) {
      closeModal();
    }
  });

  /* ---------------------------------------------------------
     CROSS-TAB STORAGE SYNC
  --------------------------------------------------------- */

  window.addEventListener("storage", function (event) {
    if (event.key !== STORAGE_KEY || !event.newValue) return;

    try {
      const incoming = JSON.parse(event.newValue);

      state = {
        version: VERSION,
        forms: Array.isArray(incoming.forms) ? incoming.forms : [],
        submissions: Array.isArray(incoming.submissions)
          ? incoming.submissions
          : []
      };

      if (document.querySelector(".wf-page")) render();
    } catch (error) {
      console.warn("NEMS Workflows: cross-tab update could not be applied.", error);
    }
  });

  /* ---------------------------------------------------------
     PUBLIC API
  --------------------------------------------------------- */

  window.NEMSWorkflows = {
    version: VERSION,

    render: render,

    refresh: function () {
      state = loadState();
      render();
    },

    getForms: function () {
      return state.forms.map(form => ({ ...form }));
    },

    getForm: function (id) {
      const form = getForm(id);
      return form ? { ...form } : null;
    },

    getSubmissions: function () {
      return state.submissions.map(item => ({ ...item }));
    },

    getSubmission: function (id) {
      const item = getSubmission(id);
      return item ? { ...item } : null;
    },

    getPendingCount: function () {
      return state.submissions.filter(item =>
        [STATUS.SUBMITTED, STATUS.REVIEW].includes(item.status)
      ).length;
    },

    getStatuses: function () {
      return { ...STATUS };
    },

    createForm: function (data) {
      if (!data || !String(data.name || "").trim()) {
        throw new Error("A form name is required.");
      }

      const form = {
        id: uid("FRM"),
        name: String(data.name).trim(),
        category: String(data.category || "General"),
        description: String(data.description || ""),
        status: FORM_STATUS.DRAFT,
        fields: normalizeFields(data.fields || []),
        workflow: Array.isArray(data.workflow) ? data.workflow : [],
        version: 1,
        createdAt: now(),
        updatedAt: now(),
        createdBy: getActorName()
      };

      state.forms.unshift(form);
      persist();
      render();

      return { ...form };
    },

    open: function () {
      showModule();
    }
  };

  /* ---------------------------------------------------------
     INITIALIZATION
  --------------------------------------------------------- */

  loadStylesheet();
  installNavigationAdapter();

  console.info("NEMS Forms & Workflows v" + VERSION + " initialized.");
})();
