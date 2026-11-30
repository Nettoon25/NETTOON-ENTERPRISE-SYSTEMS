/*
 * NETTOON Enterprise Management System
 * System Administration module v1.0.0
 * Browser-local administrative workspace. This is not a server control plane.
 */
(function () {
  "use strict";
  if (window.NEMSAdmin) return;

  const VERSION = "1.0.0";
  const STORAGE_KEY = "nems-system-administration-v1";
  const PREF_KEY = "nems-prototype-preferences-v1";
  const ICON = name => `https://api.iconify.design/lucide/${name}.svg?color=%238b929e`;
  const MODULES = [
    ["people", "People & HR", "users", "js/people.js", "Personnel directory and workforce records"],
    ["governance", "Governance", "landmark", "js/governance.js", "Board, ownership and governance records"],
    ["documents", "Document repository", "folder-open", "js/documents.js", "Controlled company documents"],
    ["workflows", "Forms & workflows", "git-branch", "js/workflows.js", "Requests, submissions and approvals"],
    ["performance", "Performance & operations", "chart-no-axes-combined", "js/performance.js", "Objectives, operations and reviews"],
    ["security", "Security & access", "shield-check", "js/security.js", "Identity and access governance"],
    ["knowledge", "Company knowledge", "book-open", "js/knowledge.js", "Policies and institutional knowledge"],
    ["admin", "System administration", "settings", "js/admin.js", "Workspace configuration and system health"]
  ];
  const DEFAULTS = {workspaceName:"NETTOON Enterprise Management System", organization:"NETTOON TECHNOLOGIES", environment:"Prototype", timezone:"Africa/Nairobi", dateFormat:"DD MMM YYYY", defaultLanding:"dashboard", maintenanceNotice:false, sessionNotice:"", updatedAt:null};
  const TABS = ["overview", "configuration", "health", "data", "audit"];
  let tab = "overview";
  let config = load();
  let dialogOpen = false;

  function esc(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function uid() { return `ADM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,7).toUpperCase()}`; }
  function stamp() { return new Date().toISOString(); }
  function fmt(value) { return value ? new Date(value).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"}) : "Not recorded"; }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {settings:{...DEFAULTS,...(raw.settings||{})}, audit:Array.isArray(raw.audit)?raw.audit:[]};
    } catch (error) { console.warn("NEMS Admin: configuration could not be read.",error); return {settings:{...DEFAULTS},audit:[]}; }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY,JSON.stringify(config)); window.dispatchEvent(new CustomEvent("nems:admin-updated")); }
    catch (error) { notify("Unable to save administration settings. Browser storage may be unavailable."); throw error; }
  }
  function notify(message) { window.NEMSApp?.toast?.(message); }
  function record(action, detail) {
    config.audit.unshift({id:uid(),action,detail,actor:window.NEMSActivity?.getCurrentActor?.() || "NEMS Operator",at:stamp()});
    config.audit=config.audit.slice(0,250); save();
    window.NEMSCore?.emit?.("System administration",action,detail,{entityType:"administration",entityId:"workspace"});
  }
  function icon(name) { return `<img src="${ICON(name)}" alt="" aria-hidden="true">`; }
  function metric(label,value,detail,name,tone="") { return `<article class="ad-metric"><div class="ad-metric-top"><span>${esc(label)}</span><span class="ad-icon ${tone}">${icon(name)}</span></div><strong>${value}</strong><small>${esc(detail)}</small></article>`; }
  function badge(text,kind="neutral") { return `<span class="ad-badge ${kind}">${esc(text)}</span>`; }
  function heading(title,description) { return `<div class="ad-section-heading"><div><span class="section-kicker">SYSTEM ADMINISTRATION</span><h2>${esc(title)}</h2><p>${esc(description)}</p></div></div>`; }
  function localStorageUsage() {
    let bytes=0, keys=0;
    try { for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);const value=localStorage.getItem(key)||"";bytes+=(key.length+value.length)*2;keys++;} } catch (_) {}
    return {bytes,keys};
  }
  function prettyBytes(bytes) { if(bytes<1024)return `${bytes} B`; if(bytes<1048576)return `${(bytes/1024).toFixed(1)} KB`; return `${(bytes/1048576).toFixed(2)} MB`; }
  function moduleStatus(module) {
    const loaded = module[0]==="admin" ? !!window.NEMSAdmin : module[0]==="people" ? !!window.NEMSPeople : module[0]==="governance" ? !!window.NEMS_Governance : module[0]==="documents" ? !!window.NEMS_Documents : module[0]==="workflows" ? !!window.NEMSWorkflows : module[0]==="performance" ? !!window.NEMSPerformance : module[0]==="security" ? !!window.NEMSSecurity : module[0]==="knowledge" ? !!window.NEMSKnowledge : false;
    return loaded;
  }
  function overview() {
    const usage=localStorageUsage(), ready=MODULES.filter(moduleStatus).length;
    return `${heading("Administrative overview","Workspace configuration, module availability and local system diagnostics.")}
      <div class="ad-metrics">${metric("Modules detected",`${ready}/${MODULES.length}`,"NEMS module scripts initialized","blocks","blue")}${metric("Storage keys",usage.keys,"Browser-local storage entries","database","violet")}${metric("Storage footprint",prettyBytes(usage.bytes),"Approximate local storage usage","hard-drive","green")}${metric("Admin events",config.audit.length,"Recorded configuration actions","history","amber")}</div>
      <div class="ad-grid-two"><section class="ad-panel"><div class="ad-panel-head"><div><h3>Workspace profile</h3><p>Current administrative configuration</p></div><button class="button button-quiet" data-ad-action="edit-settings">Edit settings</button></div><dl class="ad-details"><div><dt>Workspace</dt><dd>${esc(config.settings.workspaceName)}</dd></div><div><dt>Organization</dt><dd>${esc(config.settings.organization)}</dd></div><div><dt>Environment</dt><dd>${badge(config.settings.environment, "blue")}</dd></div><div><dt>Timezone</dt><dd>${esc(config.settings.timezone)}</dd></div><div><dt>Last updated</dt><dd>${fmt(config.settings.updatedAt)}</dd></div></dl></section>
      <section class="ad-panel"><div class="ad-panel-head"><div><h3>Administrative attention</h3><p>Items to review before production deployment</p></div>${badge("Prototype","amber")}</div><ul class="ad-check-list"><li>${icon("alert-triangle")} <span><strong>Authentication not configured</strong><small>No server-side sign-in or session enforcement.</small></span></li><li>${icon("shield-alert")} <span><strong>Permissions are not enforced</strong><small>Role definitions in prototype modules are demonstrative.</small></span></li><li>${icon("database")} <span><strong>Data is browser-local</strong><small>Records are not shared across users or devices.</small></span></li></ul></section></div>
      <section class="ad-panel"><div class="ad-panel-head"><div><h3>Module availability</h3><p>Client-side initialization status in this browser</p></div><button class="button button-outline" data-ad-tab="health">View diagnostics</button></div>${moduleTable()}</section>`;
  }
  function moduleTable() { return `<div class="ad-table-wrap"><table class="ad-table"><thead><tr><th>Module</th><th>Description</th><th>Client status</th></tr></thead><tbody>${MODULES.map(m=>`<tr><td><span class="ad-module-name">${icon(m[2])}<strong>${esc(m[1])}</strong></span></td><td>${esc(m[4])}</td><td>${moduleStatus(m)?badge("Initialized","green"):badge("Not detected","amber")}</td></tr>`).join("")}</tbody></table></div>`; }
  function configuration() {
    const s=config.settings;
    return `${heading("Workspace configuration","Manage the descriptive settings and preferences stored by this browser prototype.")}
      <form class="ad-panel ad-settings-form" id="ad-settings-form"><div class="ad-panel-head"><div><h3>Organization profile</h3><p>Workspace identity and regional preferences</p></div>${badge("Local settings","blue")}</div><div class="ad-form-grid">
      <label class="ad-field full"><span>Workspace name</span><input name="workspaceName" maxlength="100" required value="${esc(s.workspaceName)}"></label>
      <label class="ad-field"><span>Organization</span><input name="organization" maxlength="100" required value="${esc(s.organization)}"></label>
      <label class="ad-field"><span>Environment label</span><select name="environment">${["Prototype","Development","Staging","Production"].map(x=>`<option ${s.environment===x?"selected":""}>${x}</option>`).join("")}</select></label>
      <label class="ad-field"><span>Timezone</span><select name="timezone">${["Africa/Nairobi","UTC","Europe/London","Africa/Johannesburg","America/New_York"].map(x=>`<option value="${x}" ${s.timezone===x?"selected":""}>${x}</option>`).join("")}</select></label>
      <label class="ad-field"><span>Date display format</span><select name="dateFormat">${["DD MMM YYYY","YYYY-MM-DD","MM/DD/YYYY"].map(x=>`<option ${s.dateFormat===x?"selected":""}>${x}</option>`).join("")}</select></label>
      <label class="ad-field"><span>Default landing workspace</span><select name="defaultLanding">${`<option value="dashboard" ${s.defaultLanding==="dashboard"?"selected":""}>Executive overview</option>`}${MODULES.map(m=>`<option value="${m[0]}" ${s.defaultLanding===m[0]?"selected":""}>${esc(m[1])}</option>`).join("")}</select><small>Saved as a preference only; current startup routing remains unchanged.</small></label>
      <label class="ad-field full"><span class="ad-switch-row"><input type="checkbox" name="maintenanceNotice" ${s.maintenanceNotice?"checked":""}><span><strong>Show maintenance notice</strong><small>Display an administrative notice within this prototype workspace.</small></span></span></label>
      <label class="ad-field full"><span>Administrative notice</span><textarea name="sessionNotice" rows="3" maxlength="500" placeholder="Optional notice for prototype operators">${esc(s.sessionNotice)}</textarea></label>
      </div><footer class="ad-form-footer"><span>Changes are saved in this browser only.</span><button class="button button-primary" type="submit">Save configuration</button></footer></form>
      <section class="ad-panel"><div class="ad-panel-head"><div><h3>Appearance</h3><p>Theme preference is managed by the NEMS global theme service.</p></div></div><div class="ad-appearance"><span>Current theme: <strong>${document.body.classList.contains("dark")?"Dark":"Light"}</strong></span><button class="button button-outline" type="button" data-ad-action="toggle-theme">Switch theme</button></div></section>`;
  }
  function health() {
    const usage=localStorageUsage();
    const checks=[
      ["JavaScript runtime",typeof window==="object","Browser runtime available"],
      ["Local storage",(()=>{try{const k="nems-admin-check";localStorage.setItem(k,"1");localStorage.removeItem(k);return true;}catch(_){return false;}})(),"Read/write test"],
      ["People & HR",!!window.NEMSPeople,"Personnel module API"],
      ["Governance",!!window.NEMS_Governance,"Governance module API"],
      ["Documents",!!window.NEMS_Documents,"Document module API"],
      ["Forms & workflows",!!window.NEMSWorkflows,"Workflow module API"],
      ["Performance & operations",!!window.NEMSPerformance,"Performance module API"],
      ["Security & access",!!window.NEMSSecurity,"Security module API"],
      ["Company knowledge",!!window.NEMSKnowledge,"Knowledge module API"],
      ["Activity service",!!window.NEMSActivity,"Activity integration API"],
      ["Organization integration",!!window.NEMSCore,"Shared organizational service"]
    ];
    return `${heading("System health","Client-side diagnostics for the current browser session. These checks do not test remote infrastructure.")}
      <div class="ad-health-summary"><span class="ad-health-pulse"></span><div><strong>Browser diagnostics completed</strong><small>${checks.filter(c=>c[1]).length} of ${checks.length} checks passed · ${new Date().toLocaleString()}</small></div><button class="button button-outline" data-ad-action="refresh-health">Run again</button></div>
      <section class="ad-panel"><div class="ad-panel-head"><div><h3>Service checks</h3><p>Module APIs and browser capabilities</p></div></div><div class="ad-check-rows">${checks.map(c=>`<div class="ad-check-row"><span class="ad-check-state ${c[1]?"ok":"warn"}">${icon(c[1]?"check-circle":"alert-circle")}</span><span><strong>${esc(c[0])}</strong><small>${esc(c[2])}</small></span>${badge(c[1]?"Available":"Unavailable",c[1]?"green":"amber")}</div>`).join("")}</div></section>
      <div class="ad-grid-two"><section class="ad-panel"><h3>Browser environment</h3><dl class="ad-details"><div><dt>Browser</dt><dd>${esc(navigator.userAgent.slice(0,105))}</dd></div><div><dt>Language</dt><dd>${esc(navigator.language||"Unknown")}</dd></div><div><dt>Platform</dt><dd>${esc(navigator.platform||"Unknown")}</dd></div><div><dt>Online status</dt><dd>${navigator.onLine?badge("Online","green"):badge("Offline","amber")}</dd></div></dl></section><section class="ad-panel"><h3>Local storage diagnostics</h3><dl class="ad-details"><div><dt>Approximate usage</dt><dd>${prettyBytes(usage.bytes)}</dd></div><div><dt>Storage keys</dt><dd>${usage.keys}</dd></div><div><dt>Persistent browser storage</dt><dd>${navigator.storage?.persisted?"API available":"Not confirmed"}</dd></div><div><dt>Quota estimate</dt><dd>${navigator.storage?.estimate?"Available":"Unsupported"}</dd></div></dl></section></div>`;
  }
  function data() {
    const keys=[]; try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);keys.push({key:k,size:(k.length+(localStorage.getItem(k)||"").length)*2});}}catch(_){}
    keys.sort((a,b)=>b.size-a.size);
    return `${heading("Data management","Export a backup of this browser's NEMS local data or inspect storage usage. No data is transmitted.")}
      <div class="ad-grid-two"><section class="ad-panel"><div class="ad-data-icon">${icon("download")}</div><h3>Export workspace backup</h3><p>Download the localStorage records currently available to this browser as a JSON file. The backup may contain personal or confidential information.</p><button class="button button-primary" data-ad-action="export">Export JSON backup</button></section><section class="ad-panel"><div class="ad-data-icon">${icon("file-check")}</div><h3>Backup guidance</h3><p>Store exported files securely. This export is a browser snapshot, not a database backup or disaster-recovery solution.</p><ul class="ad-bullet-list"><li>Keep backups in access-controlled storage.</li><li>Do not share files containing personnel records.</li><li>Test restore procedures before relying on backups.</li></ul></section></div>
      <section class="ad-panel"><div class="ad-panel-head"><div><h3>Browser storage inventory</h3><p>${keys.length} keys found · approximate sizes</p></div><button class="button button-outline" data-ad-action="refresh-health">Refresh</button></div><div class="ad-table-wrap"><table class="ad-table"><thead><tr><th>Storage key</th><th>Approx. size</th><th>Category</th></tr></thead><tbody>${keys.map(x=>`<tr><td><code>${esc(x.key)}</code></td><td>${prettyBytes(x.size)}</td><td>${esc(category(x.key))}</td></tr>`).join("")||`<tr><td colspan="3">No local storage entries found.</td></tr>`}</tbody></table></div><p class="ad-footnote">System Administration does not provide a destructive “clear all data” action. Individual modules own their records and retention rules.</p></section>`;
  }
  function category(key) { if(key.includes("people"))return "People & HR"; if(key.includes("governance"))return "Governance"; if(key.includes("document"))return "Documents"; if(key.includes("workflow"))return "Workflows"; if(key.includes("performance"))return "Performance"; if(key.includes("security"))return "Security"; if(key.includes("knowledge"))return "Knowledge"; if(key.includes("admin"))return "Administration"; if(key.includes("theme")||key.includes("preference"))return "Preferences"; return "Other / shared"; }
  function audit() {
    return `${heading("Administrative history","A local record of configuration changes and administrative actions performed through this module.")}
      <section class="ad-panel"><div class="ad-panel-head"><div><h3>Administration activity</h3><p>${config.audit.length} recorded events</p></div><button class="button button-outline" data-ad-action="export-audit">Export history</button></div>${config.audit.length?`<div class="ad-timeline">${config.audit.map(x=>`<article class="ad-timeline-item"><span class="ad-timeline-dot"></span><div><strong>${esc(x.action)}</strong><p>${esc(x.detail)}</p><small>${esc(x.actor)} · ${fmt(x.at)}</small></div></article>`).join("")}</div>`:`<div class="ad-empty">${icon("history")}<strong>No administrative activity yet</strong><p>Configuration changes made through this module will appear here.</p></div>`}</section><p class="ad-footnote">This history is browser-local and can be modified by a user with access to browser storage. It is not a tamper-resistant audit log.</p>`;
  }
  function render() {
    const root=document.getElementById("page-content"); if(!root)return;
    const tabs=[ ["overview","Overview","layout-dashboard"],["configuration","Configuration","sliders-horizontal"],["health","System health","activity"],["data","Data management","database"],["audit","Admin history","history"] ];
    const views={overview,configuration,health,data,audit};
    root.innerHTML=`<div class="ad-page"><header class="ad-heading"><div><div class="eyebrow">SYSTEM ADMINISTRATION <span class="eyebrow-line"></span> CONTROL WORKSPACE</div><h1>System administration</h1><p class="page-subtitle">Workspace configuration, system health and administrative controls.</p></div><div class="ad-heading-actions"><button class="button button-quiet" data-page="dashboard">${icon("arrow-left")} Back to overview</button><button class="button button-primary" data-ad-action="edit-settings">${icon("settings-2")} Workspace settings</button></div></header>
      ${config.settings.maintenanceNotice&&config.settings.sessionNotice?`<div class="ad-notice">${icon("info")}<span><strong>Administrative notice</strong>${esc(config.settings.sessionNotice)}</span></div>`:""}
      <nav class="ad-tabs" aria-label="System administration sections">${tabs.map(t=>`<button class="ad-tab ${tab===t[0]?"active":""}" data-ad-tab="${t[0]}">${icon(t[2])}<span>${t[1]}</span></button>`).join("")}</nav><div class="ad-content">${views[tab]()}</div></div>`;
    bind(root);
  }
  function bind(root) {
    root.querySelectorAll("[data-ad-tab]").forEach(el=>el.addEventListener("click",()=>{tab=el.dataset.adTab;render();}));
    root.querySelectorAll("[data-ad-action]").forEach(el=>el.addEventListener("click",()=>action(el.dataset.adAction)));
    root.querySelector("#ad-settings-form")?.addEventListener("submit",saveSettings);
  }
  function saveSettings(event) {
    event.preventDefault();const form=event.currentTarget;const fd=new FormData(form);const next={...config.settings};
    ["workspaceName","organization","environment","timezone","dateFormat","defaultLanding","sessionNotice"].forEach(k=>next[k]=String(fd.get(k)||"").trim());
    next.maintenanceNotice=fd.get("maintenanceNotice")==="on";next.updatedAt=stamp();
    if(!next.workspaceName||!next.organization){notify("Workspace name and organization are required.");return;}
    config.settings=next;record("Workspace configuration updated",`${next.workspaceName} · ${next.environment}`);notify("Workspace configuration saved.");render();
  }
  function download(filename,content,type) { const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); }
  function exportAll() { const payload={application:"NETTOON NEMS",type:"browser-local-backup",version:VERSION,exportedAt:stamp(),origin:location.origin,storage:{}};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);payload.storage[k]=localStorage.getItem(k);}download(`nems-local-backup-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(payload,null,2),"application/json");record("Local data backup exported","A browser-local JSON snapshot was downloaded.");notify("Backup exported. Store it securely."); }
  function exportAudit() { download("nems-administration-history.json",JSON.stringify({exportedAt:stamp(),events:config.audit},null,2),"application/json");notify("Administration history exported."); }
  function action(name) {
    if(name==="edit-settings"){tab="configuration";render();document.querySelector("#ad-settings-form input[name='workspaceName']")?.focus();}
    else if(name==="toggle-theme"){window.NEMSTheme?.toggle?.();render();}
    else if(name==="refresh-health"){render();notify("Browser diagnostics refreshed.");}
    else if(name==="export")exportAll();
    else if(name==="export-audit")exportAudit();
  }
  function refresh(){render();}
  window.NEMSAdmin=Object.freeze({version:VERSION,render,refresh,getSettings:()=>({...config.settings}),getAudit:()=>config.audit.map(x=>({...x}))});
})();
