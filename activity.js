
/* NEMS Activity & Notifications v1.0.0
   Central activity feed for all NEMS modules.

   Integrates with:
   - NEMSCore.emit(module, action, detail, meta)
   - NEMSPeople.people
   - NEMSPeople.personProfileImage(person)
   - NEMSPeople.getPersonPhoto(person)

   Storage:
   - nems-activity-demo-v1
   - nems-activity-read-v1
   - nems-activity-actor-v1

   Important:
   actorId = person who performed the action.
   targetId = person affected by the action.
*/
(function () {
  "use strict";

  const STORAGE_KEY = "nems-activity-demo-v1";
  const READ_KEY = "nems-activity-read-v1";
  const ACTOR_KEY = "nems-activity-actor-v1";
  const MAX_RECORDS = 100;

  let records = loadRecords();
  let readIds = loadReadIds();
  let currentActorId = loadCurrentActor();
  let panelOpen = false;
  let showAll = false;
  let activeFilter = "All";

  const icon = (name) =>
    `https://api.iconify.design/lucide/${name}.svg?color=%238b929e`;

  function safeRead(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.warn("[NEMS Activity] Could not read storage:", error);
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("[NEMS Activity] Could not save data:", error);
      return false;
    }
  }

  function loadRecords() {
    const value = safeRead(STORAGE_KEY, []);
    return Array.isArray(value) ? value : [];
  }

  function loadReadIds() {
    const value = safeRead(READ_KEY, []);
    return Array.isArray(value) ? value : [];
  }

  function loadCurrentActor() {
    const value = safeRead(ACTOR_KEY, "");
    return typeof value === "string" ? value : "";
  }

  function persist() {
    safeWrite(STORAGE_KEY, records.slice(0, MAX_RECORDS));
    safeWrite(READ_KEY, readIds);
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function getPeople() {
    const api = window.NEMSPeople;
    if (!api) return [];

    try {
      const people = api.people;
      if (Array.isArray(people)) return people;
      if (typeof people === "function") {
        const result = people();
        return Array.isArray(result) ? result : [];
      }
    } catch (error) {
      console.warn("[NEMS Activity] Could not resolve People & HR records.", error);
    }

    return [];
  }

  function personName(person) {
    if (!person) return "";

    const fullName = [
      person.firstName,
      person.middleName,
      person.lastName
    ].filter(Boolean).join(" ").trim();

    return (
      person.fullName ||
      person.name ||
      person.displayName ||
      fullName ||
      person.employeeName ||
      ""
    );
  }

  function findPerson(personId) {
    if (!personId) return null;

    return getPeople().find(
      person => String(person.id) === String(personId)
    ) || null;
  }

  function findPersonByName(name) {
    if (!name) return null;

    const normalized = String(name).trim().toLowerCase();

    return getPeople().find(person =>
      personName(person).trim().toLowerCase() === normalized
    ) || null;
  }

  function personPhoto(person) {
    if (!person) return "";

    const api = window.NEMSPeople;

    try {
      if (typeof api?.personProfileImage === "function") {
        const result = api.personProfileImage(person);
        if (typeof result === "string" && result.trim()) return result;
      }

      if (typeof api?.getPersonPhoto === "function") {
        const result = api.getPersonPhoto(person);
        if (typeof result === "string" && result.trim()) return result;
      }
    } catch (error) {
      console.warn("[NEMS Activity] Profile image lookup failed.", error);
    }

    return (
      person.profileImage ||
      person.profilePhoto ||
      person.photo ||
      person.avatar ||
      person.image ||
      ""
    );
  }

  function resolveIdentity(record) {
    let actor = record.actorId
      ? findPerson(record.actorId)
      : null;

    if (!actor && record.actor) {
      actor = findPersonByName(record.actor);
    }

    let target = record.targetId
      ? findPerson(record.targetId)
      : null;

    return {
      actor,
      target,
      actorId: actor?.id || record.actorId || "",
      actorName: personName(actor) || record.actor || "NEMS Operator",
      actorPhoto: personPhoto(actor),
      actorPersonnelId: actor?.id || record.actorId || "",
      targetName: personName(target),
      targetPhoto: personPhoto(target),
      targetPersonnelId: target?.id || record.targetId || ""
    };
  }

  function initials(name) {
    const parts = String(name || "NEMS")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    return parts.slice(0, 2).map(part => part[0]).join("").toUpperCase();
  }

  function avatarMarkup(name, photo, className) {
    const safeName = escapeHTML(name || "NEMS Operator");
    const safePhoto = escapeHTML(photo || "");

    if (safePhoto) {
      return `
        <span class="${className} has-photo">
          <img
            src="${safePhoto}"
            alt="${safeName}"
            loading="lazy"
            onerror="this.parentElement.classList.remove('has-photo');this.remove();"
          >
          <span class="nems-avatar-fallback">${escapeHTML(initials(name))}</span>
        </span>
      `;
    }

    return `
      <span class="${className}">
        <span class="nems-avatar-fallback">${escapeHTML(initials(name))}</span>
      </span>
    `;
  }

  function formatTime(value) {
    if (!value) return "Time unavailable";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Time unavailable";

    return new Intl.DateTimeFormat("en-KE", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    }).format(date);
  }

  function relativeTime(value) {
    if (!value) return "";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));

    if (seconds < 60) return "Just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;

    return formatTime(value);
  }

  function normalizeRecord(source, meta = {}) {
    const actorId =
      meta.actorId ||
      source.actorId ||
      currentActorId ||
      "";

    const actorPerson = actorId ? findPerson(actorId) : null;
    const actorByName = !actorPerson && (meta.actor || source.actor)
      ? findPersonByName(meta.actor || source.actor)
      : null;

    const resolvedActor = actorPerson || actorByName;

    const moduleName = source.module || "System";
    const action = source.action || "Workspace updated";
    const entityId = meta.entityId || source.entityId || "";

    let targetId =
      meta.targetId ||
      meta.subjectId ||
      source.targetId ||
      source.subjectId ||
      "";

    // Existing People & HR profile events use entityId for the affected
    // employee. Do not treat every entityId as a person automatically.
    if (
      !targetId &&
      moduleName === "People & HR" &&
      /employee|profile|personnel/i.test(action)
    ) {
      targetId = entityId;
    }

    const actorName =
      personName(resolvedActor) ||
      meta.actor ||
      source.actor ||
      "NEMS Operator";

    return {
      id: source.id || `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      module: moduleName,
      action,
      detail: source.detail || source.description || "",
      at: source.at || source.timestamp || new Date().toISOString(),
      actor: actorName,
      actorId: resolvedActor?.id || actorId || "",
      targetId,
      entityId,
      department: meta.department || source.department || "",
      entityType: meta.entityType || source.entityType || "",
      severity: meta.severity || source.severity || "normal",
      link: meta.link || source.link || ""
    };
  }

  function add(source, meta = {}) {
    if (!source || typeof source !== "object") return null;

    const record = normalizeRecord(source, meta);

    // Prevent duplicate insertion if a module emits the same event twice.
    if (records.some(item => item.id === record.id)) {
      return records.find(item => item.id === record.id);
    }

    records.unshift(record);
    records = records.slice(0, MAX_RECORDS);
    persist();

    renderAll();

    window.dispatchEvent(new CustomEvent("nems:activity-updated", {
      detail: record
    }));

    return record;
  }

  function setCurrentActor(personId) {
    currentActorId = personId ? String(personId) : "";
    safeWrite(ACTOR_KEY, currentActorId);
    return currentActorId;
  }

  function clearCurrentActor() {
    currentActorId = "";
    safeWrite(ACTOR_KEY, "");
  }

  function unreadCount() {
    return records.filter(record => !readIds.includes(record.id)).length;
  }

  function markRead(id) {
    if (!id || readIds.includes(id)) return;

    readIds.push(id);
    persist();
    renderAll();
  }

  function markAllRead() {
    readIds = records.map(record => record.id);
    persist();
    renderAll();
  }

  function removeRecord(id) {
    records = records.filter(record => record.id !== id);
    readIds = readIds.filter(item => item !== id);
    persist();
    renderAll();
  }

  function getModules() {
    return ["All", ...new Set(records.map(record => record.module).filter(Boolean))];
  }

  function filteredRecords() {
    if (activeFilter === "All") return records;

    return records.filter(record => record.module === activeFilter);
  }

  function activityItemMarkup(record, compact = false) {
    const identity = resolveIdentity(record);
    const unread = !readIds.includes(record.id);
    const targetText = identity.targetName
      ? ` · For ${escapeHTML(identity.targetName)}`
      : "";

    const detail = record.detail
      ? `<div class="nems-activity-detail">${escapeHTML(record.detail)}${targetText}</div>`
      : targetText
        ? `<div class="nems-activity-detail">${targetText.slice(3)}</div>`
        : "";

    const targetAvatar = identity.targetName
      ? avatarMarkup(
          identity.targetName,
          identity.targetPhoto,
          "nems-activity-target-avatar"
        )
      : "";

    return `
      <article
        class="nems-activity-item ${unread ? "is-unread" : ""} ${compact ? "is-compact" : ""}"
        data-activity-id="${escapeHTML(record.id)}"
      >
        ${avatarMarkup(
          identity.actorName,
          identity.actorPhoto,
          "nems-activity-avatar"
        )}

        <div class="nems-activity-content">
          <div class="nems-activity-title-row">
            <strong>${escapeHTML(record.action)}</strong>
            ${unread ? '<span class="nems-activity-unread-dot"></span>' : ""}
          </div>

          <div class="nems-activity-meta">
            <span>${escapeHTML(record.module)}</span>
            <span>·</span>
            <span>${escapeHTML(identity.actorName)}</span>
            ${identity.actorPersonnelId
              ? `<span>· ${escapeHTML(identity.actorPersonnelId)}</span>`
              : ""}
          </div>

          ${detail}

          <div class="nems-activity-time">${escapeHTML(relativeTime(record.at))}</div>
        </div>

        ${targetAvatar}
      </article>
    `;
  }

  /* ---------------------------------------------------------
     NOTIFICATION BELL
     --------------------------------------------------------- */

  function ensureNotificationPanel() {
    let panel = document.getElementById("nems-notification-panel");
    if (panel) return panel;

    panel = document.createElement("section");
    panel.id = "nems-notification-panel";
    panel.className = "nems-notification-panel";
    panel.setAttribute("aria-label", "Notifications");
    panel.hidden = true;

    document.body.appendChild(panel);
    return panel;
  }

  function positionPanel() {
    const button = document.getElementById("notifications");
    const panel = document.getElementById("nems-notification-panel");

    if (!button || !panel) return;

    const rect = button.getBoundingClientRect();
    const panelWidth = Math.min(390, window.innerWidth - 24);

    let left = rect.right - panelWidth;
    left = Math.max(12, Math.min(left, window.innerWidth - panelWidth - 12));

    panel.style.top = `${Math.max(12, rect.bottom + 10)}px`;
    panel.style.left = `${left}px`;
    panel.style.width = `${panelWidth}px`;
  }

  function renderNotificationPanel() {
    const panel = ensureNotificationPanel();
    const list = filteredRecords();
    const visible = showAll ? list : list.slice(0, 8);
    const modules = getModules();

    panel.innerHTML = `
      <div class="nems-notification-header">
        <div>
          <strong>Notifications</strong>
          <span>${unreadCount()} unread</span>
        </div>

        <div class="nems-notification-header-actions">
          <button type="button" data-activity-action="mark-all">
            Mark all read
          </button>
          <button
            type="button"
            class="nems-notification-close"
            data-activity-action="close"
            aria-label="Close notifications"
          >
            <img src="${icon("x")}" alt="" aria-hidden="true">
          </button>
        </div>
      </div>

      <div class="nems-notification-filters">
        ${modules.map(module => `
          <button
            type="button"
            class="${activeFilter === module ? "active" : ""}"
            data-activity-filter="${escapeHTML(module)}"
          >
            ${escapeHTML(module)}
          </button>
        `).join("")}
      </div>

      <div class="nems-notification-list">
        ${visible.length
          ? visible.map(record => activityItemMarkup(record, true)).join("")
          : `
            <div class="nems-activity-empty">
              <strong>No activity to show</strong>
              <span>Updates from across NEMS will appear here.</span>
            </div>
          `}
      </div>

      ${list.length > 8 ? `
        <button
          type="button"
          class="nems-notification-view-all"
          data-activity-action="toggle-all"
        >
          ${showAll ? "Show recent activity" : "View all activity"}
        </button>
      ` : ""}
    `;

    else if (action === "open") {
  activeFilter = "All";
  showAll = true;
  togglePanel(true);
}

    panel.hidden = !panelOpen;
    if (panelOpen) positionPanel();
  }

  function renderBell() {
    const button = document.getElementById("notifications");
    if (!button) return;

    let badge = button.querySelector(".nems-notification-count");

    if (!badge) {
      badge = document.createElement("span");
      badge.className = "nems-notification-count";
      button.appendChild(badge);
    }

    const count = unreadCount();
    badge.textContent = count > 99 ? "99+" : String(count);
    badge.hidden = count === 0;

    button.setAttribute(
      "aria-label",
      count ? `Notifications, ${count} unread` : "Notifications"
    );

    const indicator = button.querySelector("i");
    if (indicator) indicator.hidden = count === 0;
  }

  function togglePanel(force) {
    panelOpen = typeof force === "boolean" ? force : !panelOpen;

    if (panelOpen) {
      renderNotificationPanel();
      ensureNotificationPanel().hidden = false;
      positionPanel();
    } else {
      const panel = document.getElementById("nems-notification-panel");
      if (panel) panel.hidden = true;
    }
  }

  /* ---------------------------------------------------------
     DASHBOARD OPERATIONAL PULSE
     --------------------------------------------------------- */

  function renderFeed(container, options = {}) {
    if (!container) return;

    const limit = Number(options.limit) || 6;
    const list = records.slice(0, limit);

    container.innerHTML = list.length
      ? list.map(record => activityItemMarkup(record)).join("")
      : `
     <div
  id="company-activity-feed"
  data-nems-activity-feed
  data-activity-limit="6"
></div>
      `;
  }

  function renderDashboardFeed() {
    const containers = document.querySelectorAll(
      "[data-nems-activity-feed], #company-activity-feed"
    );

    containers.forEach(container => {
      renderFeed(container, {
        limit: Number(container.dataset.activityLimit) || 6
      });
    });
  }

  function renderAll() {
    renderBell();
    renderNotificationPanel();
    renderDashboardFeed();
  }

  /* ---------------------------------------------------------
     EVENT INTEGRATION
     --------------------------------------------------------- */

  function connectNEMSCore() {
    const core = window.NEMSCore;
    if (!core || typeof core.emit !== "function") return;

    if (core.emit.__nemsActivityWrapped) return;

    const originalEmit = core.emit.bind(core);

    function wrappedEmit(moduleName, action, detail, meta = {}) {
      const result = originalEmit(moduleName, action, detail, meta);

      const source = result && typeof result === "object"
        ? result
        : {
            module: moduleName,
            action,
            detail,
            at: new Date().toISOString(),
            actor: meta.actor || "NEMS Operator",
            entityId: meta.entityId || ""
          };

      add(source, meta);
      return result;
    }

    wrappedEmit.__nemsActivityWrapped = true;
    wrappedEmit.__nemsOriginal = originalEmit;

    core.emit = wrappedEmit;
  }

  function bindEvents() {
    document.addEventListener("click", event => {
      const bell = event.target.closest("#notifications");

      if (bell) {
        event.preventDefault();
        event.stopPropagation();
        togglePanel();
        return;
      }

      const actionButton = event.target.closest("[data-activity-action]");

      if (actionButton) {
        const action = actionButton.dataset.activityAction;

        if (action === "close") {
          togglePanel(false);
        } else if (action === "mark-all") {
          markAllRead();
        } else if (action === "toggle-all") {
          showAll = !showAll;
          renderNotificationPanel();
        }

        return;
      }

      const filterButton = event.target.closest("[data-activity-filter]");

      if (filterButton) {
        activeFilter = filterButton.dataset.activityFilter;
        showAll = false;
        renderNotificationPanel();
        return;
      }

      const activityItem = event.target.closest("[data-activity-id]");

      if (activityItem) {
        markRead(activityItem.dataset.activityId);
        return;
      }

      if (
        panelOpen &&
        !event.target.closest("#nems-notification-panel")
      ) {
        togglePanel(false);
      }
    });

    window.addEventListener("resize", () => {
      if (panelOpen) positionPanel();
    });

    window.addEventListener("scroll", () => {
      if (panelOpen) positionPanel();
    }, true);

    window.addEventListener("storage", event => {
      if (event.key === STORAGE_KEY) {
        records = loadRecords();
        renderAll();
      }

      if (event.key === READ_KEY) {
        readIds = loadReadIds();
        renderAll();
      }

      if (event.key === ACTOR_KEY) {
        currentActorId = loadCurrentActor();
      }
    });

    window.addEventListener("nems:people-updated", renderAll);
    window.addEventListener("nems:state-change", renderAll);
  }

  /* ---------------------------------------------------------
     PUBLIC API
     --------------------------------------------------------- */

  window.NEMSActivity = {
    version: "1.0.0",

    add,
    render: renderAll,
    renderFeed,
    getRecords: () => records.slice(),
    getUnreadCount: unreadCount,
    markRead,
    markAllRead,
    remove: removeRecord,

    setCurrentActor,
    clearCurrentActor,
    getCurrentActor: () => currentActorId,

    refresh: () => {
      records = loadRecords();
      readIds = loadReadIds();
      currentActorId = loadCurrentActor();
      connectNEMSCore();
      renderAll();
    }
  };

  function init() {
    connectNEMSCore();
    bindEvents();
    renderAll();

    // Connect again after other application modules initialize.
    document.addEventListener("DOMContentLoaded", () => {
      connectNEMSCore();
      renderAll();
    });
  }

  init();
})();

open: () => {
  activeFilter = "All";
  showAll = true;
  togglePanel(true);
},