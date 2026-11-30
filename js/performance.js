/*
 * NETTOON Enterprise Management System
 * Performance & Operations module v1.0.0
 * Local prototype data store. Not an authentication or authorization system.
 */
(function () {
  "use strict";
  if (window.NEMSPerformance) return;

  const VERSION = "1.0.0";
  const STORAGE_KEY = "nems-performance-operations-v1";
  const TABS = ["overview", "objectives", "operations", "reviews"];
  const STATUS = {
    objective: ["Not started", "On track", "At risk", "Completed", "Paused"],
    task: ["Not started", "In progress", "Blocked", "Completed", "Cancelled"],
    review: ["Draft", "Scheduled", "In progress", "Completed"]
  };
  const ICON = name => `https://api.iconify.design/lucide/${name}.svg?color=%238b929e`;
  let state = load();
  let activeTab = "overview";
  let query = "";
  let statusFilter = "All";
  let modal = null;

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  }
  function now() { return new Date().toISOString(); }
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function date(value) {
    if (!value) return "Not set";
    const d = new Date(`${value}`.length === 10 ? `${value}T00:00:00` : value);
    return Number.isNaN(d.getTime()) ? "Not set" : d.toLocaleDateString(undefined, {day:"2-digit",month:"short",year:"numeric"});
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        objectives: Array.isArray(raw.objectives) ? raw.objectives : [],
        tasks: Array.isArray(raw.tasks) ? raw.tasks : [],
        reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
        history: Array.isArray(raw.history) ? raw.history : []
      };
    } catch (error) {
      console.warn("NEMS Performance: saved records could not be read.", error);
      return {objectives:[],tasks:[],reviews:[],history:[]};
    }
  }
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent("nems:performance-updated"));
      window.dispatchEvent(new CustomEvent("nems:state-change", {detail:{module:"performance"}}));
    } catch (error) {
      console.error("NEMS Performance: unable to save records.", error);
      toast("Could not save this record. Check browser storage availability.");
      throw error;
    }
  }
  function actor() {
    const id = window.NEMSActivity?.getCurrentActor?.() || "";
    return id ? (window.NEMSCore?.getPersonName?.(id) || id) : "NEMS Operator";
  }
  function log(action, detail, entityType, entityId) {
    window.NEMSCore?.emit?.("Performance & Operations", action, detail, {actor:actor(), entityType, entityId});
    state.history.unshift({id:uid("EVT"),action,detail,actor:actor(),at:now(),entityType,entityId});
    state.history = state.history.slice(0, 250);
  }
  function toast(message) {
    if (window.NEMSApp?.toast) window.NEMSApp.toast(message);
    else {
      const el = document.getElementById("toast");
      if (el) { el.textContent = message; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 2600); }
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
  function optionsPeople(selected) {
    const list = people();
    return `<option value="">Unassigned</option>${list.map(p => {
      const name = p.fullName || p.name || [p.firstName,p.lastName].filter(Boolean).join(" ") || p.id;
      return `<option value="${esc(p.id)}" ${p.id === selected ? "selected" : ""}>${esc(name)}</option>`;
    }).join("")}`;
  }
  function setTab(tab) {
    if (!TABS.includes(tab)) return;
    activeTab = tab; query = ""; statusFilter = "All"; render();
  }
  function metric(label, value, detail, icon, tone) {
    return `<article class="po-metric"><div class="po-metric-top"><span>${esc(label)}</span><span class="po-icon ${tone}"><img src="${ICON(icon)}" alt="" aria-hidden="true"></span></div><strong>${value}</strong><small>${esc(detail)}</small></article>`;
  }
  function statusClass(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  }
  function badge(value) { return `<span class="po-status ${statusClass(value)}">${esc(value || "Not set")}</span>`; }
  function empty(title, detail, action, label) {
    return `<div class="po-empty"><span class="po-empty-icon"><img src="${ICON("inbox")}" alt="" aria-hidden="true"></span><strong>${esc(title)}</strong><p>${esc(detail)}</p>${action ? `<button class="button button-primary" data-action="${action}">${esc(label || "Create record")}</button>` : ""}</div>`;
  }
  function progress(value) {
    const n = Math.max(0, Math.min(100, Number(value) || 0));
    return `<div class="po-progress"><span style="width:${n}%"></span></div>`;
  }
  function heading(title, description, eyebrow) {
    return `<div class="po-section-heading"><div><div class="section-kicker">${esc(eyebrow || "PERFORMANCE & OPERATIONS")}</div><h2>${esc(title)}</h2><p>${esc(description)}</p></div></div>`;
  }
  function objectiveCard(item) {
    return `<article class="po-record-card"><div class="po-record-main"><div class="po-record-title"><span class="po-record-code">${esc(item.code || "OBJECTIVE")}</span>${badge(item.status)}</div><h3>${esc(item.title)}</h3><p>${esc(item.description || "No description provided.")}</p><div class="po-record-meta"><span><img src="${ICON("user-round")}" alt="" aria-hidden="true">${esc(personName(item.ownerId))}</span><span><img src="${ICON("calendar-days")}" alt="" aria-hidden="true">Due ${esc(date(item.dueDate))}</span><span><img src="${ICON("flag")}" alt="" aria-hidden="true">${esc(item.priority || "Normal")} priority</span></div><div class="po-progress-line"><div><span>Progress</span><strong>${Math.max(0,Math.min(100,Number(item.progress)||0))}%</strong></div>${progress(item.progress)}</div></div><div class="po-record-actions"><button class="po-icon-button" data-action="edit" data-type="objective" data-id="${esc(item.id)}" aria-label="Edit objective" title="Edit objective"><img src="${ICON("pencil")}" alt=""></button><button class="po-icon-button danger" data-action="delete" data-type="objective" data-id="${esc(item.id)}" aria-label="Delete objective" title="Delete objective"><img src="${ICON("trash-2")}" alt=""></button></div></article>`;
  }
  function taskRow(item) {
    return `<article class="po-task-row"><div class="po-task-marker ${statusClass(item.status)}"></div><div class="po-task-copy"><strong>${esc(item.title)}</strong><small>${esc(item.department || "General")}${item.ownerId ? ` · ${esc(personName(item.ownerId))}` : " · Unassigned"}</small></div><span class="po-task-due">${esc(date(item.dueDate))}</span>${badge(item.status)}<div class="po-row-actions"><button class="po-icon-button" data-action="edit" data-type="task" data-id="${esc(item.id)}" aria-label="Edit task"><img src="${ICON("pencil")}" alt=""></button></div></article>`;
  }
  function reviewCard(item) {
    return `<article class="po-review-card"><div class="po-review-top"><span class="po-review-type">${esc(item.reviewType || "Performance review")}</span>${badge(item.status)}</div><h3>${esc(item.title)}</h3><div class="po-review-person"><span class="po-avatar">${esc((personName(item.personId).match(/\b\w/g)||["N"] ).slice(0,2).join("").toUpperCase())}</span><span><strong>${esc(personName(item.personId))}</strong><small>${esc(item.period || "Review period not set")}</small></span></div><div class="po-review-footer"><span>Due ${esc(date(item.dueDate))}</span><button class="text-action" data-action="edit" data-type="review" data-id="${esc(item.id)}">Open review <img src="${ICON("arrow-up-right")}" alt="" aria-hidden="true"></button></div></article>`;
  }
  function filtered(list, type) {
    return list.filter(item => {
      const text = [item.title,item.description,item.code,item.department,personName(item.ownerId || item.personId),item.status].join(" ").toLowerCase();
      const matchesQuery = !query || text.includes(query.toLowerCase());
      const matchesStatus = statusFilter === "All" || item.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }
  function overviewMarkup() {
    const activeObjectives = state.objectives.filter(x => !["Completed","Paused"].includes(x.status));
    const openTasks = state.tasks.filter(x => !["Completed","Cancelled"].includes(x.status));
    const dueSoon = openTasks.filter(x => x.dueDate && x.dueDate <= new Date(Date.now()+7*86400000).toISOString().slice(0,10));
    const reviewsDue = state.reviews.filter(x => !["Completed"].includes(x.status));
    const avg = state.objectives.length ? Math.round(state.objectives.reduce((s,x)=>s+(Number(x.progress)||0),0)/state.objectives.length) : 0;
    const recent = state.history.slice(0,5);
    return `<div class="po-metrics">${metric("Active objectives",activeObjectives.length,"Objectives in progress","target","red")}${metric("Open operational tasks",openTasks.length,"Outstanding delivery items","list-check","blue")}${metric("Reviews in pipeline",reviewsDue.length,"Scheduled or ongoing reviews","clipboard-check","gold")}${metric("Average objective progress",`${avg}%`,"Across recorded objectives","chart-no-axes-combined","green")}</div>
      <div class="po-overview-grid"><section class="po-panel">${heading("Strategic objectives","Track company priorities, accountable owners and measurable progress.","OBJECTIVE DELIVERY")}<div class="po-panel-content">${activeObjectives.length ? activeObjectives.slice(0,4).map(objectiveCard).join("") : empty("No objectives recorded","Create a company objective to establish a measurable priority.","new-objective","Create objective")}</div><div class="po-panel-foot"><button class="text-action" data-tab="objectives">View all objectives <img src="${ICON("arrow-right")}" alt="" aria-hidden="true"></button></div></section>
      <section class="po-panel">${heading("Operational attention","Tasks that need ownership or follow-through.","DELIVERY QUEUE")}<div class="po-panel-content">${openTasks.length ? openTasks.slice(0,5).map(taskRow).join("") : empty("No open tasks","Operational tasks will appear here when they are created.","new-task","Create task")}</div><div class="po-panel-foot"><button class="text-action" data-tab="operations">Open operations register <img src="${ICON("arrow-right")}" alt="" aria-hidden="true"></button></div></section></div>
      <div class="po-bottom-grid"><section class="po-panel">${heading("Upcoming reviews","Performance conversations and review cycles.","PEOPLE DEVELOPMENT")}<div class="po-panel-content">${reviewsDue.length ? reviewsDue.slice(0,3).map(reviewCard).join("") : empty("No reviews scheduled","Create a review record to plan a performance conversation.","new-review","Schedule review")}</div></section><section class="po-panel">${heading("Recent module activity","A short audit trail of performance and operations changes.","ACTIVITY")}<div class="po-timeline">${recent.length ? recent.map(x=>`<div class="po-timeline-item"><span class="po-timeline-dot"></span><div><strong>${esc(x.action)}</strong><p>${esc(x.detail)}</p><small>${esc(x.actor)} · ${esc(date(x.at))}</small></div></div>`).join("") : `<div class="po-quiet-empty">Activity will appear here as records are created and updated.</div>`}</div></section></div>`;
  }
  function registerToolbar(type) {
    const statuses = STATUS[type];
    return `<div class="po-toolbar"><label class="po-search"><img src="${ICON("search")}" alt="" aria-hidden="true"><input type="search" id="po-search" value="${esc(query)}" placeholder="Search ${type === "task" ? "operational tasks" : type === "review" ? "reviews" : "objectives"}..."></label><select id="po-status-filter" aria-label="Filter by status"><option>All</option>${statuses.map(s=>`<option ${statusFilter===s?"selected":""}>${esc(s)}</option>`).join("")}</select></div>`;
  }
  function objectivesMarkup() {
    const list = filtered(state.objectives,"objective");
    return `${heading("Objectives register","Define company priorities, measurable outcomes, ownership and target dates.","STRATEGY & ACCOUNTABILITY")}<div class="po-register-tools">${registerToolbar("objective")}<button class="button button-primary" data-action="new-objective"><img src="${ICON("plus")}" alt="" aria-hidden="true">New objective</button></div><div class="po-record-list">${list.length ? list.map(objectiveCard).join("") : empty(query || statusFilter!=="All" ? "No matching objectives" : "No objectives yet","Create the first objective to begin tracking company priorities.","new-objective","Create objective")}</div>`;
  }
  function operationsMarkup() {
    const list = filtered(state.tasks,"task");
    return `${heading("Operational delivery","Assign responsibilities, monitor execution and keep operational work moving.","TASKS & RESPONSIBILITIES")}<div class="po-register-tools">${registerToolbar("task")}<button class="button button-primary" data-action="new-task"><img src="${ICON("plus")}" alt="" aria-hidden="true">New task</button></div><div class="po-task-list">${list.length ? list.map(taskRow).join("") : empty(query || statusFilter!=="All" ? "No matching tasks" : "No operational tasks yet","Create a task and assign an owner, priority and due date.","new-task","Create task")}</div>`;
  }
  function reviewsMarkup() {
    const list = filtered(state.reviews,"review");
    return `${heading("Performance reviews","Plan and document structured performance conversations and review cycles.","PEOPLE & DEVELOPMENT")}<div class="po-register-tools">${registerToolbar("review")}<button class="button button-primary" data-action="new-review"><img src="${ICON("plus")}" alt="" aria-hidden="true">Schedule review</button></div><div class="po-review-grid">${list.length ? list.map(reviewCard).join("") : empty(query || statusFilter!=="All" ? "No matching reviews" : "No reviews scheduled","Create a review record and connect it to a person in the People & HR directory.","new-review","Schedule review")}</div>`;
  }
  function historyMarkup() {
    return `${heading("Module history","Recorded changes made within Performance & Operations.","RECORD HISTORY")}<section class="po-panel"><div class="po-history-list">${state.history.length ? state.history.map(x=>`<div class="po-history-row"><span class="po-history-icon"><img src="${ICON("activity")}" alt="" aria-hidden="true"></span><div><strong>${esc(x.action)}</strong><p>${esc(x.detail)}</p><small>${esc(x.actor)} · ${esc(new Date(x.at).toLocaleString())}</small></div><span class="po-history-type">${esc(x.entityType || "Record")}</span></div>`).join("") : empty("No activity recorded","Changes to objectives, tasks and reviews will be listed here.")}</div></section>`;
  }
  function tabsMarkup() {
    const tabs = [{id:"overview",label:"Overview",icon:"layout-dashboard"},{id:"objectives",label:"Objectives",icon:"target"},{id:"operations",label:"Operations",icon:"list-check"},{id:"reviews",label:"Performance reviews",icon:"clipboard-check"},{id:"history",label:"History",icon:"history"}];
    return `<div class="po-tabs" role="tablist" aria-label="Performance and operations sections">${tabs.map(t=>`<button class="po-tab ${activeTab===t.id?"active":""}" role="tab" aria-selected="${activeTab===t.id}" data-tab="${t.id}"><img src="${ICON(t.icon)}" alt="" aria-hidden="true">${t.label}</button>`).join("")}</div>`;
  }
  function render() {
    const root = document.getElementById("page-content");
    if (!root) return;
    const body = activeTab === "overview" ? overviewMarkup() : activeTab === "objectives" ? objectivesMarkup() : activeTab === "operations" ? operationsMarkup() : activeTab === "reviews" ? reviewsMarkup() : historyMarkup();
    root.innerHTML = `<div class="po-page"><div class="page-heading po-heading"><div><div class="eyebrow">COMPANY OPERATIONS <span class="eyebrow-line"></span> PERFORMANCE MANAGEMENT</div><h1>Performance <em>&amp; operations</em></h1><p class="page-subtitle">Objectives, responsibilities, operational delivery and performance reviews.</p></div><div class="heading-actions"><button class="button button-quiet" data-page="dashboard"><img src="${ICON("arrow-left")}" alt="" aria-hidden="true">Back to overview</button><button class="button button-primary" data-action="new-record"><img src="${ICON("plus")}" alt="" aria-hidden="true">New record</button></div></div>${tabsMarkup()}<div class="po-content">${body}</div><footer class="page-footer po-footer"><span><b>NETTOON</b> Enterprise Management System</span><span>Performance &amp; Operations · Prototype v${VERSION}</span></footer></div>`;
    bindSearch();
  }
  function bindSearch() {
    const input = document.getElementById("po-search");
    const select = document.getElementById("po-status-filter");
    if (input) input.addEventListener("input", () => { query = input.value; const pos=input.selectionStart; render(); const next=document.getElementById("po-search"); if(next){next.focus();next.setSelectionRange(pos,pos);} });
    if (select) select.addEventListener("change", () => { statusFilter=select.value; render(); });
  }
  function openModal(type, record) {
    const item = record || {};
    const isEdit = !!record;
    const title = type === "objective" ? (isEdit?"Edit objective":"Create objective") : type === "task" ? (isEdit?"Edit operational task":"Create operational task") : (isEdit?"Edit performance review":"Schedule performance review");
    const common = `<div class="po-form-grid"><label class="po-field po-span-2"><span>${type === "review" ? "Review title" : "Title"} <i>*</i></span><input name="title" required maxlength="120" value="${esc(item.title)}" placeholder="${type === "objective"?"e.g. Strengthen creator acquisition":type==="task"?"e.g. Complete quarterly operations report":"e.g. Q4 performance review"}"></label><label class="po-field po-span-2"><span>Description / notes</span><textarea name="description" rows="3" maxlength="1200" placeholder="Provide context, expected outcome or supporting notes">${esc(item.description)}</textarea></label>`;
    let fields = "";
    if (type === "objective") fields = `<label class="po-field"><span>Accountable owner</span><select name="ownerId">${optionsPeople(item.ownerId)}</select></label><label class="po-field"><span>Priority</span><select name="priority">${["Low","Normal","High","Critical"].map(x=>`<option ${item.priority===x?"selected":""}>${x}</option>`).join("")}</select></label><label class="po-field"><span>Target date</span><input type="date" name="dueDate" value="${esc(item.dueDate)}"></label><label class="po-field"><span>Status</span><select name="status">${STATUS.objective.map(x=>`<option ${item.status===(x)?"selected":(!item.status&&x==="Not started")?"selected":""}>${x}</option>`).join("")}</select></label><label class="po-field po-span-2"><span>Progress <b id="po-progress-value">${Number(item.progress)||0}%</b></span><input type="range" name="progress" min="0" max="100" step="5" value="${Number(item.progress)||0}" oninput="document.getElementById('po-progress-value').textContent=this.value+'%'"></label>`;
    if (type === "task") fields = `<label class="po-field"><span>Assigned to</span><select name="ownerId">${optionsPeople(item.ownerId)}</select></label><label class="po-field"><span>Department / team</span><input name="department" maxlength="80" value="${esc(item.department)}" placeholder="e.g. Operations"></label><label class="po-field"><span>Priority</span><select name="priority">${["Low","Normal","High","Critical"].map(x=>`<option ${item.priority===x?"selected":(!item.priority&&x==="Normal")?"selected":""}>${x}</option>`).join("")}</select></label><label class="po-field"><span>Due date</span><input type="date" name="dueDate" value="${esc(item.dueDate)}"></label><label class="po-field"><span>Status</span><select name="status">${STATUS.task.map(x=>`<option ${item.status===x?"selected":(!item.status&&x==="Not started")?"selected":""}>${x}</option>`).join("")}</select></label>`;
    if (type === "review") fields = `<label class="po-field"><span>Person being reviewed <i>*</i></span><select name="personId" required>${optionsPeople(item.personId)}</select></label><label class="po-field"><span>Review type</span><select name="reviewType">${["Probation review","Quarterly review","Annual review","Project review","Development review"].map(x=>`<option ${item.reviewType===x?"selected":""}>${x}</option>`).join("")}</select></label><label class="po-field"><span>Review period</span><input name="period" maxlength="80" value="${esc(item.period)}" placeholder="e.g. Q4 2026"></label><label class="po-field"><span>Scheduled / due date</span><input type="date" name="dueDate" value="${esc(item.dueDate)}"></label><label class="po-field"><span>Status</span><select name="status">${STATUS.review.map(x=>`<option ${item.status===x?"selected":(!item.status&&x==="Scheduled")?"selected":""}>${x}</option>`).join("")}</select></label>`;
    const host = document.createElement("div"); host.className="po-modal-backdrop"; host.innerHTML=`<section class="po-modal" role="dialog" aria-modal="true" aria-labelledby="po-modal-title"><header><div><div class="section-kicker">PERFORMANCE &amp; OPERATIONS</div><h2 id="po-modal-title">${title}</h2><p>Record information is stored in this browser prototype.</p></div><button type="button" class="po-icon-button" data-action="close-modal" aria-label="Close dialog"><img src="${ICON("x")}" alt=""></button></header><form id="po-record-form">${common}${fields}</div><footer><button type="button" class="button button-quiet" data-action="close-modal">Cancel</button><button type="submit" class="button button-primary">${isEdit?"Save changes":"Save record"}</button></footer></form></section>`;
    document.body.appendChild(host); modal=host;
    host.addEventListener("click", e=>{if(e.target===host) closeModal();});
    host.querySelector("[name='title']")?.focus();
    host.querySelector("form").addEventListener("submit", e=>{
      e.preventDefault(); const form=e.currentTarget; const data=Object.fromEntries(new FormData(form).entries());
      if (!String(data.title||"").trim()) return;
      if (type === "review" && !data.personId) { toast("Select a person from People & HR."); return; }
      saveRecord(type, data, item.id); closeModal(); render();
    });
  }
  function closeModal() { if(modal){modal.remove();modal=null;} }
  function saveRecord(type, data, id) {
    const collection = type === "objective" ? "objectives" : type === "task" ? "tasks" : "reviews";
    const old = id ? state[collection].find(x=>x.id===id) : null;
    const record = {...(old||{}), ...data, id:id||uid(type.toUpperCase()), title:String(data.title).trim(), updatedAt:now()};
    if (!old) { record.createdAt=now(); record.createdBy=actor(); }
    if (type === "objective") {
      record.progress = Math.max(0,Math.min(100,Number(data.progress)||0));
      if (record.status === "Completed") record.progress=100;
      if (record.progress === 100 && record.status !== "Paused") record.status="Completed";
      if (!record.code) record.code=`OBJ-${String(state.objectives.length+1).padStart(3,"0")}`;
    }
    if (type === "task") { record.priority=data.priority||"Normal"; record.department=String(data.department||"").trim(); }
    if (type === "review") { record.personId=data.personId; record.reviewType=data.reviewType; record.period=data.period; }
    if (old) state[collection]=state[collection].map(x=>x.id===id?record:x); else state[collection].unshift(record);
    log(old?"Updated record":"Created record",`${record.title} · ${record.status}`,type,record.id);
    persist(); toast(old?"Record updated.":"Record created.");
  }
  function deleteRecord(type,id) {
    const collection=type==="objective"?"objectives":type==="task"?"tasks":"reviews";
    const item=state[collection].find(x=>x.id===id); if(!item)return;
    if(!window.confirm(`Delete “${item.title}”? This cannot be undone.`))return;
    state[collection]=state[collection].filter(x=>x.id!==id);
    log("Deleted record",item.title,type,id); persist(); render(); toast("Record deleted.");
  }
  function newRecord(kind) {
    const type=kind&&kind.startsWith("new-")?kind.slice(4):kind;
    if (["objective","task","review"].includes(type)) { openModal(type); return; }
    const chosen=activeTab==="objectives"?"objective":activeTab==="operations"?"task":activeTab==="reviews"?"review":"objective";
    openModal(chosen);
  }
  document.addEventListener("click", event=>{
    const tab=event.target.closest("[data-tab]"); if(tab){setTab(tab.dataset.tab);return;}
    const button=event.target.closest("[data-action]"); if(!button)return;
    const action=button.dataset.action;
    if(action==="close-modal"){closeModal();return;}
    if(action==="new-record"||action.startsWith("new-")){newRecord(action);return;}
    if(action==="edit"){
      const type=button.dataset.type; const list=type==="objective"?state.objectives:type==="task"?state.tasks:state.reviews;
      const item=list.find(x=>x.id===button.dataset.id); if(item)openModal(type,item); return;
    }
    if(action==="delete")deleteRecord(button.dataset.type,button.dataset.id);
  });
  document.addEventListener("keydown", event=>{if(event.key==="Escape"&&modal)closeModal();});
  window.addEventListener("storage", event=>{if(event.key===STORAGE_KEY){state=load();if(document.querySelector(".po-page"))render();}});
  window.addEventListener("nems:people-updated",()=>{if(document.querySelector(".po-page"))render();});
  window.NEMSPerformance = {
    version:VERSION, render, refresh(){state=load();render();},
    getObjectives(){return state.objectives.map(x=>({...x}));},
    getTasks(){return state.tasks.map(x=>({...x}));},
    getReviews(){return state.reviews.map(x=>({...x}));},
    getSummary(){return {objectives:state.objectives.length,openTasks:state.tasks.filter(x=>!["Completed","Cancelled"].includes(x.status)).length,reviews:state.reviews.filter(x=>x.status!=="Completed").length};},
    createObjective(data){saveRecord("objective",data||{},null);},
    createTask(data){saveRecord("task",data||{},null);},
    createReview(data){saveRecord("review",data||{},null);}
  };
  console.info(`NEMS Performance & Operations v${VERSION} initialized.`);
})();
