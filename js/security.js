/*
 * NETTOON Enterprise Management System
 * Security & Access module v1.0.0
 * Local demonstration workspace only. This module does not authenticate users,
 * enforce permissions, monitor devices, or provide production security controls.
 */
(function () {
  "use strict";
  if (window.NEMSSecurity) return;

  const VERSION = "1.0.0";
  const STORAGE_KEY = "nems-security-access-v1";
  const TABS = ["overview", "identities", "roles", "events", "reviews", "history"];
  const ICON = name => `https://api.iconify.design/lucide/${name}.svg?color=%238b929e`;
  const ROLE_DEFINITIONS = [
    {id:"role-system-admin",name:"System administrator",description:"Workspace configuration and broad administrative oversight.",level:"Privileged",permissions:["Workspace settings","Identity directory","Access assignments","Security events","Access reviews","Audit history"]},
    {id:"role-executive",name:"Executive",description:"Executive-level visibility across organizational records.",level:"Privileged",permissions:["Executive dashboards","Governance records","Performance overview","Company documents","Access review visibility"]},
    {id:"role-hr",name:"People & HR manager",description:"Personnel administration and employment lifecycle records.",level:"Elevated",permissions:["Identity directory","Personnel records","Onboarding workflows","Performance reviews"]},
    {id:"role-governance",name:"Governance officer",description:"Board, appointments, ownership and formal governance records.",level:"Elevated",permissions:["Governance records","Board appointments","Ownership records","Company documents"]},
    {id:"role-manager",name:"Department manager",description:"Operational oversight for assigned department responsibilities.",level:"Standard",permissions:["Department objectives","Operational tasks","Team performance"]},
    {id:"role-staff",name:"Staff member",description:"Standard access to assigned internal work and submissions.",level:"Standard",permissions:["Own profile","Assigned tasks","Internal submissions"]},
    {id:"role-auditor",name:"Read-only auditor",description:"Read-only inspection of approved records and audit information.",level:"Restricted",permissions:["Read-only records","Audit history","Access review visibility"]}
  ];
  const PERMISSION_CATALOG = ["Workspace settings","Identity directory","Access assignments","Security events","Access reviews","Audit history","Executive dashboards","Governance records","Board appointments","Ownership records","Company documents","Personnel records","Onboarding workflows","Performance reviews","Department objectives","Operational tasks","Team performance","Own profile","Assigned tasks","Internal submissions","Read-only records","Access review visibility"];

  let state = load();
  let activeTab = "overview";
  let query = "";
  let filter = "All";
  let modal = null;
  let boundRoot = null;

  function uid(prefix) { return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,7).toUpperCase()}`; }
  function now() { return new Date().toISOString(); }
  function today() { return new Date().toISOString().slice(0,10); }
  function esc(v) { return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function date(v) { if (!v) return "Not set"; const d=new Date(`${v}`.length===10?`${v}T00:00:00`:v); return Number.isNaN(d.getTime())?"Not set":d.toLocaleDateString(undefined,{day:"2-digit",month:"short",year:"numeric"}); }
  function dateTime(v) { if(!v)return "Not recorded"; const d=new Date(v); return Number.isNaN(d.getTime())?"Not recorded":d.toLocaleString(undefined,{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}); }
  function load() {
    try { const raw=JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}"); return {assignments:Array.isArray(raw.assignments)?raw.assignments:[],events:Array.isArray(raw.events)?raw.events:[],reviews:Array.isArray(raw.reviews)?raw.reviews:[],history:Array.isArray(raw.history)?raw.history:[]}; }
    catch(e) { console.warn("NEMS Security: saved records could not be read.",e); return {assignments:[],events:[],reviews:[],history:[]}; }
  }
  function persist() {
    try { localStorage.setItem(STORAGE_KEY,JSON.stringify(state)); window.dispatchEvent(new CustomEvent("nems:security-updated")); window.dispatchEvent(new CustomEvent("nems:state-change",{detail:{module:"security"}})); }
    catch(e) { console.error("NEMS Security: unable to save records.",e); toast("Could not save this record. Check browser storage availability."); throw e; }
  }
  function actorId() { return window.NEMSActivity?.getCurrentActor?.() || ""; }
  function actorName() { const id=actorId(); const p=person(id); return p?personName(p):(id||"NEMS Operator"); }
  function log(action,detail,entityType,entityId) {
    const record={id:uid("AUD"),action,detail,entityType:entityType||"Security",entityId:entityId||"",actor:actorName(),actorId:actorId(),at:now()};
    state.history.unshift(record); state.history=state.history.slice(0,500);
    window.NEMSCore?.emit?.("Security & Access",action,detail,{actor:record.actor,actorId:record.actorId,entityType:record.entityType,entityId:record.entityId});
  }
  function toast(message) { if(window.NEMSApp?.toast) window.NEMSApp.toast(message); else { const el=document.getElementById("toast"); if(el){el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600);} } }
  function people() { const list=window.NEMSPeople?.people; return Array.isArray(list)?list.filter(p=>!['inactive','archived','terminated'].includes(String(p.status||'').toLowerCase())):[]; }
  function person(id) { return window.NEMSPeople?.getPersonById?.(id)||people().find(p=>String(p.id)===String(id))||null; }
  function personName(p) { return p?(p.fullName||p.name||[p.firstName,p.middleName,p.lastName].filter(Boolean).join(" ").trim()||p.id):"Unknown person"; }
  function personEmail(p) { return p?.email||p?.workEmail||"No email recorded"; }
  function initials(name) { return String(name||"N").trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase(); }
  function role(id) { return ROLE_DEFINITIONS.find(r=>r.id===id)||null; }
  function assignmentFor(personId) { return state.assignments.filter(a=>a.personId===personId&&a.status==="Active"); }
  function statusClass(v) { return String(v||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
  function badge(value) { return `<span class="sa-badge ${statusClass(value)}">${esc(value)}</span>`; }
  function icon(name) { return `<img src="${ICON(name)}" alt="" aria-hidden="true">`; }
  function metric(label,value,detail,iconName,tone) { return `<article class="sa-metric"><div class="sa-metric-top"><span>${esc(label)}</span><span class="sa-icon ${tone}">${icon(iconName)}</span></div><strong>${value}</strong><small>${esc(detail)}</small></article>`; }
  function heading(title,description,kicker) { return `<div class="sa-section-heading"><div><div class="section-kicker">${esc(kicker||"SECURITY & ACCESS")}</div><h2>${esc(title)}</h2><p>${esc(description)}</p></div></div>`; }
  function empty(title,description,action,label) { return `<div class="sa-empty"><span>${icon("shield-check")}</span><strong>${esc(title)}</strong><p>${esc(description)}</p>${action?`<button class="button button-primary" data-action="${action}">${esc(label||"Create record")}</button>`:""}</div>`; }
  function tabButton(id,label,iconName) { return `<button class="sa-tab ${activeTab===id?"active":""}" data-tab="${id}">${icon(iconName)}<span>${label}</span></button>`; }
  function headingActions() { return `<div class="heading-actions"><button class="button button-quiet" data-page="dashboard">Back to overview</button><button class="button button-primary" data-action="new-record">${icon("plus")} New record</button></div>`; }
  function render() {
    const content=document.getElementById("page-content"); if(!content)return;
    content.innerHTML=`<div class="sa-page">
      <div class="page-heading sa-heading"><div><div class="eyebrow">NEMS MODULE <span class="eyebrow-line"></span> PROTOTYPE WORKSPACE</div><h1>Security &amp; access</h1><p class="page-subtitle">Identity, access governance, security events and accountability.</p></div>${headingActions()}</div>
      <div class="sa-demo-notice">${icon("info")}<span><strong>Prototype environment.</strong> Records are stored in this browser only. Role definitions and access assignments are demonstrative and do not enforce application permissions or authenticate users.</span></div>
      <div class="sa-tabs" role="tablist" aria-label="Security and access sections">${tabButton("overview","Overview","layout-dashboard")}${tabButton("identities","Identities","users")}${tabButton("roles","Roles & permissions","shield-check")}${tabButton("events","Security events","activity")}${tabButton("reviews","Access reviews","clipboard-check")}${tabButton("history","Audit history","history")}</div>
      <div class="sa-content">${renderTab()}</div>
      <div class="sa-footer"><span><strong>NETTOON</strong> Security &amp; Access</span><span>Local prototype data · v${VERSION}</span></div>
    </div>`;
    bind(content);
    if(modal) renderModal();
  }
  function renderTab() {
    if(activeTab==="identities")return renderIdentities();
    if(activeTab==="roles")return renderRoles();
    if(activeTab==="events")return renderEvents();
    if(activeTab==="reviews")return renderReviews();
    if(activeTab==="history")return renderHistory();
    return renderOverview();
  }
  function renderOverview() {
    const active=state.assignments.filter(a=>a.status==="Active");
    const privileged=active.filter(a=>["role-system-admin","role-executive"].includes(a.roleId)).length;
    const open=state.events.filter(e=>e.status!=="Closed").length;
    const due=state.reviews.filter(r=>r.status!=="Completed"&&r.dueDate&&r.dueDate<=today()).length;
    const recent=state.events.slice(0,4);
    const assignments=active.slice(0,5);
    return `${`<div class="sa-metrics">${metric("Active access assignments",active.length,"Currently marked active","key-round","red")}${metric("Privileged assignments",privileged,"Administrator and executive roles","shield-alert","gold")}${metric("Open security events",open,"Events not yet closed","alert-triangle","blue")}${metric("Reviews due",due,"Outstanding access reviews","clipboard-check","green")}</div>`}
      <div class="sa-grid-two"><section class="sa-panel">${heading("Access posture","Current access assignments across the personnel directory.","IDENTITY & ACCESS")}${assignments.length?`<div class="sa-list">${assignments.map(a=>{const p=person(a.personId),r=role(a.roleId);return `<article class="sa-access-row"><span class="sa-avatar">${esc(initials(personName(p)))}</span><div class="sa-row-copy"><strong>${esc(personName(p))}</strong><small>${esc(r?.name||"Unknown role")} · ${esc(personEmail(p))}</small></div>${badge(a.status)}</article>`;}).join("")}</div>`:empty("No active access assignments","Grant a demonstrative role assignment to a personnel record to populate this overview.","grant-access","Grant access") }<div class="sa-panel-foot"><button class="text-action" data-tab="identities">View identity directory ${icon("arrow-right")}</button></div></section>
      <section class="sa-panel">${heading("Security activity","Manually recorded security events requiring attention.","EVENT MONITORING")}${recent.length?`<div class="sa-event-list">${recent.map(eventRow).join("")}</div>`:empty("No security events recorded","Record an event such as a suspected account compromise, unusual access or policy exception.","new-event","Record security event")}<div class="sa-panel-foot"><button class="text-action" data-tab="events">View all events ${icon("arrow-right")}</button></div></section></div>
      <div class="sa-grid-two"><section class="sa-panel">${heading("Role catalogue","Standard role templates available for demonstration assignments.","ACCESS GOVERNANCE")}<div class="sa-role-mini">${ROLE_DEFINITIONS.slice(0,4).map(r=>`<div><span class="sa-role-symbol">${icon("shield")}</span><span><strong>${esc(r.name)}</strong><small>${esc(r.level)} · ${r.permissions.length} illustrative permissions</small></span></div>`).join("")}</div><div class="sa-panel-foot"><button class="text-action" data-tab="roles">Explore roles &amp; permissions ${icon("arrow-right")}</button></div></section>
      <section class="sa-panel">${heading("Access reviews","Periodic checks of assigned access and role appropriateness.","ACCOUNTABILITY")}<div class="sa-review-summary"><strong>${state.reviews.filter(r=>r.status!=="Completed").length}</strong><span>open review records</span><button class="button button-outline" data-action="new-review">Create review</button></div><p class="sa-help">A production access review should be assigned to an authorized reviewer and retain evidence of the decision.</p><div class="sa-panel-foot"><button class="text-action" data-tab="reviews">Open review register ${icon("arrow-right")}</button></div></section></div>`;
  }
  function renderIdentities() {
    const list=people().filter(p=>{const q=query.toLowerCase();return !q||[personName(p),p.id,p.email,p.title,p.department].join(" ").toLowerCase().includes(q);});
    return `${heading("Identity directory","Personnel records linked to their demonstrative access assignments.","IDENTITY MANAGEMENT")}<div class="sa-toolbar"><label class="sa-search">${icon("search")}<input id="sa-search" type="search" placeholder="Search people, personnel ID or email" value="${esc(query)}"></label><span class="sa-result-count">${list.length} personnel records</span><button class="button button-primary" data-action="grant-access">${icon("plus")} Grant access</button></div>
    ${list.length?`<div class="sa-identity-grid">${list.map(p=>{const assignments=assignmentFor(p.id);return `<article class="sa-identity-card"><div class="sa-identity-top"><span class="sa-avatar large">${esc(initials(personName(p)))}</span><div><strong>${esc(personName(p))}</strong><small>${esc(p.id||"No personnel ID")} · ${esc(p.title||"Role not specified")}</small></div>${badge(assignments.length?"Access assigned":"No access")}</div><div class="sa-identity-meta"><span>${icon("mail")} ${esc(personEmail(p))}</span><span>${icon("building-2")} ${esc(p.department||"Department not assigned")}</span></div><div class="sa-assignment-list">${assignments.length?assignments.map(a=>`<div><span>${esc(role(a.roleId)?.name||"Unknown role")}</span>${badge(a.status)}<button class="sa-small-action" data-action="revoke" data-id="${esc(a.id)}">Revoke</button></div>`).join(""):`<span class="sa-no-assignment">No active role assignment</span>`}</div><div class="sa-card-foot"><span>${assignments.length} active assignment${assignments.length===1?"":"s"}</span><button class="text-action" data-action="grant-person" data-person="${esc(p.id)}">Assign role ${icon("arrow-right")}</button></div></article>`;}).join("")}</div>`:empty("No personnel records found","People & HR does not currently expose any matching personnel records.")}`;
  }
  function renderRoles() {
    return `${heading("Roles & permissions","Illustrative role templates and permission scopes. These definitions are not enforced by the prototype.","ACCESS GOVERNANCE")}<div class="sa-role-grid">${ROLE_DEFINITIONS.map(r=>`<article class="sa-role-card"><div class="sa-role-head"><span class="sa-role-symbol">${icon("shield-check")}</span>${badge(r.level)}</div><h3>${esc(r.name)}</h3><p>${esc(r.description)}</p><div class="sa-permission-label">ILLUSTRATIVE PERMISSION SCOPE</div><ul>${r.permissions.map(p=>`<li>${icon("check")} ${esc(p)}</li>`).join("")}</ul><div class="sa-role-foot"><span>${r.permissions.length} permission areas</span><button class="text-action" data-action="role-assign" data-role="${esc(r.id)}">Assign role ${icon("arrow-right")}</button></div></article>`).join("")}</div><section class="sa-panel sa-permission-panel">${heading("Permission reference","A comparison of the permission areas represented by each built-in role.","ROLE MATRIX")}<div class="sa-table-wrap"><table class="sa-table"><thead><tr><th>Permission area</th>${ROLE_DEFINITIONS.map(r=>`<th>${esc(r.name)}</th>`).join("")}</tr></thead><tbody>${PERMISSION_CATALOG.map(permission=>`<tr><td>${esc(permission)}</td>${ROLE_DEFINITIONS.map(r=>`<td>${r.permissions.includes(permission)?`<span class="sa-matrix-yes">${icon("check")}</span>`:`<span class="sa-matrix-no">—</span>`}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
  }
  function eventRow(e) { return `<article class="sa-event-row"><span class="sa-event-severity ${statusClass(e.severity)}">${icon(e.severity==="Critical"?"shield-alert":e.severity==="High"?"alert-triangle":"info")}</span><div class="sa-row-copy"><strong>${esc(e.title)}</strong><small>${esc(e.category)} · ${esc(e.reference||"No reference")} · ${dateTime(e.createdAt)}</small></div>${badge(e.severity)}${badge(e.status)}${e.status!=="Closed"?`<button class="sa-small-action" data-action="close-event" data-id="${esc(e.id)}">Close</button>`:""}</article>`; }
  function renderEvents() {
    let list=state.events.filter(e=>{const q=query.toLowerCase();const match=!q||[e.title,e.description,e.category,e.reference].join(" ").toLowerCase().includes(q);return match&&(filter==="All"||e.status===filter||e.severity===filter);});
    return `${heading("Security event register","Record and track reported security concerns, incidents and policy exceptions.","SECURITY MONITORING")}<div class="sa-toolbar"><label class="sa-search">${icon("search")}<input id="sa-search" type="search" placeholder="Search events" value="${esc(query)}"></label><select id="sa-filter"><option ${filter==="All"?"selected":""}>All</option><option ${filter==="Open"?"selected":""}>Open</option><option ${filter==="Investigating"?"selected":""}>Investigating</option><option ${filter==="Closed"?"selected":""}>Closed</option><option ${filter==="Critical"?"selected":""}>Critical</option><option ${filter==="High"?"selected":""}>High</option></select><button class="button button-primary" data-action="new-event">${icon("plus")} Record event</button></div>${list.length?`<div class="sa-panel sa-event-register">${list.map(eventRow).join("")}</div>`:empty("No matching security events","Events recorded in this workspace will appear here.","new-event","Record security event")}`;
  }
  function renderReviews() {
    const list=state.reviews.filter(r=>{const p=person(r.personId);const q=query.toLowerCase();return !q||[r.title,r.reviewer,r.notes,personName(p)].join(" ").toLowerCase().includes(q);});
    return `${heading("Access review register","Periodic confirmation that access remains appropriate for a person's responsibilities.","ACCESS CERTIFICATION")}<div class="sa-toolbar"><label class="sa-search">${icon("search")}<input id="sa-search" type="search" placeholder="Search reviews or personnel" value="${esc(query)}"></label><span class="sa-result-count">${list.length} review records</span><button class="button button-primary" data-action="new-review">${icon("plus")} New review</button></div>${list.length?`<div class="sa-review-grid">${list.map(r=>{const p=person(r.personId);return `<article class="sa-review-card"><div class="sa-review-top"><span class="sa-kicker">${esc(r.type)}</span>${badge(r.status)}</div><h3>${esc(r.title)}</h3><div class="sa-review-person"><span class="sa-avatar">${esc(initials(personName(p)))}</span><span><strong>${esc(personName(p))}</strong><small>${esc(p?.id||r.personId||"No personnel link")}</small></span></div><div class="sa-review-details"><span>Reviewer <strong>${esc(r.reviewer||"Not assigned")}</strong></span><span>Due <strong>${date(r.dueDate)}</strong></span></div>${r.notes?`<p>${esc(r.notes)}</p>`:""}<div class="sa-review-actions">${r.status!=="Completed"?`<button class="button button-outline" data-action="complete-review" data-id="${esc(r.id)}">Mark completed</button>`:`<span class="sa-completed-note">${icon("check-circle")} Completed ${date(r.completedAt)}</span>`}</div></article>`;}).join("")}</div>`:empty("No access reviews yet","Create a review record to document a periodic access certification.","new-review","Create access review")}`;
  }
  function renderHistory() {
    return `${heading("Audit history","A local record of changes made within this prototype module.","ACCOUNTABILITY & TRACEABILITY")}<div class="sa-demo-notice compact">${icon("info")}<span>This is an application-level demonstration log, not a tamper-proof audit trail. Browser storage can be edited or cleared by the user.</span></div>${state.history.length?`<div class="sa-panel sa-history">${state.history.map(h=>`<article class="sa-history-row"><span class="sa-history-icon">${icon("file-clock")}</span><div><strong>${esc(h.action)}</strong><p>${esc(h.detail)}</p><small>${esc(h.actor)} · ${dateTime(h.at)} · ${esc(h.entityType||"Security")}</small></div><span class="sa-history-id">${esc(h.entityId||h.id)}</span></article>`).join("")}</div>`:empty("No audit activity yet","Changes to access assignments, events and reviews will be recorded here.")}`;
  }
  function bind(root) {
    if(boundRoot===root)return; boundRoot=root;
    root.addEventListener("click",event=>{
      const tab=event.target.closest("[data-tab]"); if(tab){setTab(tab.dataset.tab);return;}
      const action=event.target.closest("[data-action]"); if(action){handleAction(action.dataset.action,action.dataset);return;}
      if(event.target.closest("[data-page='dashboard']"))return;
    });
    root.addEventListener("input",event=>{if(event.target.id==="sa-search"){query=event.target.value;const pos=event.target.selectionStart;render();const input=root.querySelector("#sa-search");if(input){input.focus();input.setSelectionRange(pos,pos);}}});
    root.addEventListener("change",event=>{if(event.target.id==="sa-filter"){filter=event.target.value;render();}});
  }
  function setTab(tab) { if(!TABS.includes(tab))return; activeTab=tab;query="";filter="All";render(); }
  function handleAction(action,data) {
    if(action==="new-record"){openModal(activeTab==="events"?"event":activeTab==="reviews"?"review":"assignment");return;}
    if(action==="grant-access"){openModal("assignment");return;}
    if(action==="grant-person"){openModal("assignment",{personId:data.person});return;}
    if(action==="role-assign"){openModal("assignment",{roleId:data.role});return;}
    if(action==="new-event"){openModal("event");return;}
    if(action==="new-review"){openModal("review");return;}
    if(action==="revoke"){const a=state.assignments.find(x=>x.id===data.id);if(a&&a.status==="Active"&&confirm("Revoke this demonstrative access assignment?")){a.status="Revoked";a.revokedAt=now();log("Access assignment revoked",`${personName(person(a.personId))} · ${role(a.roleId)?.name||"Unknown role"}`,"Access assignment",a.id);persist();render();toast("Access assignment marked as revoked.");}return;}
    if(action==="close-event"){const e=state.events.find(x=>x.id===data.id);if(e&&e.status!=="Closed"){e.status="Closed";e.closedAt=now();log("Security event closed",e.title,"Security event",e.id);persist();render();toast("Security event marked as closed.");}return;}
    if(action==="complete-review"){const r=state.reviews.find(x=>x.id===data.id);if(r&&r.status!=="Completed"){r.status="Completed";r.completedAt=now();log("Access review completed",r.title,"Access review",r.id);persist();render();toast("Access review marked as completed.");}}
  }
  function selectOptions(items,selected,placeholder) { return `<option value="">${esc(placeholder||"Select")}</option>${items.map(x=>`<option value="${esc(x.value)}" ${x.value===selected?"selected":""}>${esc(x.label)}</option>`).join("")}`; }
  function openModal(type,preset={}) { modal={type,preset};renderModal(); }
  function closeModal(){document.querySelector(".sa-modal-backdrop")?.remove();modal=null;}
  function renderModal() {
    if(!modal)return;
    document.querySelector(".sa-modal-backdrop")?.remove();
    const type=modal.type, p=modal.preset||{};
    let title="",desc="",fields="";
    const peopleOptions=people().map(person=>({value:person.id,label:`${personName(person)} · ${person.id}`}));
    if(type==="assignment"){
      title="Grant role assignment";desc="Create a local demonstration record linking a personnel identity to a role.";
      fields=`<label class="sa-field"><span>Personnel identity *</span><select name="personId" required>${selectOptions(peopleOptions,p.personId,"Select personnel")}</select></label><label class="sa-field"><span>Role *</span><select name="roleId" required>${selectOptions(ROLE_DEFINITIONS.map(r=>({value:r.id,label:r.name})),p.roleId,"Select role")}</select></label><label class="sa-field"><span>Assignment start date *</span><input type="date" name="startDate" value="${today()}" required></label><label class="sa-field"><span>Review / expiry date</span><input type="date" name="reviewDate"></label><label class="sa-field full"><span>Business justification *</span><textarea name="justification" rows="3" required placeholder="Explain why this access is required and what responsibilities it supports."></textarea></label>`;
    } else if(type==="event"){
      title="Record security event";desc="Document a reported event for follow-up. Events are entered manually in this prototype.";
      fields=`<label class="sa-field full"><span>Event title *</span><input name="title" required maxlength="120" placeholder="e.g. Suspected unauthorized account access"></label><label class="sa-field"><span>Category *</span><select name="category" required>${selectOptions(["Account security","Access control","Data handling","Policy exception","Device security","Other"].map(x=>({value:x,label:x})),"","Select category")}</select></label><label class="sa-field"><span>Severity *</span><select name="severity" required>${selectOptions(["Low","Medium","High","Critical"].map(x=>({value:x,label:x})),"Medium")}</select></label><label class="sa-field"><span>Status</span><select name="status">${selectOptions(["Open","Investigating"].map(x=>({value:x,label:x})),"Open")}</select></label><label class="sa-field"><span>Reference (optional)</span><input name="reference" maxlength="80" placeholder="Ticket or incident reference"></label><label class="sa-field full"><span>Description *</span><textarea name="description" rows="4" required placeholder="Describe what was reported, when it occurred and the known impact."></textarea></label>`;
    } else {
      title="Create access review";desc="Schedule a documented review of a personnel member's access.";
      fields=`<label class="sa-field"><span>Personnel identity *</span><select name="personId" required>${selectOptions(peopleOptions,p.personId,"Select personnel")}</select></label><label class="sa-field"><span>Review type *</span><select name="type">${selectOptions(["Periodic access review","Role change review","Offboarding review","Privileged access review"].map(x=>({value:x,label:x})),"Periodic access review")}</select></label><label class="sa-field"><span>Review title *</span><input name="title" required maxlength="120" placeholder="e.g. Q4 access certification"></label><label class="sa-field"><span>Reviewer</span><input name="reviewer" maxlength="100" placeholder="Reviewer name"></label><label class="sa-field"><span>Due date *</span><input type="date" name="dueDate" min="${today()}" required></label><label class="sa-field full"><span>Scope / notes</span><textarea name="notes" rows="3" placeholder="Specify roles, systems or access to be reviewed."></textarea></label>`;
    }
    const backdrop=document.createElement("div");backdrop.className="sa-modal-backdrop";backdrop.innerHTML=`<section class="sa-modal" role="dialog" aria-modal="true" aria-labelledby="sa-modal-title"><header><div><div class="section-kicker">SECURITY &amp; ACCESS</div><h2 id="sa-modal-title">${title}</h2><p>${desc}</p></div><button type="button" class="sa-close" data-modal-close aria-label="Close">${icon("x")}</button></header><form id="sa-record-form"><div class="sa-form-grid">${fields}</div><footer><button type="button" class="button button-quiet" data-modal-close>Cancel</button><button type="submit" class="button button-primary">Save record</button></footer></form></section>`;
    backdrop.addEventListener("click",e=>{if(e.target===backdrop||e.target.closest("[data-modal-close]"))closeModal();});
    backdrop.querySelector("form").addEventListener("submit",submitModal);
    document.body.appendChild(backdrop);
    backdrop.querySelector("input,select,textarea")?.focus();
  }
  function submitModal(event) {
    event.preventDefault();const form=event.currentTarget;const data=Object.fromEntries(new FormData(form).entries());
    if(modal.type==="assignment"){
      const p=person(data.personId),r=role(data.roleId);if(!p||!r){toast("Select a valid personnel identity and role.");return;}
      const duplicate=state.assignments.some(a=>a.personId===data.personId&&a.roleId===data.roleId&&a.status==="Active");if(duplicate){toast("This person already has this active role assignment.");return;}
      const a={id:uid("ACC"),personId:data.personId,roleId:data.roleId,status:"Active",startDate:data.startDate,reviewDate:data.reviewDate||"",justification:data.justification,createdAt:now(),createdBy:actorId()};state.assignments.unshift(a);log("Access assignment created",`${personName(p)} assigned ${r.name}`,"Access assignment",a.id);
    } else if(modal.type==="event"){
      const e={id:uid("SEC"),...data,status:data.status||"Open",createdAt:now(),createdBy:actorId()};state.events.unshift(e);log("Security event recorded",`${e.title} · ${e.severity} severity`,"Security event",e.id);
    } else {
      const p=person(data.personId);if(!p){toast("Select a valid personnel identity.");return;}
      const r={id:uid("REV"),...data,status:"Pending",createdAt:now(),createdBy:actorId()};state.reviews.unshift(r);log("Access review created",`${r.title} · ${personName(p)}`,"Access review",r.id);
    }
    persist();closeModal();render();toast("Security record saved.");
  }
  function refresh(){state=load();render();}
  window.NEMSSecurity={version:VERSION,render,refresh,getAssignments:()=>state.assignments.map(x=>({...x})),getEvents:()=>state.events.map(x=>({...x})),getReviews:()=>state.reviews.map(x=>({...x})),getHistory:()=>state.history.map(x=>({...x})),getRoles:()=>ROLE_DEFINITIONS.map(x=>({...x,permissions:[...x.permissions]}))};
  window.addEventListener("storage",event=>{if(event.key===STORAGE_KEY)refresh();});
})();
