
/* NEMS Executive Overview v0.5.0
   Centralized, read-only company reporting layer.
   Retains the original Executive Overview presentation.
*/
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
  const n = x => String(Number(x)||0).padStart(2,'0');

  const modules = [
    {page:'people',icon:'♙',color:'icon-red',name:'People & HR',description:'Profiles, onboarding, departments and personnel records'},
    {page:'governance',icon:'◇',color:'icon-gold',name:'Governance',description:'Board, ownership, appointments and resolutions'},
    {page:'documents',icon:'▤',color:'icon-blue',name:'Document repository',description:'Policies, contracts, drafts and controlled records'},
    {page:'workflows',icon:'⇄',color:'icon-orange',name:'Forms & workflows',description:'Requests, submissions and approvals'},
    {page:'performance',icon:'⌁',color:'icon-green',name:'Performance & operations',description:'Objectives, KPIs, tasks and reviews'},
    {page:'security',icon:'⬡',color:'icon-violet',name:'Security & access',description:'Accounts, permissions and audit trails'},
    {page:'knowledge',icon:'▧',color:'icon-teal',name:'Company knowledge',description:'Policies, procedures and institutional knowledge'},
    {page:'admin',icon:'⚙',color:'icon-slate',name:'System administration',description:'Configuration, monitoring and system controls'}
  ];

  function dashboardData() {
    const core = window.NEMSCore?.dashboard?.() || {};
    const people = window.NEMSPeople?.getSummary?.() || {};
    const governance = window.NEMSGovernance?.getSummary?.() || {};
    const docs = window.NEMS_Documents?.records || [];
    const activeDocs = docs.filter(x=>!x.deletedAt);
    const sharedDocs = activeDocs.filter(x=>x.sharedWith?.length || x.shared || x.permissions?.length);
    const openDocs = activeDocs.filter(x=>['Pending review','Pending approval','In review','Draft'].includes(x.status));

    return {
      people:people.total ?? core.people ?? 6,
      activePeople:people.active ?? core.activePeople ?? 5,
      onboarding:people.onboarding ?? core.onboarding ?? 1,
      departments:people.departments ?? core.departments ?? 0,
      governance:governance.total ?? core.governance ?? 8,
      openGovernance:governance.open ?? core.openGovernance ?? 0,
      documents:activeDocs.length || core.documents || 146,
      shared:sharedDocs.length || core.shared || 0,
      deleted:docs.filter(x=>x.deletedAt).length || core.deleted || 0,
      pendingActions:core.pendingActions ?? core.pending ?? (openDocs.length + (governance.open ?? core.openGovernance ?? 0) + (people.onboarding ?? core.onboarding ?? 1)),
      activity:core.activity || []
    };
  }

  function activityMarkup(events) {
    const fallback = [
      {module:'People & HR',action:'Personnel register available',detail:'People operations workspace',at:null},
      {module:'Document Repository',action:'Document repository available',detail:'Company records workspace',at:null},
      {module:'Governance',action:'Governance register available',detail:'Company governance workspace',at:null},
      {module:'People & HR',action:'Onboarding pipeline available',detail:'People operations workspace',at:null}
    ];

    const rows = (events.length ? events : fallback).slice(0,6);

    return rows.map(a=>{
      const module = a.module || 'NEMS';
      const icon = module==='People & HR'?'♙':
        module==='Governance'?'◇':
        module==='Document Repository'?'▤':'✓';
      const symbol = module==='People & HR'?'symbol-red':
        module==='Governance'?'symbol-gold':
        module==='Document Repository'?'symbol-blue':'symbol-green';
      const time = a.at ? new Date(a.at).toLocaleString([],{
        month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'
      }) : '—';

      return `<div class="activity-row">
        <div class="activity-symbol ${symbol}">${icon}</div>
        <div class="activity-copy"><strong>${esc(a.action||'Company activity')}</strong><span>${esc(module)} · ${esc(a.detail||'')}</span></div>
        <time>${esc(time)}</time>
      </div>`;
    }).join('');
  }

  function queueMarkup(d) {
    const items = [
      {page:'people',priority:'priority-high',title:'Review staff onboarding',detail:`People & HR · ${d.onboarding} onboarding`},
      {page:'documents',priority:'priority-medium',title:'Review pending documents',detail:`Documents · ${d.documents} active records`},
      {page:'governance',priority:'priority-low',title:'Review governance records',detail:`Governance · ${d.governance} records`}
    ];

    return items.map(item=>`<button class="queue-item" data-page="${item.page}">
      <span class="queue-priority ${item.priority}"></span>
      <span><strong>${esc(item.title)}</strong><small>${esc(item.detail)}</small></span>
      <span class="queue-arrow">→</span>
    </button>`).join('');
  }

  function render() {
    const root = $('#page-content');
    if (!root) return;

    const d = dashboardData();
    const pending = Number(d.pendingActions)||0;

    root.innerHTML = `
      <div class="page-heading">
        <div>
          <div class="eyebrow">COMPANY PULSE <span class="eyebrow-line"></span> EXECUTIVE OVERVIEW</div>
          <h1>Good morning, <em>NETTOON.</em></h1>
          <p class="page-subtitle">A clear view of the people, records and work powering the company.</p>
        </div>
        <div class="heading-actions">
          <button class="button button-quiet" id="export-overview">↓ <span>Export overview</span></button>
        </div>
      </div>

      <div class="metric-grid">
        <article class="metric-card">
          <div class="metric-top"><span>Core workspaces</span><span class="metric-icon icon-red">▦</span></div>
          <div class="metric-value">08</div>
          <div class="metric-foot"><span class="metric-neutral">Company systems</span><span>available modules</span></div>
        </article>
        <article class="metric-card">
          <div class="metric-top"><span>Governance records</span><span class="metric-icon icon-gold">◇</span></div>
          <div class="metric-value">${n(d.governance)}</div>
          <div class="metric-foot"><span class="metric-neutral">Governance register</span><span>appointments &amp; interests</span></div>
        </article>
        <article class="metric-card">
          <div class="metric-top"><span>Company documents</span><span class="metric-icon icon-blue">▤</span></div>
          <div class="metric-value">${n(d.documents)}</div>
          <div class="metric-foot"><span class="metric-neutral">Document repository</span><span>controlled records</span></div>
        </article>
        <article class="metric-card">
          <div class="metric-top"><span>Pending actions</span><span class="metric-icon icon-orange">⇄</span></div>
          <div class="metric-value">${n(pending)}</div>
          <div class="metric-foot"><span class="${pending?'trend-warn':'metric-neutral'}">${pending?'Needs attention':'Up to date'}</span><span>awaiting next step</span></div>
        </article>
      </div>

      <div class="dashboard-grid">
        <section class="panel activity-panel">
          <div class="panel-heading">
            <div><div class="section-kicker">COMPANY ACTIVITY</div><h2>Operational pulse</h2><p>Recent activity across your workspace</p></div>
            <button class="text-action" data-page="workflows">View activity <span>→</span></button>
          </div>
          <div class="activity-list">${activityMarkup(d.activity)}</div>
        </section>

        <section class="panel actions-panel">
          <div class="panel-heading">
            <div><div class="section-kicker">WORK QUEUE</div><h2>Attention required</h2><p>Items waiting for the next step</p></div>
            <span class="count-pill">${n(pending)} OPEN</span>
          </div>
          <div class="queue-list">${queueMarkup(d)}</div>
          <button class="button button-outline full-width" data-page="workflows">Open work queue <span>→</span></button>
        </section>
      </div>

      <section class="module-section">
        <div class="panel-heading module-heading">
          <div><div class="section-kicker">THE NEMS ECOSYSTEM</div><h2>Company systems</h2><p>Navigate the core functions of NETTOON's internal operating environment.</p></div>
          <span class="module-caption">08 MODULES</span>
        </div>
        <div class="module-grid" id="module-grid">
          ${modules.map(m=>`<button class="module-card" data-page="${m.page}">
            <span class="module-icon ${m.color}">${m.icon}</span>
            <span class="module-text"><strong>${m.name}</strong><small>${m.description}</small></span>
            <span class="module-arrow">↗</span>
          </button>`).join('')}
        </div>
      </section>

      <footer class="page-footer">
        <span><b>NETTOON</b> Enterprise Management System</span>
        <span>Internal operating environment <i>•</i> Prototype v0.5.0</span>
      </footer>`;
  }

  function exportOverview() {
    const d = dashboardData();
    const rows = [
      ['NETTOON Enterprise Management System','Executive Overview'],
      ['Generated at',new Date().toISOString()],
      ['Core workspaces',8],
      ['People',d.people],
      ['Active people',d.activePeople],
      ['Onboarding',d.onboarding],
      ['Departments',d.departments],
      ['Governance records',d.governance],
      ['Company documents',d.documents],
      ['Shared documents',d.shared],
      ['Deleted documents',d.deleted],
      ['Pending actions',d.pendingActions]
    ];
    const csv = rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    a.href=url;a.download='nettoon-nems-executive-overview.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    window.NEMSApp?.toast('Executive overview exported.');
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('#export-overview')) exportOverview();
  });

  // Refresh the centralized view when connected modules publish changes.
  const refresh = () => {
    if(!location.hash || location.hash==='#' || location.hash==='#dashboard') render();
  };

  window.addEventListener('nems:event',refresh);
  window.addEventListener('nems:documents-updated',refresh);
  window.addEventListener('nems:people-updated',refresh);
  window.addEventListener('nems:state-change',refresh);
  window.addEventListener('storage',refresh);

  window.NEMSOverview = {render};
})();
