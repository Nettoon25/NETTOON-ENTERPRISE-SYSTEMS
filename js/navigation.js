(function () {
  const nav = document.getElementById('main-nav');
  const crumb = document.getElementById('crumb-current');
  const content = document.getElementById('page-content');
  function showPage(page) {
    const item = window.NEMS_DEMO.modules[page]; if (!item) return;
    document.querySelectorAll('.nav-item[data-page]').forEach(el => el.classList.toggle('active', el.dataset.page === page));
    crumb.textContent = item.title;
    if (page === 'dashboard') {
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      content.innerHTML = window.NEMSDashboard;
      window.NEMSOverview?.render();
    } else if (page === 'governance' && window.NEMS_Governance) {
      if (location.hash !== '#governance') history.replaceState(null, '', '#governance');
      window.NEMS_Governance.render();
    } else if (page === 'documents' && window.NEMS_Documents) {
      if (location.hash !== '#documents') history.replaceState(null, '', '#documents');
      window.NEMS_Documents.render();
    } else if (page === 'people' && window.NEMSPeople) {
      if (location.hash !== '#people') history.replaceState(null, '', '#people');
      window.NEMSPeople.render();
    } else {
      if (location.hash !== `#${page}`) history.replaceState(null, '', `#${page}`);
      content.innerHTML = `<div class="page-heading"><div><div class="eyebrow">NEMS MODULE <span class="eyebrow-line"></span> PROTOTYPE WORKSPACE</div><h1>${item.title}</h1><p class="page-subtitle">${item.description}</p></div><div class="heading-actions"><button class="button button-quiet" data-page="dashboard">← Back to overview</button><button class="button button-primary" id="module-action">＋ <span>New record</span></button></div></div><section class="panel" style="min-height:250px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start"><div class="module-icon icon-red" style="width:42px;height:42px;font-size:20px;margin-bottom:15px">${iconFor(page)}</div><div class="section-kicker">MODULE FOUNDATION</div><h2 style="font:700 20px Manrope;margin:8px 0">This workspace is ready to be developed.</h2><p style="max-width:560px;color:var(--muted);font-size:12px;line-height:1.7">${item.description} We will build this module with its own data model, workflows, permissions and reusable interface components, then connect it to the wider NEMS environment.</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><span class="count-pill">IN DEVELOPMENT</span><span class="count-pill" style="color:#64748b;background:var(--surface-2)">DEMO DATA ONLY</span></div></section><div style="margin-top:16px;color:var(--muted);font-size:10px">Next: define the module's records, user journeys, actions and acceptance criteria.</div>`;
      document.getElementById('module-action')?.addEventListener('click', () => window.NEMSApp.toast('This module will be implemented in a later build phase.'));
    }
    document.getElementById('sidebar').classList.remove('open');
  }
  function iconFor(page) { return ({people:'♙',governance:'◇',documents:'▤',workflows:'⇄',performance:'⌁',security:'⬡',knowledge:'▧',admin:'⚙'})[page] || '▦'; }
  window.NEMSNavigation = { showPage };
  nav.addEventListener('click', e => { const button=e.target.closest('[data-page]');if(button)showPage(button.dataset.page); });
  document.addEventListener('click',e=>{const el=e.target.closest('[data-page]');if(el&&!el.closest('#main-nav'))showPage(el.dataset.page);});
  if (location.hash && window.NEMS_DEMO.modules[location.hash.slice(1)]) showPage(location.hash.slice(1));
})();
