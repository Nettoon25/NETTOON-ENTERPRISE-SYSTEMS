
/* NEMS Activity & Notifications v1.2.0
   One activity source: NEMSCore.activity().
   Notifications show one All section only.
   Supports timestamp aliases across NEMS modules.
*/
(function () {
  "use strict";

  const PANEL_ID = "nems-notification-panel";
  const READ_KEY = "nems-activity-read-v1";
  const ACTOR_KEY = "nems-activity-actor-v1";
  const MAX_ITEMS = 100;

  let panelOpen = false;
  let readIds = readJSON(READ_KEY, []);
  if (!Array.isArray(readIds)) readIds = [];
  let currentActorId = readJSON(ACTOR_KEY, "");
  let refreshQueued = false;

  const icon = name =>
    `https://api.iconify.design/lucide/${name}.svg?color=%238b929e`;

  function readJSON(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value == null ? fallback : JSON.parse(value);
    } catch (error) {
      console.warn(`[NEMS Activity] Could not read ${key}`, error);
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`[NEMS Activity] Could not write ${key}`, error);
      return false;
    }
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function people() {
    try {
      const value = window.NEMSPeople?.people;
      return Array.isArray(value) ? value : [];
    } catch (_) {
      return [];
    }
  }

  function personById(id) {
    if (!id) return null;
    return people().find(person => String(person.id) === String(id)) || null;
  }

  function personName(person) {
    if (!person) return "";
    return person.fullName ||
      person.name ||
      [person.firstName, person.middleName, person.lastName]
        .filter(Boolean).join(" ").trim();
  }

  function personPhoto(person) {
    if (!person) return "";
    try {
      return window.NEMSPeople?.getPersonPhoto?.(person) ||
        person.profileImage ||
        person.profilePhoto ||
        person.photo ||
        person.avatar ||
        "";
    } catch (_) {
      return "";
    }
  }

  function initials(name) {
    return String(name || "NEMS")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0])
      .join("")
      .toUpperCase();
  }

  function avatar(name, photo, className) {
    const safeName = escapeHTML(name || "NEMS Operator");
    const safePhoto = escapeHTML(photo || "");

    return `<span class="${className}${safePhoto ? " has-photo" : ""}">
      ${safePhoto
        ? `<img src="${safePhoto}" alt="${safeName}" loading="lazy" onerror="this.remove();this.parentElement.classList.remove('has-photo')">`
        : ""}
      <span class="nems-avatar-fallback">${escapeHTML(initials(name))}</span>
    </span>`;
  }

  function records() {
    try {
      const list = window.NEMSCore?.activity?.();

      if (!Array.isArray(list)) return [];

      return list
        .slice()
        .sort((a, b) => {
          const aTime = timestampValue(a);
          const bTime = timestampValue(b);

          return (bTime || 0) - (aTime || 0);
        })
        .slice(0, MAX_ITEMS);
    } catch (error) {
      console.warn(
        "[NEMS Activity] Could not read the NEMS activity stream.",
        error
      );
      return [];
    }
  }

  /*
   * Normalize timestamp formats used by different NEMS modules.
   *
   * Supported:
   * at, createdAt, updatedAt, timestamp, date, time,
   * occurredAt, created_at, eventAt.
   */
  function timestampValue(record) {
    if (!record || typeof record !== "object") return null;

    const candidates = [
      record.at,
      record.createdAt,
      record.updatedAt,
      record.timestamp,
      record.date,
      record.time,
      record.occurredAt,
      record.created_at,
      record.eventAt
    ];

    for (const candidate of candidates) {
      if (candidate === null || candidate === undefined || candidate === "") {
        continue;
      }

      let date;

      if (typeof candidate === "number") {
        // Accept Unix timestamps in seconds or milliseconds.
        date = new Date(
          candidate < 100000000000 ? candidate * 1000 : candidate
        );
      } else if (typeof candidate === "string") {
        const value = candidate.trim();
        if (!value) continue;

        // Numeric timestamp strings.
        if (/^\d{10,13}$/.test(value)) {
          const numeric = Number(value);
          date = new Date(
            numeric < 100000000000 ? numeric * 1000 : numeric
          );
        } else {
          date = new Date(value);
        }
      } else if (candidate instanceof Date) {
        date = candidate;
      }

      if (date && !Number.isNaN(date.getTime())) {
        return date.getTime();
      }
    }

    return null;
  }

  function normalizedTimestamp(record) {
    const value = timestampValue(record);
    return value === null ? "" : new Date(value).toISOString();
  }

  function resolveRecord(record) {
    const actor = personById(record.actorId) ||
      (record.actor
        ? people().find(
            p => personName(p).toLowerCase() ===
              String(record.actor).toLowerCase()
          )
        : null);

    const target = personById(
      record.targetId ||
      record.subjectId ||
      (record.module === "People & HR" ? record.entityId : "")
    );

    const actorName = personName(actor) ||
      record.actor ||
      "NEMS Operator";

    return {
      actor,
      target,
      actorName,
      actorId: actor?.id || record.actorId || "",
      actorPhoto: personPhoto(actor),
      targetName: personName(target),
      targetPhoto: personPhoto(target)
    };
  }

  function relativeTime(value) {
    if (!value) return "Time unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Time unavailable";
    }

    const seconds = Math.max(
      0,
      Math.floor((Date.now() - date.getTime()) / 1000)
    );

    if (seconds < 60) return "Just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;

    return new Intl.DateTimeFormat("en-KE", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(date);
  }

  function isRead(id) {
    return readIds.includes(id);
  }

  function unreadCount(list = records()) {
    return list.filter(item => !isRead(item.id)).length;
  }

  function activityItem(record, compact = false) {
    const identity = resolveRecord(record);
    const timestamp = normalizedTimestamp(record);

    const targetLabel = identity.targetName
      ? `<span class="nems-activity-target">Related to ${escapeHTML(identity.targetName)}</span>`
      : "";

    const personnelId = identity.actorId
      ? `<span class="nems-activity-personnel-id">${escapeHTML(identity.actorId)}</span>`
      : "";

    const detail = record.detail
      ? `<div class="nems-activity-detail">${escapeHTML(record.detail)}</div>`
      : "";

    return `<article class="nems-activity-item${isRead(record.id) ? "" : " is-unread"}${compact ? " is-compact" : ""}"
      data-activity-id="${escapeHTML(record.id || "")}">
      ${avatar(identity.actorName, identity.actorPhoto, "nems-activity-avatar")}
      <div class="nems-activity-content">
        <div class="nems-activity-title-row">
          <strong>${escapeHTML(record.action || "Company activity")}</strong>
          ${isRead(record.id) ? "" : '<span class="nems-activity-unread-dot" aria-label="Unread"></span>'}
        </div>
        <div class="nems-activity-meta">
          <span>${escapeHTML(record.module || "NEMS")}</span>
          <span>·</span>
          <span>${escapeHTML(identity.actorName)}</span>
          ${personnelId ? `<span>·</span>${personnelId}` : ""}
        </div>
        ${detail}
        ${targetLabel}
        <time class="nems-activity-time" datetime="${escapeHTML(timestamp)}">${escapeHTML(relativeTime(timestamp))}</time>
      </div>
    </article>`;
  }

  function ensurePanel() {
    let panel = document.getElementById(PANEL_ID);
    if (panel) return panel;

    panel = document.createElement("section");
    panel.id = PANEL_ID;
    panel.className = "nems-notification-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Notifications");
    panel.hidden = true;
    document.body.appendChild(panel);

    return panel;
  }

  function positionPanel() {
    const button = document.getElementById("notifications");
    const panel = document.getElementById(PANEL_ID);

    if (!button || !panel) return;

    const rect = button.getBoundingClientRect();
    const width = Math.min(420, Math.max(280, window.innerWidth - 24));
    const left = Math.max(
      12,
      Math.min(rect.right - width, window.innerWidth - width - 12)
    );
    const top = Math.max(
      12,
      Math.min(rect.bottom + 10, window.innerHeight - 220)
    );

    panel.style.width = `${width}px`;
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.style.maxHeight = `${Math.max(160, window.innerHeight - top - 12)}px`;
  }

  function renderPanel() {
    const panel = ensurePanel();
    const list = records();

    panel.innerHTML = `
      <header class="nems-notification-header">
        <div class="nems-notification-heading">
          <strong>Notifications</strong>
          <span>${unreadCount(list)} unread</span>
        </div>
        <div class="nems-notification-header-actions">
          <button type="button" data-activity-action="mark-all">Mark all read</button>
          <button type="button" class="nems-notification-close" data-activity-action="close" aria-label="Close notifications">
            <img src="${icon("x")}" alt="" aria-hidden="true">
          </button>
        </div>
      </header>
      <div class="nems-notification-section"><span>All</span></div>
      <div class="nems-notification-list">
        ${list.length
          ? list.map(item => activityItem(item, true)).join("")
          : `<div class="nems-activity-empty">
              <strong>No notifications yet</strong>
              <span>Company activity will appear here when a NEMS record is created or updated.</span>
            </div>`}
      </div>`;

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

    button.setAttribute("aria-expanded", String(panelOpen));
    button.setAttribute(
      "aria-label",
      count ? `Notifications, ${count} unread` : "Notifications"
    );
  }

  function renderDashboardFeed() {
    const container = document.querySelector(
      "#page-content .activity-list"
    );

    if (!container) return;

    const list = records().slice(0, 6);

    container.innerHTML = list.length
      ? list.map(item => activityItem(item, false)).join("")
      : `<div class="nems-activity-empty">
          <strong>No company activity yet</strong>
          <span>New records and updates will appear here.</span>
        </div>`;
  }

  function render() {
    renderBell();
    renderPanel();
    renderDashboardFeed();
  }

  function open(force) {
    panelOpen = typeof force === "boolean" ? force : !panelOpen;
    render();
  }

  function markRead(id) {
    if (!id || isRead(id)) return;

    readIds.push(id);
    writeJSON(READ_KEY, readIds);
    render();
  }

  function markAllRead() {
    readIds = records().map(item => item.id).filter(Boolean);
    writeJSON(READ_KEY, readIds);
    render();
  }

  function setCurrentActor(personId) {
    currentActorId = personId ? String(personId) : "";
    writeJSON(ACTOR_KEY, currentActorId);
    return currentActorId;
  }

  function bind() {
    document.addEventListener("click", event => {
      const target = event.target instanceof Element
        ? event.target
        : event.target?.parentElement;

      if (!target) return;

      const bell = target.closest("#notifications");

      if (bell) {
        event.preventDefault();
        event.stopImmediatePropagation();
        open();
        return;
      }

      const action = target.closest("[data-activity-action]");

      if (action) {
        event.preventDefault();
        event.stopPropagation();

        if (action.dataset.activityAction === "close") open(false);
        if (action.dataset.activityAction === "mark-all") markAllRead();

        return;
      }

      const item = target.closest("[data-activity-id]");

      if (item) {
        markRead(item.dataset.activityId);
        return;
      }

      if (panelOpen && !target.closest(`#${PANEL_ID}`)) {
        open(false);
      }
    }, true);

    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && panelOpen) open(false);
    });

    window.addEventListener("resize", () => {
      if (panelOpen) positionPanel();
    });

    window.addEventListener("scroll", () => {
      if (panelOpen) positionPanel();
    }, true);

    window.addEventListener("nems:event", scheduleRender);
    window.addEventListener("nems:state-change", scheduleRender);
    window.addEventListener("nems:people-updated", scheduleRender);
    window.addEventListener("nems:profile-photo-updated", scheduleRender);

    window.addEventListener("storage", event => {
      if (event.key === "nems-integration-demo-v1") {
        scheduleRender();
      }

      if (event.key === READ_KEY) {
        readIds = readJSON(READ_KEY, []);
        scheduleRender();
      }

      if (event.key === ACTOR_KEY) {
        currentActorId = readJSON(ACTOR_KEY, "");
      }
    });
  }

  function scheduleRender() {
    if (refreshQueued) return;

    refreshQueued = true;

    requestAnimationFrame(() => {
      refreshQueued = false;
      render();
    });
  }

  window.NEMSActivity = {
    version: "1.2.0",
    render,
    open,
    refresh: render,
    getRecords: records,
    getUnreadCount: unreadCount,
    markRead,
    markAllRead,
    setCurrentActor,
    clearCurrentActor() {
      setCurrentActor("");
    },
    getCurrentActor() {
      return currentActorId;
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      bind();
      render();
    }, { once: true });
  } else {
    bind();
    render();
  }
})();
