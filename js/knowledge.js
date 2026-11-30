/*
 * NETTOON Enterprise Management System
 * Company Knowledge module v1.0.0
 * Local browser prototype. Publication states and access labels are not security enforcement.
 */
(function () {
  "use strict";
  if (window.NEMSKnowledge) return;

  const VERSION = "1.0.0";
  const STORAGE_KEY = "nems-company-knowledge-v1";
  const TYPES = ["Policy", "Procedure", "Playbook", "Reference"];
  const STATUSES = ["Draft", "In review", "Published", "Archived"];
  const TABS = ["overview", "library", "reviews", "history"];
  const ICON = name => `https://api.iconify.design/lucide/${name}.svg?color=%238b929e`;
  let db = load();
  let activeTab = "overview";
  let searchTerm = "";
  let typeFilter = "All";
  let statusFilter = "All";
  let modal = null;

  const uid = () => `KNW-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const today = () => new Date().toISOString().slice(0, 10);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmtDate = value => {
    if (!value) return "Not scheduled";
    const d = new Date(`${value}T00:00:00`);
    return Number.isNaN(d.getTime()) ? "Not scheduled" : d.toLocaleDateString(undefined, {day:"2-digit",month:"short",year:"numeric"});
  };
  const initials = value => (String(value || "NEMS").match(/\b\w/g) || ["N"] ).slice(0,2).join("").toUpperCase();
  const slug = value => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        records: Array.isArray(raw.records) ? raw.records : [],
        history: Array.isArray(raw.history) ? raw.history : []
      };
    } catch (error) {
      console.warn("[NEMS Knowledge] Saved data could not be read.", error);
      return {records:[], history:[]};
    }
  }
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      window.dispatchEvent(new CustomEvent("nems:knowledge-updated"));
      window.dispatchEvent(new CustomEvent("nems:state-change", {detail:{module:"knowledge"}}));
    } catch (error) {
      console.error("[NEMS Knowledge] Could not save records.", error);
      toast("Unable to save. Check browser storage availability.");
      throw error;
    }
  }
  function people() {
    const list = window.NEMSPeople?.people;
    return Array.isArray(list) ? list.filter(p => !["inactive","archived","terminated"].includes(String(p.status || "").toLowerCase())) : [];
  }
  function personName(id) {
    if (!id) return "Unassigned";
    const p = window.NEMSPeople?.getPersonById?.(id) || people().find(x => x.id === id);
    return p ? (p.fullName || p.name || [p.firstName,p.lastName].filter(Boolean).join(" ") || id) : id;
  }
  function peopleOptions(selected) {
    return `<option value="">Unassigned</option>${people().map(p => {
      const name = p.fullName || p.name || [p.firstName,p.lastName].filter(Boolean).join(" ") || p.id;
      return `<option value="${esc(p.id)}" ${p.id === selected ? "selected" : ""}>${esc(name)}</option>`;
    }).join("")}`;
  }
  function actor() {
    const id = window.NEMSActivity?.getCurrentActor?.() || "";
    return id ? (window.NEMSCore?.getPersonName?.(id) || id) : "NEMS Operator";
  }
  function log(action, record, detail) {
    const entry = {id:uid(), action, recordId:record?.id || "", title:record?.title || "Knowledge workspace", detail:detail || "", actor:actor(), at:new Date().toISOString()};
    db.history.unshift(entry);
    db.history = db.history.slice(0, 300);
    window.NEMSCore?.emit?.("Company Knowledge", action, `${entry.title}${detail ? ` — ${detail}` : ""}`, {actor:entry.actor, entityType:"knowledge", entityId:entry.recordId});
  }
  function toast(message) {
    if (window.NEMSApp?.toast) window.NEMSApp.toast(message);
    else {
      const el = document.getElementById("toast");
      if (el) { el.textContent = message; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 2600); }
    }
  }
  function setTab(tab) {
    if (!TABS.includes(tab)) return;
    activeTab = tab; searchTerm = ""; typeFilter = "All"; statusFilter = "All"; render();
  }
  function badge(value) { return `<span class="ck-badge ${slug(value)}">${esc(value)}</span>`; }
  function metric(label, value, note, icon, tone) {
    return `<article class="ck-metric"><div class="ck-metric-top"><span>${esc(label)}</span><span class="ck-icon ${tone}"><img src="${ICON(icon)}" alt="" aria-hidden="true"></span></div><strong>${value}</strong><small>${esc(note)}</small></article>`;
  }
  function sectionHeading(title, description, eyebrow) {
    return `<div class="ck-section-heading"><div><span class="section-kicker">${esc(eyebrow || "KNOWLEDGE MANAGEMENT")}</span><h2>${esc(title)}</h2><p>${esc(description)}</p></div></div>`;
  }
  function filteredRecords(list) {
    return list.filter(r => {
      const text = [r.title,r.summary,r.type,r.category,r.department,r.tags,r.ownerId].join(" ").toLowerCase();
      return (!searchTerm || text.includes(searchTerm.toLowerCase())) && (typeFilter === "All" || r.type === typeFilter) && (statusFilter === "All" || r.status === statusFilter);
    }).sort((a,b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  }
  function recordCard(r) {
    const owner = personName(r.ownerId);
    const due = r.reviewDate && r.status === "Published" && r.reviewDate <= today();
    return `<article class="ck-record-card">
      <div class="ck-record-top"><span class="ck-type ${slug(r.type)}"><img src="${ICON(({Policy:"shield-check",Procedure:"list-check",Playbook:"book-open-check",Reference:"library"})[r.type] || "file-text")}" alt="" aria-hidden="true">${esc(r.type)}</span><div class="ck-record-top-right">${badge(r.status)}${due ? `<span class="ck-due-flag">Review due</span>` : ""}</div></div>
      <button class="ck-record-title" data-action="view" data-id="${esc(r.id)}">${esc(r.title)}</button>
      <p class="ck-record-summary">${esc(r.summary || "No summary has been added.")}</p>
      <div class="ck-record-tags">${(r.tags || []).slice(0,3).map(tag => `<span>${esc(tag)}</span>`).join("")}</div>
      <div class="ck-record-meta"><span><img src="${ICON("user-round")}" alt="">${esc(owner)}</span><span><img src="${ICON("calendar-days")}" alt="">Updated ${esc(fmtDate(r.updatedAt?.slice(0,10)))}</span><span>v${esc(r.version || 1)}</span></div>
      <footer class="ck-record-footer"><span>${esc(r.department || "Company-wide")} · ${esc(r.audience || "All staff")}</span><div><button class="ck-icon-button" data-action="edit" data-id="${esc(r.id)}" aria-label="Edit ${esc(r.title)}"><img src="${ICON("pencil")}" alt=""></button><button class="ck-icon-button" data-action="more" data-id="${esc(r.id)}" aria-label="More actions"><img src="${ICON("ellipsis")}" alt=""></button></div></footer>
    </article>`;
  }
  function empty(title, description, actionLabel="Create knowledge record") {
    return `<div class="ck-empty"><span><img src="${ICON("book-open")}" alt=""></span><strong>${esc(title)}</strong><p>${esc(description)}</p><button class="button button-primary" data-action="create">${esc(actionLabel)}</button></div>`;
  }
  function overviewMarkup() {
    const published = db.records.filter(r => r.status === "Published");
    const drafts = db.records.filter(r => r.status === "Draft");
    const reviews = db.records.filter(r => r.status === "In review");
    const due = published.filter(r => r.reviewDate && r.reviewDate <= today());
    const recent = db.records.slice().sort((a,b)=>(b.updatedAt||"").localeCompare(a.updatedAt||"")).slice(0,4);
    const types = TYPES.map(type => ({type,count:db.records.filter(r=>r.type===type).length}));
    return `<div class="ck-metrics">${metric("Published knowledge",published.length,"Current controlled records","book-check","green")}${metric("Draft records",drafts.length,"Work in progress","file-pen-line","blue")}${metric("Awaiting review",reviews.length,"Submitted for review","clipboard-check","gold")}${metric("Reviews overdue",due.length,"Published records requiring review","calendar-clock","red")}</div>
      <div class="ck-overview-grid"><section class="ck-panel">${sectionHeading("Knowledge catalogue","Browse the institutional knowledge maintained in NEMS.")}
        <div class="ck-category-grid">${types.map(x=>`<button class="ck-category-tile" data-action="filter-type" data-type="${esc(x.type)}"><span class="ck-category-icon"><img src="${ICON(({Policy:"shield-check",Procedure:"list-check",Playbook:"book-open-check",Reference:"library"})[x.type])}" alt=""></span><span><strong>${esc(x.type === "Policy" ? "Policies" : `${x.type}s`)}</strong><small>${x.count} record${x.count===1?"":"s"}</small></span><img class="ck-category-arrow" src="${ICON("arrow-up-right")}" alt=""></button>`).join("")}</div>
        <div class="ck-panel-foot"><button class="text-action" data-tab="library">Open knowledge library <img src="${ICON("arrow-right")}" alt=""></button></div>
      </section><section class="ck-panel">${sectionHeading("Knowledge requiring attention","Review activity and records approaching their review date.")}
        ${reviews.length || due.length ? `<div class="ck-attention-list">${reviews.slice(0,3).map(r=>`<div class="ck-attention-row"><span class="ck-attention-icon review"><img src="${ICON("clipboard-check")}" alt=""></span><span><strong>${esc(r.title)}</strong><small>Awaiting review · ${esc(r.type)}</small></span><button class="text-action" data-action="view" data-id="${esc(r.id)}">Open</button></div>`).join("")}${due.slice(0,3).map(r=>`<div class="ck-attention-row"><span class="ck-attention-icon due"><img src="${ICON("calendar-clock")}" alt=""></span><span><strong>${esc(r.title)}</strong><small>Review overdue · ${esc(fmtDate(r.reviewDate))}</small></span><button class="text-action" data-action="edit" data-id="${esc(r.id)}">Review</button></div>`).join("")}</div>`: `<div class="ck-quiet-empty">No outstanding knowledge reviews. Published records with review dates will appear here when attention is required.</div>`}
      </section></div>
      <section class="ck-panel ck-recent-panel">${sectionHeading("Recently updated","The latest changes to the company knowledge base.")}${recent.length?`<div class="ck-record-list">${recent.map(recordCard).join("")}</div>`:empty("Your knowledge library is empty","Create the first policy, procedure, playbook or reference record to begin building institutional knowledge.")}</section>`;
  }
  function libraryMarkup() {
    const list = filteredRecords(db.records);
    return `${sectionHeading("Knowledge library","Search and maintain the policies, procedures, playbooks and references used across the company.")}
      <div class="ck-toolbar"><label class="ck-search"><img src="${ICON("search")}" alt=""><input id="ck-search" type="search" placeholder="Search titles, summaries, tags or departments…" value="${esc(searchTerm)}"></label><select id="ck-type-filter" aria-label="Filter by type"><option>All</option>${TYPES.map(x=>`<option ${typeFilter===x?"selected":""}>${x}</option>`).join("")}</select><select id="ck-status-filter" aria-label="Filter by status"><option>All</option>${STATUSES.map(x=>`<option ${statusFilter===x?"selected":""}>${x}</option>`).join("")}</select><span class="ck-result-count">${list.length} record${list.length===1?"":"s"}</span><button class="button button-primary" data-action="create"><img src="${ICON("plus")}" alt="">New record</button></div>
      ${list.length?`<div class="ck-record-grid">${list.map(recordCard).join("")}</div>`:empty("No matching knowledge records","Try changing your search or filters, or create a new knowledge record.")}`;
  }
  function reviewsMarkup() {
    const list = db.records.filter(r => r.status === "In review" || (r.status === "Published" && r.reviewDate && r.reviewDate <= today()));
    return `${sectionHeading("Review & control","Manage records submitted for review and published content reaching its review date.")}${list.length?`<div class="ck-record-grid">${list.map(recordCard).join("")}</div>`:empty("Nothing requires review","Records submitted for review and published records with overdue review dates will appear here.","Create knowledge record")}`;
  }
  function historyMarkup() {
    return `${sectionHeading("Knowledge history","A local record of changes made within this knowledge workspace.")}${db.history.length?`<div class="ck-panel"><div class="ck-history-list">${db.history.map(h=>`<article class="ck-history-row"><span class="ck-history-icon"><img src="${ICON("history")}" alt=""></span><div><strong>${esc(h.action)} · ${esc(h.title)}</strong><p>${esc(h.detail || "No additional details.")}</p><small>${esc(h.actor)} · ${esc(new Date(h.at).toLocaleString())}</small></div></article>`).join("")}</div></div>`:empty("No activity recorded","Changes to knowledge records will be recorded here.","Create knowledge record")}`;
  }
  function tabsMarkup() {
    const items = [{id:"overview",label:"Overview",icon:"layout-dashboard"},{id:"library",label:"Knowledge library",icon:"library"},{id:"reviews",label:"Review & control",icon:"clipboard-check"},{id:"history",label:"History",icon:"history"}];
    return `<nav class="ck-tabs" aria-label="Knowledge sections">${items.map(x=>`<button class="ck-tab ${activeTab===x.id?"active":""}" data-tab="${x.id}"><img src="${ICON(x.icon)}" alt="">${x.label}${x.id==="reviews"&&db.records.some(r=>r.status==="In review")?`<span>${db.records.filter(r=>r.status==="In review").length}</span>`:""}</button>`).join("")}</nav>`;
  }
  function render() {
    const root = document.getElementById("page-content");
    if (!root) return;
    root.innerHTML = `<div class="ck-page">
      <header class="ck-heading"><div><div class="eyebrow">COMPANY KNOWLEDGE <span class="eyebrow-line"></span> INSTITUTIONAL LIBRARY</div><h1>Company knowledge</h1><p class="page-subtitle">Policies, procedures, playbooks and institutional knowledge.</p></div><div class="ck-heading-actions"><button class="button button-quiet" data-page="dashboard">Back to overview</button><button class="button button-primary" data-action="create"><img src="${ICON("plus")}" alt="">New record</button></div></header>
      <div class="ck-callout"><span class="ck-callout-icon"><img src="${ICON("book-open-check")}" alt=""></span><div><strong>A shared source of institutional knowledge</strong><p>Maintain approved guidance, clarify ownership and keep company knowledge current through scheduled reviews and controlled publication.</p></div><span class="ck-callout-label">KNOWLEDGE BASE</span></div>
      ${tabsMarkup()}<main class="ck-content">${activeTab==="overview"?overviewMarkup():activeTab==="library"?libraryMarkup():activeTab==="reviews"?reviewsMarkup():historyMarkup()}</main>
      <footer class="ck-footer"><span><b>NETTOON</b> Company Knowledge</span><span>Local prototype · ${db.records.length} knowledge record${db.records.length===1?"":"s"}</span></footer>
    </div>`;
    bindRoot();
    renderModalHost();
  }
  function bindRoot() {
    const root = document.getElementById("page-content");
    if (!root || root.dataset.knowledgeBound === "true") return;
    root.dataset.knowledgeBound = "true";
    root.addEventListener("click", event => {
      const tab = event.target.closest("[data-tab]");
      if (tab) { setTab(tab.dataset.tab); return; }
      const filter = event.target.closest('[data-action="filter-type"]');
      if (filter) { activeTab="library"; typeFilter=filter.dataset.type; statusFilter="All"; render(); return; }
      const action = event.target.closest("[data-action]");
      if (action) { handleAction(action.dataset.action, action.dataset.id, action.dataset.type); return; }
    });
    root.addEventListener("input", event => {
      if (event.target.id === "ck-search") { searchTerm=event.target.value; const pos=event.target.selectionStart; render(); const input=document.getElementById("ck-search"); input?.focus(); input?.setSelectionRange(pos,pos); }
    });
    root.addEventListener("change", event => {
      if (event.target.id === "ck-type-filter") { typeFilter=event.target.value; render(); }
      if (event.target.id === "ck-status-filter") { statusFilter=event.target.value; render(); }
    });
  }
  function handleAction(action, id) {
    const record = db.records.find(r=>r.id===id);
    if (action === "create") openEditor();
    else if (action === "edit" && record) openEditor(record);
    else if (action === "view" && record) openViewer(record);
    else if (action === "more" && record) openActions(record);
  }
  function openEditor(record) {
    const editing = !!record;
    modal = `<div class="ck-modal-backdrop" data-modal-dismiss><section class="ck-modal" role="dialog" aria-modal="true" aria-labelledby="ck-modal-title"><header><div><span class="section-kicker">KNOWLEDGE RECORD</span><h2 id="ck-modal-title">${editing?"Edit knowledge record":"Create knowledge record"}</h2><p>Define the content, ownership and review controls for this item.</p></div><button class="ck-icon-button" type="button" data-modal-close aria-label="Close"><img src="${ICON("x")}" alt=""></button></header>
      <form id="ck-record-form"><div class="ck-form-grid">
        <label class="ck-field ck-span-2"><span>Title <i>*</i></span><input name="title" required maxlength="140" value="${esc(record?.title||"")}" placeholder="e.g. Information security policy"></label>
        <label class="ck-field"><span>Record type <i>*</i></span><select name="type" required>${TYPES.map(x=>`<option ${record?.type===x?"selected":""}>${x}</option>`).join("")}</select></label>
        <label class="ck-field"><span>Category</span><input name="category" maxlength="60" value="${esc(record?.category||"")}" placeholder="e.g. Governance"></label>
        <label class="ck-field ck-span-2"><span>Summary <i>*</i></span><textarea name="summary" required rows="2" maxlength="320" placeholder="Explain what this knowledge record covers and when it should be used.">${esc(record?.summary||"")}</textarea></label>
        <label class="ck-field"><span>Record owner</span><select name="ownerId">${peopleOptions(record?.ownerId||"")}</select></label>
        <label class="ck-field"><span>Department</span><input name="department" maxlength="80" value="${esc(record?.department||"")}" placeholder="Company-wide or department"></label>
        <label class="ck-field"><span>Publication status</span><select name="status">${STATUSES.map(x=>`<option ${record?.status===x?"selected":(!record&&x==="Draft")?"selected":""}>${x}</option>`).join("")}</select></label>
        <label class="ck-field"><span>Intended audience</span><select name="audience">${["All staff","Managers","Executives","People & HR","Operations","Restricted team"].map(x=>`<option ${record?.audience===x?"selected":(!record&&x==="All staff")?"selected":""}>${x}</option>`).join("")}</select></label>
        <label class="ck-field"><span>Effective date</span><input type="date" name="effectiveDate" value="${esc(record?.effectiveDate||"")}"></label>
        <label class="ck-field"><span>Next review date</span><input type="date" name="reviewDate" value="${esc(record?.reviewDate||"")}"></label>
        <label class="ck-field ck-span-2"><span>Tags <small>Separate tags with commas</small></span><input name="tags" value="${esc((record?.tags||[]).join(", "))}" placeholder="onboarding, finance, governance"></label>
        <label class="ck-field ck-span-2"><span>Knowledge content <i>*</i></span><textarea name="content" required rows="8" placeholder="Write the policy, procedure, playbook or reference content…">${esc(record?.content||"")}</textarea></label>
        <div class="ck-form-note ck-span-2"><img src="${ICON("info")}" alt=""><span>Publishing here records a publication status in this local prototype. It does not enforce access restrictions or create a legally approved document.</span></div>
      </div><footer><button class="button button-quiet" type="button" data-modal-close>Cancel</button><button class="button button-primary" type="submit">${editing?"Save changes":"Create record"}</button></footer></form></section></div>`;
    renderModalHost();
    document.getElementById("ck-record-form")?.addEventListener("submit", event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const title = String(data.get("title")||"").trim();
      const summary = String(data.get("summary")||"").trim();
      const content = String(data.get("content")||"").trim();
      if (!title || !summary || !content) return;
      const status = String(data.get("status"));
      const next = {
        id:record?.id || uid(), title, type:String(data.get("type")), category:String(data.get("category")||"").trim(), summary,
        ownerId:String(data.get("ownerId")||""), department:String(data.get("department")||"").trim(), status,
        audience:String(data.get("audience")||"All staff"), effectiveDate:String(data.get("effectiveDate")||""), reviewDate:String(data.get("reviewDate")||""),
        tags:String(data.get("tags")||"").split(",").map(x=>x.trim()).filter(Boolean).slice(0,10), content,
        version:record ? (record.version||1) + (record.content!==content || record.title!==title ? 1 : 0) : 1,
        createdAt:record?.createdAt || new Date().toISOString(), updatedAt:new Date().toISOString(), publishedAt:status==="Published"?(record?.publishedAt||new Date().toISOString()):""
      };
      if (record) { db.records=db.records.map(x=>x.id===record.id?next:x); log("Updated record",next,`Version ${next.version} · Status: ${status}`); }
      else { db.records.unshift(next); log("Created record",next,`Type: ${next.type} · Status: ${status}`); }
      persist(); modal=null; render(); toast(record?"Knowledge record updated.":"Knowledge record created.");
    });
  }
  function openViewer(record) {
    modal = `<div class="ck-modal-backdrop" data-modal-dismiss><section class="ck-modal ck-reader" role="dialog" aria-modal="true" aria-labelledby="ck-reader-title"><header><div><span class="section-kicker">${esc(record.type.toUpperCase())} · VERSION ${esc(record.version||1)}</span><h2 id="ck-reader-title">${esc(record.title)}</h2><p>${esc(record.summary)}</p></div><button class="ck-icon-button" type="button" data-modal-close aria-label="Close"><img src="${ICON("x")}" alt=""></button></header><div class="ck-reader-meta">${badge(record.status)}<span>Owner: ${esc(personName(record.ownerId))}</span><span>Effective: ${esc(fmtDate(record.effectiveDate))}</span><span>Next review: ${esc(fmtDate(record.reviewDate))}</span></div><article class="ck-reader-content">${esc(record.content).split(/\n{2,}/).map(p=>`<p>${p.replace(/\n/g,"<br>")}</p>`).join("")}</article><footer><button class="button button-quiet" data-modal-close>Close</button><button class="button button-outline" data-reader-edit="${esc(record.id)}"><img src="${ICON("pencil")}" alt="">Edit record</button></footer></section></div>`;
    renderModalHost();
  }
  function openActions(record) {
    const next = record.status === "Draft" ? "In review" : record.status === "In review" ? "Published" : record.status === "Published" ? "Archived" : "Draft";
    const label = record.status === "Draft" ? "Submit for review" : record.status === "In review" ? "Mark as published" : record.status === "Published" ? "Archive record" : "Return to draft";
    modal = `<div class="ck-modal-backdrop" data-modal-dismiss><section class="ck-modal ck-actions-modal" role="dialog" aria-modal="true"><header><div><span class="section-kicker">RECORD ACTIONS</span><h2>${esc(record.title)}</h2><p>Current status: ${esc(record.status)}</p></div><button class="ck-icon-button" data-modal-close aria-label="Close"><img src="${ICON("x")}" alt=""></button></header><div class="ck-action-list"><button data-transition="${esc(record.id)}" data-next="${esc(next)}"><img src="${ICON(record.status==="Published"?"archive":record.status==="Archived"?"file-pen-line":"arrow-right-circle")}" alt=""><span><strong>${label}</strong><small>Move this record to ${esc(next.toLowerCase())}.</small></span></button><button data-edit-record="${esc(record.id)}"><img src="${ICON("pencil")}" alt=""><span><strong>Edit record</strong><small>Update content, ownership or review dates.</small></span></button><button class="danger" data-delete-record="${esc(record.id)}"><img src="${ICON("trash-2")}" alt=""><span><strong>Delete record</strong><small>Permanently remove this local prototype record.</small></span></button></div><footer><button class="button button-quiet" data-modal-close>Close</button></footer></section></div>`;
    renderModalHost();
  }
  function renderModalHost() {
    let host = document.getElementById("ck-modal-host");
    if (!host) { host=document.createElement("div"); host.id="ck-modal-host"; document.body.appendChild(host); }
    host.innerHTML = modal || "";
    if (host.dataset.bound === "true") return;
    host.dataset.bound = "true";
    host.addEventListener("click", event => {
      if (event.target.matches("[data-modal-dismiss]") || event.target.closest("[data-modal-close]")) { modal=null; host.innerHTML=""; return; }
      const edit = event.target.closest("[data-edit-record], [data-reader-edit]");
      if (edit) { const r=db.records.find(x=>x.id===(edit.dataset.editRecord||edit.dataset.readerEdit)); if(r) openEditor(r); return; }
      const transition = event.target.closest("[data-transition]");
      if (transition) {
        const r=db.records.find(x=>x.id===transition.dataset.transition);
        if(r) { r.status=transition.dataset.next; r.updatedAt=new Date().toISOString(); if(r.status==="Published") r.publishedAt=r.publishedAt||r.updatedAt; log("Changed publication status",r,`Status: ${r.status}`); persist(); modal=null; render(); toast(`Record moved to ${r.status}.`); }
        return;
      }
      const del = event.target.closest("[data-delete-record]");
      if (del) {
        const r=db.records.find(x=>x.id===del.dataset.deleteRecord);
        if(r && window.confirm(`Delete “${r.title}”? This cannot be undone.`)) { db.records=db.records.filter(x=>x.id!==r.id); log("Deleted record",r,"Record removed from local library"); persist(); modal=null; render(); toast("Knowledge record deleted."); }
      }
    });
  }
  window.addEventListener("keydown", event => { if(event.key==="Escape" && modal) { modal=null; const host=document.getElementById("ck-modal-host"); if(host) host.innerHTML=""; } });
  window.addEventListener("storage", event => {
    if(event.key===STORAGE_KEY && event.newValue) { db=load(); if(location.hash==="#knowledge") render(); }
  });

  window.NEMSKnowledge = {
    version:VERSION,
    render,
    refresh:() => { db=load(); render(); },
    getRecords:() => db.records.map(r=>({...r,tags:[...(r.tags||[])]})),
    getRecord:id => db.records.find(r=>r.id===id) || null,
    getSummary:() => ({total:db.records.length,published:db.records.filter(r=>r.status==="Published").length,drafts:db.records.filter(r=>r.status==="Draft").length,inReview:db.records.filter(r=>r.status==="In review").length,overdue:db.records.filter(r=>r.status==="Published"&&r.reviewDate&&r.reviewDate<=today()).length}),
    open:id => { const r=db.records.find(x=>x.id===id); if(r) openViewer(r); }
  };
})();
