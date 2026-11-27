
/* NEMS People & HR v0.5.0
   Department directory, personnel records and professional profiles.
   Demo data only. Personnel identity remains owned by People & HR.
*/
(function () {
  const KEY = 'nems-people-demo-v1';


const seed = {
  people: [
    {
      id: 'P-0001',
      firstName: 'Kevin',
      lastName: 'Marcus',
      email: 'nettoon254@gmail.com',
      phone: '',
      title: 'Chief Executive Officer',
      department: '',
      location: '',
      employmentType: '',
      status: 'Active',
      startDate: '2024-04-11',
      manager: '',
      relationships: ['Director'],
      notes: '',
      createdAt: '2024-04-11'
    },
    {
      id: 'P-0002',
      firstName: 'Nasrisamie',
      lastName: 'Simiyu',
      email: 'simiyusamuel869@gmail.com',
      phone: '',
      title: 'Backend Lead',
      department: 'Backend',
      location: '',
      employmentType: '',
      status: 'Active',
      startDate: '2026-04-15',
      manager: '',
      relationships: ['Employee', 'Shareholder'],
      notes: '',
      createdAt: '2026-04-15'
    },
    {
      id: 'P-0003',
      firstName: 'Sarah',
      lastName: 'Musumba',
      email: 'sarahachieng636@gmail.com',
      phone: '',
      title: 'Chief Operating Officer',
      department: 'Finance & Administration',
      location: '',
      employmentType: '',
      status: 'Active',
      startDate: '2026-06-01',
      manager: '',
      relationships: ['Employee', 'Shareholder'],
      notes: '',
      createdAt: '2026-06-01'
    },
    {
      id: 'P-0004',
      firstName: 'Young',
      lastName: 'Txx',
      email: 'youngtxx1@gmail.com',
      phone: '',
      title: 'project Manager',
      department: '',
      location: '',
      employmentType: '',
      status: 'Active',
      startDate: '2026-11-24',
      manager: '',
      relationships: ['Employee'],
      notes: '',
      createdAt: '2026-11-24'
    },
    {
      id: 'P-0005',
      firstName: 'Annastacia',
      lastName: 'Mueni',
      email: 'annastaciamueni380@gmail.com',
      phone: '',
      title: 'Visual Designer',
      department: '',
      location: '',
      employmentType: '',
      status: 'Active',
      startDate: '2026-08-10',
      manager: '',
      relationships: ['Employee', 'Shareholder'],
      notes: '',
      createdAt: '2026-08-10'
    },
    {
      id: 'P-0006',
      firstName: 'Timothy',
      lastName: 'Anamba',
      email: 'timothyanamba2@gmail.com',
      phone: '',
      title: 'Frontend Developer',
      department: 'Frontend',
      location: '',
      employmentType: '',
      status: 'Active',
      startDate: '2026-09-01',
      manager: '',
      relationships: ['Employee'],
      notes: '',
      createdAt: '2026-09-01'
    },
    {
      id: 'P-0007',
      firstName: 'Jacky',
      lastName: 'Mokaya',
      email: 'jackiemokaya931@gmail.com',
      phone: '',
      title: 'Cloud Lead',
      department: '',
      location: '',
      employmentType: '',
      status: 'Active',
      startDate: '2026-11-27',
      manager: '',
      relationships: ['Employee'],
      notes: '',
      createdAt: '2026-11-27'
    },
    {
      id: 'P-0008',
      firstName: 'Arkwings',
      lastName: 'Cyprians',
      email: 'arkwingscyprianabala@gmail.com',
      phone: '',
      title: 'Backend Developer',
      department: 'Frontend',
      location: '',
      employmentType: '',
      status: 'Active',
      startDate: '2026-11-27',
      manager: '',
      relationships: ['Employee'],
      notes: '',
      createdAt: '2026-11-27'
    },
    {
      id: 'P-0009',
      firstName: 'Kiema',
      lastName: 'Junior',
      email: 'kiema254@gmail.com',
      phone: '',
      title: 'Creator Onboarding lead',
      department: 'Content & Partnerships',
      location: '',
      employmentType: '',
      status: 'Active',
      startDate: '2026-11-27',
      manager: '',
      relationships: ['Employee'],
      notes: '',
      createdAt: '2026-11-27'
    },
    {
      id: 'P-0010',
      firstName: 'Edgar',
      lastName: 'Ilemut',
      email: 'edgarilemut96@gmail.com',
      phone: '',
      title: 'HR',
      department: 'Finance & Administration',
      location: '',
      employmentType: '',
      status: 'Active',
      startDate: '2026-11-27',
      manager: '',
      relationships: ['Employee'],
      notes: '',
      createdAt: '2026-11-27'
    }
  ],

  departments: [
    {
      id: 'D-001',
      name: 'Backend',
      code: '',
      description: 'Backend engineering, platform services and API development.',
      headId: ''
    },
    {
      id: 'D-002',
      name: 'Brand & Creative',
      code: '',
      description: 'Brand identity, visual design and creative direction.',
      headId: ''
    },
    {
      id: 'D-003',
      name: 'Content & Partnerships',
      code: '',
      description: 'Content operations, creator onboarding and partnerships.',
      headId: ''
    },
    {
      id: 'D-004',
      name: 'Finance & Administration',
      code: '',
      description: 'Financial operations, human resources and administration.',
      headId: ''
    },
    {
      id: 'D-005',
      name: 'Frontend',
      code: '',
      description: 'Frontend development and application interfaces.',
      headId: ''
    },
    {
      id: 'D-006',
      name: 'Product & Engineering',
      code: '',
      description: 'Product strategy, engineering and technical operations.',
      headId: ''
    }
  ],

  tasks: []
};


  let db;
  try {
    db = JSON.parse(localStorage.getItem(KEY)) || structuredClone(seed);
  } catch (_) {
    db = JSON.parse(JSON.stringify(seed));
  }

  if (!db.people || !db.tasks) db = JSON.parse(JSON.stringify(seed));
  if (!Array.isArray(db.departments)) db.departments = [];

  // Migrate existing department names into the HR-owned department directory.
  const known = new Set(db.departments.map(d => d.name.toLowerCase()));
  db.people.forEach(p => {
    if (p.department && !known.has(p.department.toLowerCase())) {
      db.departments.push({
        id: `D-${String(db.departments.length + 1).padStart(3,'0')}`,
        name: p.department,
        code: '',
        description: 'Migrated from an existing personnel assignment.',
        headId: ''
      });
      known.add(p.department.toLowerCase());
    }
  });

  let tab = 'directory';
  let query = '';
  let statusFilter = 'All statuses';
  let departmentFilter = 'All departments';
  let selectedId = null;
  let selectedDepartment = null;

  const content = () => document.getElementById('page-content');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
  const full = p => `${p.firstName} ${p.lastName}`;
  const initials = p => `${p.firstName?.[0] || ''}${p.lastName?.[0] || ''}`.toUpperCase();
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) {}
    window.dispatchEvent(new CustomEvent('nems:people-updated'));
    window.dispatchEvent(new CustomEvent('nems:state-change'));
  };
  const person = id => db.people.find(p => p.id === id);
  const department = name => db.departments.find(d => d.name === name);
  const nextId = () => `P-${String(Math.max(0,...db.people.map(p => Number(p.id.split('-')[1]) || 0))+1).padStart(4,'0')}`;
  const nextDepartmentId = () => `D-${String(Math.max(0,...db.departments.map(d => Number(d.id.split('-')[1]) || 0))+1).padStart(3,'0')}`;
  const notify = m => window.NEMSApp?.toast(m);
  const active = () => db.people.filter(p => p.status === 'Active').length;
  const pending = () => db.people.filter(p => p.status === 'Onboarding').length;
  const departments = () => [...db.departments].sort((a,b) => a.name.localeCompare(b.name));
  const members = name => db.people.filter(p => p.department === name);
  const statusClass = s => s === 'Active' ? 'status-active' : s === 'Onboarding' ? 'status-pending' : s === 'On leave' ? 'status-leave' : 'status-inactive';

  function emit(action, detail, p) {
    window.NEMSCore?.emit('People & HR', action, detail, {
      entityId: p?.id || null,
      department: p?.department || null
    });
  }

  function shell(inner) {
    return `<div class="page-heading people-page-heading">
      <div><div class="eyebrow">NEMS MODULE <span class="eyebrow-line"></span> PEOPLE OPERATIONS</div>
      <h1>People <em>&amp; HR.</em></h1>
      <p class="page-subtitle">Personnel records, onboarding, organizational relationships and people operations.</p></div>
      <div class="heading-actions">
        <button class="button button-quiet" data-people-action="back">← <span>Back to overview</span></button>
        <button class="button button-primary" data-people-action="new">＋ <span>New profile</span></button>
      </div>
    </div>${inner}
    <footer class="page-footer"><span><b>NETTOON</b> People &amp; HR</span><span>Personnel workspace <i>•</i> Demo data only</span></footer>`;
  }

  function render() {
    if (!content()) return;

    const filtered = db.people.filter(p => {
      const hay = [full(p),p.email,p.title,p.department,p.id,...(p.relationships || [])].join(' ').toLowerCase();
      return (!query || hay.includes(query.toLowerCase())) &&
        (statusFilter === 'All statuses' || p.status === statusFilter) &&
        (departmentFilter === 'All departments' || p.department === departmentFilter);
    });

    const tasksOpen = db.tasks.filter(t => !t.done).length;
    const inner = `<div class="people-metrics">
      <article class="people-metric"><span class="people-metric-label">TOTAL PEOPLE</span><strong>${String(db.people.length).padStart(2,'0')}</strong><small>Unique personnel identities</small></article>
      <article class="people-metric"><span class="people-metric-label">ACTIVE</span><strong>${String(active()).padStart(2,'0')}</strong><small>Current active engagements</small></article>
      <article class="people-metric"><span class="people-metric-label">ONBOARDING</span><strong>${String(pending()).padStart(2,'0')}</strong><small>People joining the company</small></article>
      <article class="people-metric"><span class="people-metric-label">OPEN CHECKLIST ITEMS</span><strong>${String(tasksOpen).padStart(2,'0')}</strong><small>Across onboarding journeys</small></article>
    </div>
    <div class="people-tabs" role="tablist" aria-label="People and HR sections">
      <button class="people-tab ${tab==='directory'?'selected':''}" data-people-tab="directory">Directory <span>${db.people.length}</span></button>
      <button class="people-tab ${tab==='onboarding'?'selected':''}" data-people-tab="onboarding">Onboarding <span>${pending()}</span></button>
      <button class="people-tab ${tab==='organisation'?'selected':''}" data-people-tab="organisation">Organisation</button>
      <button class="people-tab ${tab==='relationships'?'selected':''}" data-people-tab="relationships">Relationships</button>
      <button class="people-tab ${tab==='departments'?'selected':''}" data-people-tab="departments">Departments <span>${db.departments.length}</span></button>
    </div>
    ${tab==='directory' ? directory(filtered) :
      tab==='onboarding' ? onboarding() :
      tab==='organisation' ? organisation() :
      tab==='relationships' ? relationships() : departmentDirectory()}`;

    content().innerHTML = shell(inner);
  }

  function directory(rows) {
    return `<section class="panel people-directory-panel">
      <div class="people-section-head"><div><div class="section-kicker">PERSONNEL REGISTER</div><h2>People directory</h2><p>One person record can hold multiple company relationships.</p></div><button class="button button-outline" data-people-action="export">↓ Export CSV</button></div>
      <div class="people-toolbar">
        <label class="people-search">⌕ <input id="people-search" type="search" placeholder="Search name, role, department or ID…" value="${esc(query)}"></label>
        <select id="people-status"><option>All statuses</option>${['Active','Onboarding','On leave','Inactive'].map(x=>`<option ${statusFilter===x?'selected':''}>${x}</option>`).join('')}</select>
        <select id="people-department"><option>All departments</option>${departments().map(x=>`<option ${departmentFilter===x.name?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
      </div>
      <div class="people-table-wrap"><table class="people-table"><thead><tr><th>PERSON</th><th>ROLE &amp; DEPARTMENT</th><th>RELATIONSHIP</th><th>START DATE</th><th>STATUS</th><th></th></tr></thead><tbody>
      ${rows.length ? rows.map(p=>`<tr>
        <td><button class="person-cell" data-people-action="view" data-id="${p.id}"><span class="people-avatar">${initials(p)}</span><span><strong>${esc(full(p))}</strong><small>${esc(p.id)} · ${esc(p.email)}</small></span></button></td>
        <td><strong class="table-primary">${esc(p.title)}</strong><small class="table-secondary">${esc(p.department)}</small></td>
        <td><div class="relationship-pills">${(p.relationships||[]).map(r=>`<span>${esc(r)}</span>`).join('')}</div></td>
        <td>${esc(p.startDate||'—')}</td><td><span class="people-status ${statusClass(p.status)}">${esc(p.status)}</span></td>
        <td><button class="row-more" data-people-action="view" data-id="${p.id}">→</button></td>
      </tr>`).join('') : '<tr><td colspan="6" class="people-empty">No people match these filters.</td></tr>'}
      </tbody></table></div>
      <div class="people-table-foot"><span>Showing <b>${rows.length}</b> of <b>${db.people.length}</b> people</span><span>Demonstration records</span></div>
    </section>`;
  }

  function onboarding() {
    const rows = db.people.filter(p => p.status === 'Onboarding');
    return `<section class="people-two-col"><div class="panel"><div class="section-kicker">JOINER EXPERIENCE</div><h2>Onboarding pipeline</h2><p class="panel-subtitle">Track each new joiner's readiness.</p>
      ${rows.length ? rows.map(p => {
        const tasks = db.tasks.filter(t => t.personId === p.id);
        const done = tasks.filter(t => t.done).length;
        return `<button class="onboard-person" data-people-action="onboard-detail" data-id="${p.id}"><span class="people-avatar">${initials(p)}</span><span class="onboard-copy"><strong>${esc(full(p))}</strong><small>${esc(p.title)} · Starts ${esc(p.startDate)}</small><span class="progress-track"><i style="width:${tasks.length ? done/tasks.length*100 : 0}%"></i></span><small>${done} of ${tasks.length} checklist items complete</small></span><span>→</span></button>`;
      }).join('') : '<div class="people-empty-state"><strong>No active onboarding journeys</strong></div>'}
    </div><div class="panel people-guidance"><div class="section-kicker">ONBOARDING STANDARD</div><h2>A consistent first day.</h2><p>Coordinate documentation, access, orientation and role clarity.</p><ul><li>Engagement documentation</li><li>Access request and account provisioning</li><li>Policies and company orientation</li><li>Role expectations and first-month objectives</li></ul><button class="button button-outline full-width" data-people-action="new">＋ Add a new joiner</button></div></section>`;
  }

  function organisation() {
    return `<section class="panel"><div class="people-section-head"><div><div class="section-kicker">ORGANISATIONAL DESIGN</div><h2>Organisational structure</h2><p>Department structure and reporting relationships.</p></div><button class="button button-primary" data-people-tab="departments">Manage departments →</button></div>
      <div class="department-grid">${departments().map(d => {
        const list = members(d.name);
        const head = person(d.headId);
        return `<article class="department-card"><div class="department-card-top"><span class="department-symbol">⌘</span><span>${list.length.toString().padStart(2,'0')} PEOPLE</span></div>
          <h3>${esc(d.name)}</h3><p>${list.filter(p=>p.status==='Active').length} active · ${list.filter(p=>p.status==='Onboarding').length} onboarding</p>
          <div class="department-members">${head ? `<strong>Department head: ${esc(full(head))}</strong>` : '<small>No department head assigned</small>'}
          ${list.map(p=>`<button data-people-action="view" data-id="${p.id}"><span>${esc(full(p))}</span><small>${esc(p.title)}</small></button>`).join('')}</div>
          <button class="button button-outline full-width" data-people-action="manage-department" data-department="${esc(d.name)}">Manage department →</button>
        </article>`;
      }).join('')}</div></section>`;
  }

  function relationships() {
    const kinds = ['Employee','Director','Shareholder','Investor','Contractor','Intern','Advisor'];
    return `<section class="panel"><div class="section-kicker">COMPANY RELATIONSHIP REGISTER</div><h2>People can hold more than one relationship.</h2><p class="panel-subtitle">NEMS keeps the person identity separate from their legal, governance or working relationship with NETTOON.</p>
      <div class="relationship-type-grid">${kinds.map(k => {
        const count = db.people.filter(p=>(p.relationships||[]).includes(k)).length;
        return `<article><span>${esc(k)}</span><strong>${String(count).padStart(2,'0')}</strong><small>Recorded relationships</small></article>`;
      }).join('')}</div>
      <div class="relationship-note"><strong>Governance boundary</strong><p>Director, shareholder and investor relationships are recorded here as relationship labels only. Formal appointments, share registers, beneficial ownership and resolutions belong in Governance.</p></div>
      <button class="button button-primary" data-people-action="new">＋ Create a person profile</button></section>`;
  }

  function departmentDirectory() {
    return `<section class="panel">
      <div class="people-section-head"><div><div class="section-kicker">ORGANIZATIONAL DIRECTORY</div><h2>Department directory</h2><p>Manage department membership and professional personnel records.</p></div>
      <div class="heading-actions"><span class="count-pill">${db.departments.length} DEPARTMENTS</span><button class="button button-primary" data-people-action="add-department">＋ Add department</button></div></div>
      <div class="department-grid">${departments().map(d => {
        const list = members(d.name);
        const head = person(d.headId);
        return `<article class="department-card">
          <div class="department-card-top"><span class="department-symbol">⌘</span><span>${String(list.length).padStart(2,'0')} MEMBERS</span></div>
          <h3>${esc(d.name)}</h3><p>${esc(d.description || 'No department description.')}</p>
          <div class="department-members">${head ? `<strong>Head: ${esc(full(head))}</strong>` : '<small>Department head not assigned</small>'}
          ${list.map(p=>`<div class="department-member-row"><button data-people-action="view" data-id="${p.id}"><span>${esc(full(p))}</span><small>${esc(p.title)}</small></button><button class="row-more" title="Remove from department" data-people-action="remove-member" data-id="${p.id}" data-department="${esc(d.name)}">×</button></div>`).join('') || '<small>No members assigned.</small>'}</div>
          <div class="department-management-actions">
            <button class="button button-outline" data-people-action="add-member" data-department="${esc(d.name)}">＋ Add person</button>
            <button class="button button-quiet" data-people-action="manage-department" data-department="${esc(d.name)}">Manage →</button>
          </div>
          <div class="department-repository-link"><span>${window.NEMS_Documents?.departmentCount(d.name)||0} repository records</span><button data-people-action="department-docs" data-department="${esc(d.name)}">Open repository →</button></div>
        </article>`;
      }).join('')}</div>
    </section>`;
  }

  function openProfile(id) {
    const p = person(id);
    if (!p) return;
    selectedId = id;
    document.getElementById('people-modal')?.remove();
    const tasks = db.tasks.filter(t => t.personId === id);
    const pro = p.professional || {specialization:'',experience:'',skills:[],projects:[],certifications:[],qualifications:[],developmentGoals:''};
    const modal = document.createElement('div');
    modal.id = 'people-modal';
    modal.className = 'people-modal-backdrop';
    modal.innerHTML = `<section class="people-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title">
      <div class="people-modal-head"><div><div class="section-kicker">PERSONNEL RECORD · ${esc(p.id)}</div><h2 id="profile-title">${esc(full(p))}</h2><p>${esc(p.title)} · ${esc(p.department)}</p></div><button class="modal-close" data-people-action="close">×</button></div>
      <div class="profile-summary"><span class="people-avatar avatar-large">${initials(p)}</span><div><span class="people-status ${statusClass(p.status)}">${esc(p.status)}</span><p>${(p.relationships||[]).map(esc).join(' · ')}</p></div><button class="button button-outline" data-people-action="edit" data-id="${p.id}">Edit profile</button></div>
      <div class="profile-detail-grid">
        <div><small>WORK EMAIL</small><strong>${esc(p.email)}</strong></div><div><small>PHONE</small><strong>${esc(p.phone||'—')}</strong></div>
        <div><small>EMPLOYMENT TYPE</small><strong>${esc(p.employmentType)}</strong></div><div><small>START DATE</small><strong>${esc(p.startDate||'—')}</strong></div>
        <div><small>LOCATION</small><strong>${esc(p.location||'—')}</strong></div><div><small>REPORTS TO</small><strong>${esc(person(p.manager)?full(person(p.manager)):'Not assigned')}</strong></div>
      </div>
      <div class="profile-notes"><small>ROLE NOTES</small><p>${esc(p.notes||'No notes added.')}</p></div>
      <div class="professional-profile">
        <div class="section-kicker">PROFESSIONAL PROFILE</div><h3>Skills, expertise &amp; experience</h3>
        <div class="profile-detail-grid">
          <div><small>SPECIALIZATION</small><strong>${esc(pro.specialization||'Not recorded')}</strong></div>
          <div><small>EXPERIENCE</small><strong>${esc(pro.experience||'Not recorded')}</strong></div>
          <div><small>QUALIFICATIONS</small><strong>${esc((pro.qualifications||[]).join(', ')||'Not recorded')}</strong></div>
          <div><small>CERTIFICATIONS</small><strong>${esc((pro.certifications||[]).join(', ')||'Not recorded')}</strong></div>
        </div>
        <div class="professional-list"><small>TECHNOLOGY STACK / SKILLS</small>${(pro.skills||[]).length ? pro.skills.map(s=>`<span class="professional-skill">${esc(s.name)} <b>${esc(s.level)}</b></span>`).join('') : '<p>No skills recorded.</p>'}</div>
        <div class="professional-list"><small>PROJECTS &amp; RESPONSIBILITIES</small><p>${esc((pro.projects||[]).join(' · ')||'Not recorded')}</p></div>
        <div class="professional-list"><small>DEVELOPMENT GOALS</small><p>${esc(pro.developmentGoals||'Not recorded')}</p></div>
        <button class="button button-outline" data-people-action="edit-professional" data-id="${p.id}">Edit professional profile</button>
      </div>
      <div class="profile-repository-access"><div><div class="section-kicker">DEPARTMENT REPOSITORY</div><strong>${esc(p.department)} workspace</strong><small>${window.NEMS_Documents?.departmentCount(p.department)||0} indexed records. Record-level permissions still apply.</small></div><button class="button button-outline" data-people-action="department-docs" data-department="${esc(p.department)}">Open records →</button></div>
      ${tasks.length ? `<div class="profile-onboarding"><div class="section-kicker">ONBOARDING CHECKLIST</div>${tasks.map(t=>`<label><input type="checkbox" data-task="${t.id}" ${t.done?'checked':''}> <span>${esc(t.title)}</span></label>`).join('')}</div>` : ''}
      <div class="people-modal-foot"><button class="button button-quiet" data-people-action="close">Close</button><button class="button button-primary" data-people-action="edit" data-id="${p.id}">Edit person record</button></div>
    </section>`;
    document.body.appendChild(modal);
  }

  function formModal(id, defaultDepartment = '') {
    document.getElementById('people-modal')?.remove();
    const p = id ? person(id) : null;
    const selectedDepartmentName = p?.department || defaultDepartment;
    const pro = p?.professional || {};
    const modal = document.createElement('div');
    modal.id = 'people-modal';
    modal.className = 'people-modal-backdrop';
    modal.innerHTML = `<section class="people-modal people-form-modal" role="dialog" aria-modal="true" aria-labelledby="person-form-title">
      <div class="people-modal-head"><div><div class="section-kicker">${p?'UPDATE PERSONNEL RECORD':'PEOPLE & HR · NEW RECORD'}</div><h2 id="person-form-title">${p?'Edit profile':'Create a person profile'}</h2><p>Maintain one central personnel identity and extend it with department-specific expertise.</p></div><button class="modal-close" data-people-action="close">×</button></div>
      <form id="person-form" data-id="${p?.id||''}">
        <div class="form-section-label">PERSON DETAILS</div>
        <div class="people-form-grid">
          <label>First name *<input name="firstName" required maxlength="60" value="${esc(p?.firstName||'')}"></label>
          <label>Last name *<input name="lastName" required maxlength="60" value="${esc(p?.lastName||'')}"></label>
          <label>Work email *<input name="email" type="email" required maxlength="120" value="${esc(p?.email||'')}"></label>
          <label>Phone<input name="phone" maxlength="30" value="${esc(p?.phone||'')}"></label>
          <label>Job title / role *<input name="title" required maxlength="100" value="${esc(p?.title||'')}"></label>
          <label>Department *<select name="department" required>${departments().map(d=>`<option value="${esc(d.name)}" ${selectedDepartmentName===d.name?'selected':''}>${esc(d.name)}</option>`).join('')}</select></label>
          <label>Engagement type<select name="employmentType">${['Full-time','Part-time','Contract','Internship','Advisor','Volunteer','Other'].map(x=>`<option ${p?.employmentType===x?'selected':''}>${x}</option>`).join('')}</select></label>
          <label>Record status<select name="status">${['Active','Onboarding','On leave','Inactive'].map(x=>`<option ${p?.status===x?'selected':''}>${x}</option>`).join('')}</select></label>
          <label>Start / effective date<input name="startDate" type="date" value="${esc(p?.startDate||new Date().toISOString().slice(0,10))}"></label>
          <label>Work location<input name="location" maxlength="100" value="${esc(p?.location||'Nairobi, Kenya')}"></label>
          <label>Reports to<select name="manager"><option value="">No reporting manager</option>${db.people.filter(x=>x.id!==id).map(x=>`<option value="${x.id}" ${p?.manager===x.id?'selected':''}>${esc(full(x))}</option>`).join('')}</select></label>
        </div>
        <div class="form-section-label">COMPANY RELATIONSHIPS *</div>
        <div class="relationship-checks">${['Employee','Director','Shareholder','Investor','Contractor','Intern','Advisor'].map(x=>`<label><input type="checkbox" name="relationships" value="${x}" ${(p?.relationships||['Employee']).includes(x)?'checked':''}>${x}</label>`).join('')}</div>
        <div class="form-section-label">PROFESSIONAL / DEPARTMENT PROFILE</div>
        <div class="people-form-grid">
          <label>Specialization<input name="specialization" maxlength="120" value="${esc(pro.specialization||'')}"></label>
          <label>Experience<input name="experience" maxlength="160" value="${esc(pro.experience||'')}"></label>
          <label>Technology stack / skills<textarea name="skills" rows="3" placeholder="TypeScript: Advanced&#10;React: Intermediate">${esc((pro.skills||[]).map(s=>`${s.name}: ${s.level}`).join('\n'))}</textarea></label>
          <label>Projects / responsibilities<textarea name="projects" rows="3">${esc((pro.projects||[]).join('\n'))}</textarea></label>
          <label>Qualifications<textarea name="qualifications" rows="2">${esc((pro.qualifications||[]).join('\n'))}</textarea></label>
          <label>Certifications<textarea name="certifications" rows="2">${esc((pro.certifications||[]).join('\n'))}</textarea></label>
          <label class="people-notes-label">Development goals<textarea name="developmentGoals" rows="2">${esc(pro.developmentGoals||'')}</textarea></label>
        </div>
        <label class="people-notes-label">Role notes<textarea name="notes" rows="3" maxlength="1000">${esc(p?.notes||'')}</textarea></label>
        <div class="people-form-foot"><button type="button" class="button button-quiet" data-people-action="close">Cancel</button><button class="button button-primary" type="submit">${p?'Save changes':'Create profile'}</button></div>
        <p class="form-demo-warning">Demo only. Do not enter real personal, medical, financial or confidential information.</p>
      </form></section>`;
    document.body.appendChild(modal);
    modal.querySelector('input[name="firstName"]').focus();
  }

  function departmentModal() {
    document.getElementById('department-modal')?.remove();
    const m = document.createElement('div');
    m.className = 'people-modal-backdrop';
    m.id = 'department-modal';
    m.innerHTML = `<section class="people-modal" role="dialog" aria-modal="true"><div class="people-modal-head"><div><div class="section-kicker">ORGANIZATIONAL DIRECTORY</div><h2>Add a department</h2><p>Create a department and its organizational grouping.</p></div><button class="modal-close" data-people-action="close-department">×</button></div>
      <form id="department-form"><div class="people-form-grid">
        <label>Department name *<input name="name" required maxlength="80" placeholder="e.g. Quality Assurance"></label>
        <label>Department code<input name="code" maxlength="16" placeholder="e.g. QA"></label>
        <label class="people-notes-label">Description<textarea name="description" rows="3"></textarea></label>
      </div><div class="people-form-foot"><button type="button" class="button button-quiet" data-people-action="close-department">Cancel</button><button class="button button-primary" type="submit">Create department</button></div></form></section>`;
    document.body.append(m);
    m.querySelector('input').focus();
  }

  function departmentManagement(name) {
    const d = department(name);
    if (!d) return;
    selectedDepartment = name;
    document.getElementById('department-modal')?.remove();
    const m = document.createElement('div');
    m.id = 'department-modal';
    m.className = 'people-modal-backdrop';
    const head = person(d.headId);
    m.innerHTML = `<section class="people-modal" role="dialog" aria-modal="true">
      <div class="people-modal-head"><div><div class="section-kicker">DEPARTMENT MANAGEMENT · ${esc(d.code||'NO CODE')}</div><h2>${esc(d.name)}</h2><p>${esc(d.description||'No description recorded.')}</p></div><button class="modal-close" data-people-action="close-department">×</button></div>
      <div class="profile-detail-grid"><div><small>MEMBERS</small><strong>${members(name).length}</strong></div><div><small>DEPARTMENT HEAD</small><strong>${esc(head?full(head):'Not assigned')}</strong></div></div>
      <div class="form-section-label">DEPARTMENT SETTINGS</div>
      <form id="department-edit-form" data-name="${esc(name)}">
        <div class="people-form-grid">
          <label>Department name<input name="name" required maxlength="80" value="${esc(d.name)}"></label>
          <label>Department code<input name="code" maxlength="16" value="${esc(d.code||'')}"></label>
          <label>Department head<select name="headId"><option value="">Not assigned</option>${members(name).map(p=>`<option value="${p.id}" ${d.headId===p.id?'selected':''}>${esc(full(p))}</option>`).join('')}</select></label>
          <label class="people-notes-label">Description<textarea name="description" rows="3">${esc(d.description||'')}</textarea></label>
        </div>
        <div class="people-form-foot"><button class="button button-quiet" type="button" data-people-action="close-department">Cancel</button><button class="button button-primary" type="submit">Save department</button></div>
      </form>
      <div class="people-modal-foot"><button class="button button-outline" data-people-action="add-member" data-department="${esc(name)}">＋ Add existing person</button><button class="button button-outline" data-people-action="new-in-department" data-department="${esc(name)}">＋ Register new person</button></div>
      <p class="form-demo-warning">Removing a person from this department does not delete their central personnel record.</p>
    </section>`;
    document.body.append(m);
  }

  function addMemberModal(name) {
    const available = db.people.filter(p => p.department !== name);
    if (!available.length) { notify('All existing people are already assigned to this department.'); return; }
    const m = document.createElement('div');
    m.id = 'department-modal';
    m.className = 'people-modal-backdrop';
    m.innerHTML = `<section class="people-modal" role="dialog" aria-modal="true"><div class="people-modal-head"><div><div class="section-kicker">DEPARTMENT MEMBERSHIP</div><h2>Add an existing person</h2><p>Assign an existing personnel identity to ${esc(name)}.</p></div><button class="modal-close" data-people-action="close-department">×</button></div>
      <form id="member-form" data-department="${esc(name)}"><label>Choose person<select name="personId" required>${available.map(p=>`<option value="${p.id}">${esc(full(p))} · ${esc(p.title)}</option>`).join('')}</select></label>
      <div class="people-form-foot"><button class="button button-quiet" type="button" data-people-action="close-department">Cancel</button><button class="button button-primary" type="submit">Assign to department</button></div></form></section>`;
    document.body.append(m);
  }

  function removeMember(id, name) {
    const p = person(id);
    if (!p || p.department !== name) return;
    p.department = '';
    if (department(name)?.headId === id) department(name).headId = '';
    save();
    emit('Department membership removed', `${full(p)} removed from ${name}`, p);
    notify('Department assignment removed. Personnel record retained.');
    render();
  }

  function parseLines(value) {
    return String(value||'').split('\n').map(x=>x.trim()).filter(Boolean);
  }

  function parseSkills(value) {
    return parseLines(value).map(line => {
      const parts = line.split(':');
      return {name:parts[0].trim(),level:(parts[1]||'Not assessed').trim()};
    }).filter(x=>x.name);
  }

  function exportCSV() {
    const cols = ['ID','First name','Last name','Email','Phone','Title','Department','Engagement type','Status','Start date','Location','Manager ID','Relationships','Specialization','Experience','Skills','Projects','Qualifications','Certifications','Development goals'];
    const rows = db.people.map(p => [p.id,p.firstName,p.lastName,p.email,p.phone,p.title,p.department,p.employmentType,p.status,p.startDate,p.location,p.manager,(p.relationships||[]).join('; '),p.professional?.specialization,p.professional?.experience,(p.professional?.skills||[]).map(s=>`${s.name}: ${s.level}`).join('; '),(p.professional?.projects||[]).join('; '),(p.professional?.qualifications||[]).join('; '),(p.professional?.certifications||[]).join('; '),p.professional?.developmentGoals]);
    const csv = [cols,...rows].map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    a.href=url; a.download='nems-people-register-demo.csv'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
    notify('People register exported as CSV.');
  }

  document.addEventListener('click', e => {
    const tabBtn = e.target.closest('[data-people-tab]');
    if (tabBtn) { tab = tabBtn.dataset.peopleTab; selectedId = null; render(); return; }

    const btn = e.target.closest('[data-people-action]');
    if (!btn) return;
    const action = btn.dataset.peopleAction, id = btn.dataset.id, name = btn.dataset.department;

    if (action==='back') window.NEMSNavigation.showPage('dashboard');
    if (action==='new') formModal();
    if (action==='new-in-department') { document.getElementById('department-modal')?.remove(); formModal(null,name); }
    if (action==='view'||action==='onboard-detail') openProfile(id);
    if (action==='edit'||action==='edit-professional') formModal(id);
    if (action==='close') { document.getElementById('people-modal')?.remove(); selectedId=null; }
    if (action==='close-department') document.getElementById('department-modal')?.remove();
    if (action==='export') exportCSV();
    if (action==='department-docs') { window.NEMS_Documents?.openDepartment?.(name); window.NEMSNavigation.showPage('documents'); }
    if (action==='add-department') departmentModal();
    if (action==='manage-department') departmentManagement(name);
    if (action==='add-member') addMemberModal(name);
    if (action==='remove-member') removeMember(id,name);
  });

  document.addEventListener('input', e => {
    if (e.target.id==='people-search') {
      query=e.target.value;
      const pos=e.target.selectionStart;
      render();
      const input=document.getElementById('people-search');
      if(input){input.focus();input.setSelectionRange(pos,pos);}
    }
  });

  document.addEventListener('change', e => {
    if(e.target.id==='people-status'){statusFilter=e.target.value;render();}
    if(e.target.id==='people-department'){departmentFilter=e.target.value;render();}
    if(e.target.matches('[data-task]')){
      const t=db.tasks.find(x=>x.id===e.target.dataset.task);
      if(t){t.done=e.target.checked;save();emit('Onboarding checklist updated','Onboarding progress changed',person(selectedId));openProfile(selectedId);notify('Onboarding checklist updated.');}
    }
  });

  document.addEventListener('submit', e => {
    if(e.target.id==='department-form'){
      e.preventDefault();
      const fd=new FormData(e.target), name=fd.get('name').trim();
      if(db.departments.some(d=>d.name.toLowerCase()===name.toLowerCase())){notify('A department with that name already exists.');return;}
      const d={id:nextDepartmentId(),name,code:fd.get('code').trim(),description:fd.get('description').trim(),headId:''};
      db.departments.push(d); save();
      window.NEMSCore?.addDepartment?.(d);
      emit('Department created',`${name} department created.`);
      document.getElementById('department-modal')?.remove();tab='departments';render();notify('Department created.');return;
    }

    if(e.target.id==='department-edit-form'){
      e.preventDefault();
      const fd=new FormData(e.target), oldName=e.target.dataset.name, d=department(oldName);
      if(!d)return;
      const newName=fd.get('name').trim();
      if(db.departments.some(x=>x!==d&&x.name.toLowerCase()===newName.toLowerCase())){notify('That department name is already in use.');return;}
      const previous=d.name;
      d.name=newName;d.code=fd.get('code').trim();d.description=fd.get('description').trim();d.headId=fd.get('headId');
      db.people.filter(p=>p.department===previous).forEach(p=>p.department=newName);
      save();emit('Department updated',`${previous} department updated.`);
      document.getElementById('department-modal')?.remove();render();notify('Department updated.');return;
    }

    if(e.target.id==='member-form'){
      e.preventDefault();
      const fd=new FormData(e.target),p=person(fd.get('personId')),name=e.target.dataset.department;
      if(!p)return;
      const old=p.department;
      p.department=name;
      save();emit('Department membership changed',`${full(p)} assigned to ${name}`,p);
      document.getElementById('department-modal')?.remove();render();
      notify(old ? `Department assignment changed from ${old} to ${name}.` : `Person assigned to ${name}.`);
      return;
    }

    if(e.target.id!=='person-form')return;
    e.preventDefault();
    const f=e.target,fd=new FormData(f),id=f.dataset.id;
    const relationships=fd.getAll('relationships');
    if(!relationships.length){notify('Select at least one company relationship.');return;}

    const data={
      firstName:fd.get('firstName').trim(),lastName:fd.get('lastName').trim(),
      email:fd.get('email').trim(),phone:fd.get('phone').trim(),
      title:fd.get('title').trim(),department:fd.get('department'),
      employmentType:fd.get('employmentType'),status:fd.get('status'),
      startDate:fd.get('startDate'),location:fd.get('location').trim(),
      manager:fd.get('manager'),relationships,notes:fd.get('notes').trim(),
      professional:{
        specialization:fd.get('specialization').trim(),
        experience:fd.get('experience').trim(),
        skills:parseSkills(fd.get('skills')),
        projects:parseLines(fd.get('projects')),
        qualifications:parseLines(fd.get('qualifications')),
        certifications:parseLines(fd.get('certifications')),
        developmentGoals:fd.get('developmentGoals').trim()
      }
    };

    if(db.people.some(p=>p.email.toLowerCase()===data.email.toLowerCase()&&p.id!==id)){notify('A profile with this email already exists.');return;}

    let savedPerson;
    if(id){
      const existing=person(id),wasOnboarding=existing.status==='Onboarding';
      Object.assign(existing,data);savedPerson=existing;
      if(data.status==='Onboarding'&&!wasOnboarding&&!db.tasks.some(t=>t.personId===id&&!t.done)){
        ['Issue engagement documentation','Create system access request','Share company policies','Complete role orientation','Confirm first-month objectives'].forEach((title,i)=>db.tasks.push({id:`${id}-T${i+1}`,personId:id,title,category:['Documentation','Access','Orientation','Orientation','Performance'][i],done:false}));
      }
      emit('Employee profile updated',`${full(existing)} profile updated`,existing);
      notify('Personnel profile updated.');
    } else {
      const p={id:nextId(),...data,createdAt:new Date().toISOString().slice(0,10)};
      db.people.unshift(p);savedPerson=p;
      if(p.status==='Onboarding'){
        ['Issue engagement documentation','Create system access request','Share company policies','Complete role orientation','Confirm first-month objectives'].forEach((title,i)=>db.tasks.push({id:`${p.id}-T${i+1}`,personId:p.id,title,category:['Documentation','Access','Orientation','Orientation','Performance'][i],done:false}));
      }
      emit('Employee recruited',`${full(p)} added to ${p.department}`,p);
      notify('New personnel profile created.');
    }

    save();selectedId=null;document.getElementById('people-modal')?.remove();render();
  });

  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      document.getElementById('people-modal')?.remove();
      document.getElementById('department-modal')?.remove();
      selectedId=null;
    }
  });

  window.NEMSPeople={
    render,
    get people(){return db.people;},
    get departments(){return departments();},
    getSummary(){
      return {
        total:db.people.length,active:active(),onboarding:pending(),
        departments:db.departments.length,
        openChecklistItems:db.tasks.filter(t=>!t.done).length
      };
    }
  };

  save();
  window.addEventListener('nems:state-change',()=>{if(location.hash==='#people')render();});
  window.addEventListener('storage',e=>{
    if(e.key===KEY&&e.newValue){
      try{db=JSON.parse(e.newValue);if(location.hash==='#people')render();}catch(_){}
    }
  });
})();
