
/* NEMS Document Repository
   Centralized departmental records prototype.
   Metadata: localStorage.
   Binary files: IndexedDB.
   Sharing and permissions: demonstration-only.
*/

(function () {
  'use strict';

  const KEY = 'nems-documents-demo-v1';

  const seed = {
    records: [
      {
        id: 'DOC-1001',
        title: 'Frontend coding standards',
        department: 'Frontend Development',
        category: 'Technical documentation',
        type: 'Policy',
        fileName: 'frontend-coding-standards.pdf',
        format: 'PDF',
        size: 482000,
        owner: 'Amara Wanjiku',
        status: 'Published',
        classification: 'Internal',
        description: 'Shared frontend conventions and review standards.',
        tags: ['frontend', 'standards'],
        createdAt: '2026-11-18',
        updatedAt: '2026-11-22',
        createdBy: 'NEMS Operator',
        permissions: {
          view: ['Department'],
          download: ['Department'],
          edit: ['Department Lead'],
          share: ['Department Lead'],
          delete: ['Repository Admin'],
          manage: ['Repository Admin']
        },
        shares: [],
        versions: [
          { version: 1, date: '2026-11-18', note: 'Initial version' }
        ],
        deletedAt: null
      },
      {
        id: 'DOC-1002',
        title: 'Backend API architecture overview',
        department: 'Backend Development',
        category: 'Technical documentation',
        type: 'Specification',
        fileName: 'backend-api-architecture.pdf',
        format: 'PDF',
        size: 1260000,
        owner: 'Daniel Omondi',
        status: 'Published',
        classification: 'Internal',
        description: 'Service boundaries, API conventions and integration notes.',
        tags: ['backend', 'api', 'architecture'],
        createdAt: '2026-11-19',
        updatedAt: '2026-11-23',
        createdBy: 'NEMS Operator',
        permissions: {
          view: ['Department'],
          download: ['Department'],
          edit: ['Department Lead'],
          share: ['Department Lead'],
          delete: ['Repository Admin'],
          manage: ['Repository Admin']
        },
        shares: [
          {
            target: 'Frontend Development',
            role: 'Viewer',
            expires: '',
            createdAt: '2026-11-23'
          }
        ],
        versions: [
          { version: 1, date: '2026-11-19', note: 'Initial version' }
        ],
        deletedAt: null
      },
      {
        id: 'DOC-1003',
        title: 'November operating budget',
        department: 'Finance',
        category: 'Financial records',
        type: 'Report',
        fileName: 'november-operating-budget.xlsx',
        format: 'XLSX',
        size: 238000,
        owner: 'Finance Department',
        status: 'Published',
        classification: 'Restricted',
        description: 'Demonstration budget record. Do not enter real financial information.',
        tags: ['finance', 'budget'],
        createdAt: '2026-11-20',
        updatedAt: '2026-11-20',
        createdBy: 'NEMS Operator',
        permissions: {
          view: ['Department Lead', 'Executive'],
          download: ['Department Lead', 'Executive'],
          edit: ['Department Lead'],
          share: ['Department Lead'],
          delete: ['Repository Admin'],
          manage: ['Repository Admin']
        },
        shares: [],
        versions: [
          { version: 1, date: '2026-11-20', note: 'Initial version' }
        ],
        deletedAt: null
      },
      {
        id: 'DOC-1004',
        title: 'New joiner onboarding guide',
        department: 'Human Resources',
        category: 'HR records',
        type: 'Guide',
        fileName: 'onboarding-guide.pdf',
        format: 'PDF',
        size: 640000,
        owner: 'Human Resources',
        status: 'Published',
        classification: 'Internal',
        description: 'Orientation guide and first-week checklist.',
        tags: ['hr', 'onboarding'],
        createdAt: '2026-11-21',
        updatedAt: '2026-11-21',
        createdBy: 'NEMS Operator',
        permissions: {
          view: ['Department', 'Shared'],
          download: ['Department', 'Shared'],
          edit: ['Department Lead'],
          share: ['Department Lead'],
          delete: ['Repository Admin'],
          manage: ['Repository Admin']
        },
        shares: [],
        versions: [
          { version: 1, date: '2026-11-21', note: 'Initial version' }
        ],
        deletedAt: null
      },
      {
        id: 'DOC-1005',
        title: 'Quarterly project delivery plan',
        department: 'Projects',
        category: 'Project records',
        type: 'Plan',
        fileName: 'q4-delivery-plan.docx',
        format: 'DOCX',
        size: 518000,
        owner: 'Projects Department',
        status: 'Published',
        classification: 'Internal',
        description: 'Milestones, owners and delivery dependencies.',
        tags: ['projects', 'delivery'],
        createdAt: '2026-11-22',
        updatedAt: '2026-11-24',
        createdBy: 'NEMS Operator',
        permissions: {
          view: ['Department'],
          download: ['Department'],
          edit: ['Department Lead'],
          share: ['Department Lead'],
          delete: ['Repository Admin'],
          manage: ['Repository Admin']
        },
        shares: [],
        versions: [
          { version: 1, date: '2026-11-22', note: 'Initial version' }
        ],
        deletedAt: null
      },
      {
        id: 'DOC-1006',
        title: 'Board resolution register procedure',
        department: 'Governance',
        category: 'Corporate records',
        type: 'Procedure',
        fileName: 'resolution-register-procedure.pdf',
        format: 'PDF',
        size: 312000,
        owner: 'Governance Office',
        status: 'Published',
        classification: 'Confidential',
        description: 'Procedure for preparing and maintaining resolution records.',
        tags: ['governance', 'resolutions'],
        createdAt: '2026-11-24',
        updatedAt: '2026-11-24',
        createdBy: 'NEMS Operator',
        permissions: {
          view: ['Department Lead', 'Executive'],
          download: ['Department Lead', 'Executive'],
          edit: ['Department Lead'],
          share: ['Department Lead'],
          delete: ['Repository Admin'],
          manage: ['Repository Admin']
        },
        shares: [],
        versions: [
          { version: 1, date: '2026-11-24', note: 'Initial version' }
        ],
        deletedAt: null
      }
    ]
  };

  let db;

  try {
    db = JSON.parse(localStorage.getItem(KEY)) || structuredClone(seed);
  } catch (_) {
    db = JSON.parse(JSON.stringify(seed));
  }

  if (!Array.isArray(db.records)) {
    db = JSON.parse(JSON.stringify(seed));
  }

  // Normalize records from earlier prototype versions.
  db.records = db.records.map(record => ({
    ...record,
    permissions: record.permissions || {},
    shares: Array.isArray(record.shares) ? record.shares : [],
    versions: Array.isArray(record.versions) ? record.versions : [],
    tags: Array.isArray(record.tags) ? record.tags : [],
    deletedAt: record.deletedAt || null
  }));

  let tab = 'overview';
  let department = '';
  let query = '';
  let classification = 'All classifications';
  let modalId = null;

  const $ = selector => document.querySelector(selector);

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);

  function save() {
    localStorage.setItem(KEY, JSON.stringify(db));

    window.dispatchEvent(
      new CustomEvent('nems:documents-updated')
    );

    window.NEMSCore?.emit(
      'Document Repository',
      'Repository updated',
      'Document repository records and metrics were updated.'
    );
  }

  const live = () => db.records.filter(r => !r.deletedAt);

  const active = () => live().filter(r => r.status !== 'Archived');

  const summary = () => ({
    total: db.records.length,
    active: active().length,
    shared: live().filter(r => (r.shares || []).length).length,
    deleted: db.records.filter(r => r.deletedAt).length,
    archived: live().filter(r => r.status === 'Archived').length
  });

  const departments = () => window.NEMSCore?.departments?.() || [];

  const fmt = n => n >= 1000000
    ? (n / 1000000).toFixed(1) + ' MB'
    : Math.max(1, Math.round(n / 1000)) + ' KB';

  /*
   * All interface icons use Lucide SVG images through Iconify.
   * Keep icon names within this controlled mapping.
   */
  const iconNames = {
    PDF: 'file-text',
    DOCX: 'file-text',
    XLSX: 'file-spreadsheet',
    PPTX: 'file-presentation',
    TXT: 'file-text',
    CSV: 'file-spreadsheet',
    OTHER: 'file'
  };

  function uiIcon(name, className = '') {
    const allowed = {
      'folder-open': 'folder-open',
      'file-text': 'file-text',
      'file-spreadsheet': 'file-spreadsheet',
      'file-presentation': 'file-presentation',
      'file': 'file',
      'arrow-left': 'arrow-left',
      'plus': 'plus',
      'arrow-up-right': 'arrow-up-right',
      'download': 'download',
      'x': 'x'
    };

    const iconName = allowed[name];

    if (!iconName) return '';

    return `
      <img
        class="${esc(className)}"
        src="https://api.iconify.design/lucide/${iconName}.svg?color=%238b929e"
        alt=""
        aria-hidden="true"
      >
    `;
  }

  function fileIcon(format) {
    return uiIcon(
      iconNames[String(format || 'OTHER').toUpperCase()] || 'file',
      'doc-file-icon-image'
    );
  }

  const folderIcon = uiIcon('folder-open', 'doc-folder-icon');

  const notify = message => window.NEMSApp?.toast(message);

  function shell(body) {
    $('#page-content').innerHTML = `
      <div class="page-heading">
        <div>
          <div class="eyebrow">
            NEMS MODULE <span class="eyebrow-line"></span> INFORMATION MANAGEMENT
          </div>
          <h1>Document <em>repository.</em></h1>
          <p class="page-subtitle">
            A centralized, permission-aware catalogue of NETTOON's departmental
            documents, drafts and corporate records.
          </p>
        </div>

        <div class="heading-actions">
          <button class="button button-quiet" data-doc-action="back">
            ${uiIcon('arrow-left', 'doc-action-icon')}
            Back to overview
          </button>

          <button class="button button-primary" data-doc-action="new">
            ${uiIcon('plus', 'doc-action-icon')}
            New record
          </button>
        </div>
      </div>

      ${body}

      <footer class="page-footer">
        <span><b>NETTOON</b> Document Repository</span>
        <span>Department-owned records <i>·</i> Prototype v0.5.0</span>
      </footer>
    `;
  }

  function metric(label, value, sub) {
    return `
      <article class="doc-metric">
        <span>${label}</span>
        <strong>${value}</strong>
        <small>${sub}</small>
      </article>
    `;
  }

  function render() {
    if (!$('#page-content')) return;

    const s = summary();

    const body = `
      <div class="doc-metrics">
        ${metric('ACTIVE RECORDS', s.active, 'Across all departments')}
        ${metric('DEPARTMENT REPOSITORIES', departments().length, 'Organizational directory')}
        ${metric('SHARED RECORDS', s.shared, 'Records with active demo shares')}
        ${metric('RECYCLE BIN', s.deleted, 'Awaiting review or restoration')}
      </div>

      <div class="doc-tabs">
        ${[
          ['overview', 'Overview'],
          ['all', 'All records'],
          ['departments', 'Departments'],
          ['shared', 'Shared with me'],
          ['archived', 'Archived'],
          ['activity', 'Activity'],
          ['recycle', 'Recycle bin']
        ].map(([key, label]) => `
          <button
            class="doc-tab ${tab === key ? 'selected' : ''}"
            data-doc-tab="${key}">
            ${label}
          </button>
        `).join('')}
      </div>

      ${
        tab === 'overview' ? overview()
          : tab === 'departments' ? departmentList()
          : tab === 'shared' ? shared()
          : tab === 'archived' ? archived()
          : tab === 'activity' ? activity()
          : tab === 'recycle' ? recycle()
          : recordsTable(active())
      }
    `;

    shell(body);
  }

  function overview() {
    const ds = departments();
    const rs = active();

    return `
      <section class="doc-overview-grid">
        <div class="panel">
          <div class="doc-section-head">
            <div>
              <div class="section-kicker">DEPARTMENTAL REPOSITORIES</div>
              <h2>Company records by department</h2>
              <p>
                Each department owns its records; access is controlled at
                department and record level.
              </p>
            </div>

            <button class="button button-outline" data-doc-action="departments">
              Manage departments
            </button>
          </div>

          <div class="doc-dept-grid">
            ${ds.map(d => {
              const count = rs.filter(r => r.department === d.name).length;

              const sharedCount = rs.filter(
                r => r.department === d.name && (r.shares || []).length
              ).length;

              return `
                <button
                  class="doc-dept-card"
                  data-doc-department="${esc(d.name)}">

                  <span class="doc-folder">${folderIcon}</span>

                  <span class="doc-dept-copy">
                    <strong>${esc(d.name)}</strong>
                    <small>${esc(d.description || 'Department repository')}</small>
                  </span>

                  <b>${count}</b>

                  <small class="doc-shared-count">
                    ${sharedCount} shared
                  </small>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <aside class="panel doc-side-panel">
          <div class="section-kicker">REPOSITORY CONTROL</div>
          <h2>Information, organized.</h2>
          <p>
            Department ownership, classification, sharing and lifecycle
            controls in one workspace.
          </p>

          <div class="doc-control-row">
            <span>Internal</span>
            <b>${rs.filter(r => r.classification === 'Internal').length}</b>
          </div>

          <div class="doc-control-row">
            <span>Confidential</span>
            <b>${rs.filter(r => r.classification === 'Confidential').length}</b>
          </div>

          <div class="doc-control-row">
            <span>Restricted</span>
            <b>${rs.filter(r => r.classification === 'Restricted').length}</b>
          </div>

          <div class="doc-control-row">
            <span>Archived</span>
            <b>${summary().archived}</b>
          </div>

          <button class="button button-primary full-width" data-doc-action="new">
            ${uiIcon('plus', 'doc-action-icon')}
            Add a record
          </button>

          <p class="doc-disclaimer">
            Demo environment: access rules are simulated in this browser.
            No real security boundary is enforced.
          </p>
        </aside>
      </section>

      <section class="panel doc-recent">
        <div class="doc-section-head">
          <div>
            <div class="section-kicker">RECENTLY UPDATED</div>
            <h2>Latest records</h2>
          </div>

          <button class="text-action" data-doc-tab="all">
            View all
          </button>
        </div>

        ${recordRows(
          rs.slice()
            .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
            .slice(0, 5)
        )}
      </section>
    `;
  }

  function departmentList() {
    return `
      <section class="panel">
        <div class="doc-section-head">
          <div>
            <div class="section-kicker">DEPARTMENT DIRECTORY</div>
            <h2>Department repositories</h2>
            <p>
              Department records are indexed centrally while ownership remains
              with the originating department.
            </p>
          </div>
        </div>

        <div class="doc-dept-grid">
          ${departments().map(d => {
            const rs = active().filter(r => r.department === d.name);

            return `
              <button
                class="doc-dept-card"
                data-doc-department="${esc(d.name)}">

                <span class="doc-folder">${folderIcon}</span>

                <span class="doc-dept-copy">
                  <strong>${esc(d.name)}</strong>
                  <small>${esc(d.description || 'Department repository')}</small>
                </span>

                <b>${rs.length}</b>

                <small class="doc-shared-count">
                  ${rs.filter(r => r.shares?.length).length} shared
                </small>
              </button>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  function recordsTable(rows) {
    const filtered = rows.filter(r =>
      (!department || r.department === department) &&
      (!query || [
        r.title,
        r.id,
        r.department,
        r.category,
        r.owner,
        r.fileName,
        (r.tags || []).join(' ')
      ].join(' ').toLowerCase().includes(query.toLowerCase())) &&
      (
        classification === 'All classifications' ||
        r.classification === classification
      )
    );

    return `
      <section class="panel">
        <div class="doc-section-head">
          <div>
            <div class="section-kicker">
              CENTRAL RECORD INDEX
              ${department ? '· ' + esc(department.toUpperCase()) : ''}
            </div>

            <h2>
              ${department ? esc(department) + ' records' : 'All authorized records'}
            </h2>

            <p>
              Search and manage the records available in this demonstration
              workspace.
            </p>
          </div>

          <button class="button button-outline" data-doc-action="export">
            ${uiIcon('download', 'doc-action-icon')}
            Export CSV
          </button>
        </div>

        <div class="doc-toolbar">
          <input
            id="doc-search"
            type="search"
            placeholder="Search title, ID, owner, tags…"
            value="${esc(query)}">

          <select id="doc-classification">
            <option>All classifications</option>
            ${['Internal', 'Confidential', 'Restricted'].map(x => `
              <option ${classification === x ? 'selected' : ''}>${x}</option>
            `).join('')}
          </select>

          <button class="button button-quiet" data-doc-action="clear-filter">
            Clear filters
          </button>
        </div>

        ${recordRows(filtered)}
      </section>
    `;
  }

  function recordRows(rows) {
    return `
      <div class="doc-table-wrap">
        <table class="doc-table">
          <thead>
            <tr>
              <th>RECORD</th>
              <th>DEPARTMENT</th>
              <th>CATEGORY</th>
              <th>CLASSIFICATION</th>
              <th>STATUS</th>
              <th>UPDATED</th>
              <th>SHARING</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            ${
              rows.length
                ? rows.map(r => `
                  <tr>
                    <td>
                      <button
                        class="doc-record-cell"
                        data-doc-action="view"
                        data-id="${esc(r.id)}">

                        <span class="doc-file-icon">
                          ${fileIcon(r.format)}
                        </span>

                        <span>
                          <strong>${esc(r.title)}</strong>
                          <small>
                            ${esc(r.id)} · ${esc(r.fileName || 'Structured record')}
                          </small>
                        </span>
                      </button>
                    </td>

                    <td>${esc(r.department)}</td>
                    <td>${esc(r.category)}</td>

                    <td>
                      <span class="doc-class ${String(r.classification || '').toLowerCase()}">
                        ${esc(r.classification)}
                      </span>
                    </td>

                    <td>
                      <span class="doc-status ${
                        String(r.status || 'Draft').toLowerCase().replace(/[^a-z]+/g, '-')
                      }">
                        ${esc(r.status || 'Draft')}
                      </span>
                    </td>

                    <td>${esc(r.updatedAt || r.createdAt || '—')}</td>
                    <td>${r.shares?.length || 0} shares</td>

                    <td>
                      <button
                        class="row-more"
                        aria-label="Open record"
                        data-doc-action="view"
                        data-id="${esc(r.id)}">
                        ${uiIcon('arrow-up-right', 'doc-row-icon')}
                      </button>
                    </td>
                  </tr>
                `).join('')
                : `
                  <tr>
                    <td colspan="8" class="doc-empty">
                      No records found. Add a record or adjust your filters.
                    </td>
                  </tr>
                `
            }
          </tbody>
        </table>
      </div>

      <div class="doc-table-foot">
        Showing <b>${rows.length}</b> matching records ·
        Counts update from the local repository state
      </div>
    `;
  }

  function shared() {
    const rows = live().filter(r => (r.shares || []).length);

    return `
      <section class="panel">
        <div class="section-kicker">COLLABORATION</div>
        <h2>Shared with me</h2>
        <p class="panel-subtitle">
          Demonstration shares granted to departments or users.
          The source department retains record ownership.
        </p>
        ${recordRows(rows)}
      </section>
    `;
  }

  function archived() {
    return `
      <section class="panel">
        <div class="section-kicker">RECORD RETENTION</div>
        <h2>Archived records</h2>
        <p class="panel-subtitle">
          Records retained outside the active repository index.
          Restore by editing the lifecycle status.
        </p>
        ${recordRows(live().filter(r => r.status === 'Archived'))}
      </section>
    `;
  }

  function activity() {
    const a = window.NEMSCore?.activity?.() || [];

    return `
      <section class="panel">
        <div class="section-kicker">REPOSITORY ACTIVITY</div>
        <h2>Recent company activity</h2>
        <p class="panel-subtitle">
          A shared event feed for document actions and connected NEMS module events.
        </p>

        <div class="doc-activity">
          ${
            a.map(x => `
              <div class="doc-activity-row">
                <span class="doc-activity-dot"></span>
                <div>
                  <strong>${esc(x.action)}</strong>
                  <small>${esc(x.module)} · ${esc(x.detail)}</small>
                </div>
                <time>${new Date(x.at).toLocaleString()}</time>
              </div>
            `).join('') || '<div class="doc-empty">No activity recorded.</div>'
          }
        </div>
      </section>
    `;
  }

  function recycle() {
    const deleted = db.records.filter(r => r.deletedAt);

    return `
      <section class="panel">
        <div class="section-kicker">CONTROLLED DELETION</div>
        <h2>Recycle bin</h2>
        <p class="panel-subtitle">
          Restore deleted records or permanently remove records and their
          associated stored files from this browser.
        </p>

        ${recordRows(deleted)}

        <div class="doc-recycle-actions">
          ${deleted.map(r => `
            <div class="doc-recycle-item">
              <span>${esc(r.title)}</span>

              <div>
                <button
                  class="button button-outline"
                  data-doc-action="restore"
                  data-id="${esc(r.id)}">
                  Restore
                </button>

                <button
                  class="button button-danger"
                  data-doc-action="permanent-delete"
                  data-id="${esc(r.id)}">
                  Permanently delete
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    `;
  }

  function openForm(id) {
    modalId = id || null;

    const r = id ? db.records.find(x => x.id === id) : null;
    const d = departments();

    const selectedDepartment = r?.department || department;

    const modal = document.createElement('div');
    modal.className = 'doc-modal-backdrop';
    modal.id = 'doc-modal';

    modal.innerHTML = `
      <section class="doc-modal" role="dialog" aria-modal="true">
        <header>
          <div>
            <div class="section-kicker">
              DOCUMENT REPOSITORY · ${r ? 'UPDATE RECORD' : 'NEW RECORD'}
            </div>

            <h2>${r ? 'Edit record' : 'Add a repository record'}</h2>
            <p>Capture metadata, department ownership and access defaults.</p>
          </div>

          <button class="modal-close" aria-label="Close" data-doc-action="close">
            ${uiIcon('x', 'doc-close-icon')}
          </button>
        </header>

        <form id="doc-form">
          <div class="doc-form-grid">

            <label>
              Record title *
              <input
                name="title"
                required
                maxlength="140"
                value="${esc(r?.title || '')}">
            </label>

            <label>
              Owning department *
              <select name="department" required>
                ${d.map(x => `
                  <option ${(selectedDepartment === x.name) ? 'selected' : ''}>
                    ${esc(x.name)}
                  </option>
                `).join('')}
              </select>
            </label>

            <label>
              Category
              <select name="category">
                ${[
                  'Technical documentation',
                  'Project records',
                  'Financial records',
                  'HR records',
                  'Corporate records',
                  'Policies & procedures',
                  'Legal records',
                  'Brand & creative',
                  'Operations',
                  'Other'
                ].map(x => `
                  <option ${r?.category === x ? 'selected' : ''}>${x}</option>
                `).join('')}
              </select>
            </label>

            <label>
              Record type
              <select name="type">
                ${[
                  'Document',
                  'Policy',
                  'Specification',
                  'Report',
                  'Plan',
                  'Procedure',
                  'Contract',
                  'Draft',
                  'Meeting record',
                  'Other'
                ].map(x => `
                  <option ${r?.type === x ? 'selected' : ''}>${x}</option>
                `).join('')}
              </select>
            </label>

            <label>
              Lifecycle status
              <select name="status">
                ${['Draft', 'In review', 'Approved', 'Published', 'Archived'].map(x => `
                  <option ${r?.status === x ? 'selected' : ''}>${x}</option>
                `).join('')}
              </select>
            </label>

            <label>
              Folder / subfolder
              <input
                name="folder"
                value="${esc(r?.folder || 'General')}"
                placeholder="e.g. API / Architecture">
            </label>

            <label>
              Classification
              <select name="classification">
                ${['Internal', 'Confidential', 'Restricted'].map(x => `
                  <option ${r?.classification === x ? 'selected' : ''}>${x}</option>
                `).join('')}
              </select>
            </label>

            <label>
              Owner / responsible person
              <input name="owner" value="${esc(r?.owner || 'NEMS Operator')}">
            </label>

            <label>
              File name
              <input
                name="fileName"
                value="${esc(r?.fileName || '')}"
                placeholder="example.pdf">
            </label>

            <label>
              Format
              <select name="format">
                ${['PDF', 'DOCX', 'XLSX', 'PPTX', 'TXT', 'OTHER'].map(x => `
                  <option ${r?.format === x ? 'selected' : ''}>${x}</option>
                `).join('')}
              </select>
            </label>

            <label class="doc-full">
              Tags (comma separated)
              <input
                name="tags"
                value="${esc((r?.tags || []).join(', '))}"
                placeholder="architecture, policy, project">
            </label>

            <label class="doc-full">
              Description
              <textarea name="description" rows="3">${esc(r?.description || '')}</textarea>
            </label>

            <label class="doc-full">
              Attach or replace file
              <input
                type="file"
                name="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.webp">

              ${
                r?.fileKey
                  ? `<small class="doc-file-current">
                      Current file stored · ${esc(r.fileName || 'document')} · ${fmt(r.size || 0)}
                    </small>`
                  : `<small class="doc-file-current">
                      No binary file is attached yet. Select a file to store its contents locally.
                    </small>`
              }
            </label>
          </div>

          <div class="doc-permission-box">
            <strong>Record-level permission matrix</strong>
            <p>
              Choose which organizational roles receive each capability.
              These are simulated policy settings in this prototype.
            </p>

            <div class="doc-permission-matrix">
              ${[
                ['view', 'View'],
                ['download', 'Download'],
                ['edit', 'Edit'],
                ['share', 'Share'],
                ['delete', 'Delete'],
                ['manage', 'Manage access']
              ].map(([key, label]) => `
                <div class="doc-permission-line">
                  <b>${label}</b>

                  <div>
                    ${[
                      'Department',
                      'Department Lead',
                      'Executive',
                      'Shared',
                      'Repository Admin'
                    ].map(role => `
                      <label>
                        <input
                          type="checkbox"
                          name="perm_${key}"
                          value="${role}"
                          ${
                            (r?.permissions?.[key] ||
                              (key === 'view'
                                ? ['Department']
                                : ['Department Lead', 'Repository Admin'])
                            ).includes(role) ? 'checked' : ''
                          }>
                        ${role}
                      </label>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="doc-form-foot">
            <button
              type="button"
              class="button button-quiet"
              data-doc-action="close">
              Cancel
            </button>

            <button class="button button-primary" type="submit">
              ${r ? 'Save changes' : 'Create record'}
            </button>
          </div>

          <p class="doc-disclaimer">
            Files are stored locally in this browser using IndexedDB.
            They are not uploaded to a server or synchronized to other devices.
          </p>
        </form>
      </section>
    `;

    document.body.append(modal);
    modal.querySelector('input[name="title"]').focus();
  }

  function view(id) {
    const r = db.records.find(x => x.id === id);
    if (!r) return;

    const modal = document.createElement('div');
    modal.className = 'doc-modal-backdrop';
    modal.id = 'doc-modal';

    modal.innerHTML = `
      <section class="doc-modal" role="dialog" aria-modal="true">
        <header>
          <div>
            <div class="section-kicker">RECORD DETAILS · ${esc(r.id)}</div>
            <h2>${esc(r.title)}</h2>
            <p>${esc(r.department)} · ${esc(r.category)}</p>
          </div>

          <button class="modal-close" aria-label="Close" data-doc-action="close">
            ${uiIcon('x', 'doc-close-icon')}
          </button>
        </header>

        <div class="doc-detail-grid">
          <div><small>OWNER</small><strong>${esc(r.owner)}</strong></div>
          <div><small>CLASSIFICATION</small><strong>${esc(r.classification)}</strong></div>
          <div><small>LIFECYCLE STATUS</small><strong>${esc(r.status || 'Draft')}</strong></div>
          <div><small>FOLDER</small><strong>${esc(r.folder || 'General')}</strong></div>
          <div><small>FILE METADATA</small><strong>${esc(r.fileName || 'Structured record')}</strong></div>
          <div><small>FILE SIZE</small><strong>${fmt(r.size || 0)}</strong></div>
          <div><small>CREATED</small><strong>${esc(r.createdAt)}</strong></div>
          <div><small>LAST UPDATED</small><strong>${esc(r.updatedAt)}</strong></div>
        </div>

        <p class="doc-detail-description">
          ${esc(r.description || 'No description supplied.')}
        </p>

        <div class="doc-detail-actions">
          ${
            r.fileKey
              ? `<button
                  class="button button-primary"
                  data-doc-action="download"
                  data-id="${esc(r.id)}">
                  ${uiIcon('download', 'doc-action-icon')}
                  Download file
                </button>`
              : '<span class="doc-no-file">No file content stored</span>'
          }

          <button
            class="button button-outline"
            data-doc-action="edit"
            data-id="${esc(r.id)}">
            Edit record
          </button>

          <button
            class="button button-outline"
            data-doc-action="share"
            data-id="${esc(r.id)}">
            Share record
          </button>

          <button
            class="button button-outline"
            data-doc-action="version"
            data-id="${esc(r.id)}">
            Version history (${r.versions?.length || 1})
          </button>

          ${
            !r.deletedAt
              ? `<button
                  class="button button-danger"
                  data-doc-action="delete"
                  data-id="${esc(r.id)}">
                  Move to recycle bin
                </button>`
              : ''
          }
        </div>

        <div class="doc-share-list">
          <strong>Current shares</strong>

          ${
            (r.shares || []).map((s, i) => `
              <div>
                ${esc(s.target)} · ${esc(s.role)}
                ${s.expires ? '· Expires ' + esc(s.expires) : ''}

                <button
                  data-doc-action="revoke"
                  data-id="${esc(r.id)}"
                  data-share="${i}">
                  Revoke
                </button>
              </div>
            `).join('') || '<small>No active demo shares.</small>'
          }
        </div>
      </section>
    `;

    document.body.append(modal);
  }

  function share(id) {
    const r = db.records.find(x => x.id === id);
    if (!r) return;

    const modal = document.createElement('div');
    modal.className = 'doc-modal-backdrop';
    modal.id = 'doc-modal';

    modal.innerHTML = `
      <section class="doc-modal" role="dialog" aria-modal="true">
        <header>
          <div>
            <div class="section-kicker">CONTROLLED SHARING</div>
            <h2>Share ${esc(r.title)}</h2>
            <p>Share the original repository record without creating a duplicate.</p>
          </div>

          <button class="modal-close" aria-label="Close" data-doc-action="close">
            ${uiIcon('x', 'doc-close-icon')}
          </button>
        </header>

        <form id="doc-share-form" data-id="${esc(r.id)}">
          <div class="doc-form-grid">
            <label>
              Share with
              <select name="targetType">
                <option value="department">Department</option>
                <option value="person">Individual (demo name)</option>
              </select>
            </label>

            <label>
              Department / recipient
              <input name="target" required placeholder="e.g. Frontend Development">
            </label>

            <label>
              Permission
              <select name="role">
                <option>Viewer</option>
                <option>Editor</option>
              </select>
            </label>

            <label>
              Access expiry (optional)
              <input name="expires" type="date">
            </label>
          </div>

          <div class="doc-form-foot">
            <button
              type="button"
              class="button button-quiet"
              data-doc-action="close">
              Cancel
            </button>

            <button class="button button-primary" type="submit">
              Grant demo access
            </button>
          </div>

          <p class="doc-disclaimer">
            Sharing is simulated in this local prototype and does not grant
            real authenticated access.
          </p>
        </form>
      </section>
    `;

    document.body.append(modal);
  }

  async function downloadFile(id) {
    const r = db.records.find(x => x.id === id);

    if (!r?.fileKey) {
      notify('No stored file is attached to this record. Edit the record to upload one.');
      return;
    }

    try {
      const stored = await window.NEMSBinaryStore.get(r.fileKey);

      if (!stored?.blob) {
        notify('The file content could not be found in this browser.');
        return;
      }

      const url = URL.createObjectURL(stored.blob);
      const a = document.createElement('a');

      a.href = url;
      a.download = r.fileName || 'nems-document';

      document.body.appendChild(a);
      a.click();
      a.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1500);
      notify('Document download started.');
    } catch (error) {
      notify(error.message || 'Document download failed.');
    }
  }

  async function downloadVersion(key, fileName) {
    if (!key) {
      notify('This historical version has no stored file content.');
      return;
    }

    try {
      const stored = await window.NEMSBinaryStore.get(key);

      if (!stored?.blob) {
        notify('The version file could not be found in this browser.');
        return;
      }

      const url = URL.createObjectURL(stored.blob);
      const a = document.createElement('a');

      a.href = url;
      a.download = fileName || 'nems-document-version';

      document.body.appendChild(a);
      a.click();
      a.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1500);
      notify('Version download started.');
    } catch (error) {
      notify(error.message || 'Version download failed.');
    }
  }

  function versionHistory(id) {
    const r = db.records.find(x => x.id === id);
    if (!r) return;

    const modal = document.createElement('div');
    modal.className = 'doc-modal-backdrop';
    modal.id = 'doc-modal';

    modal.innerHTML = `
      <section class="doc-modal" role="dialog" aria-modal="true">
        <header>
          <div>
            <div class="section-kicker">DOCUMENT LIFECYCLE · ${esc(r.id)}</div>
            <h2>Version history</h2>
            <p>${esc(r.title)} · ${r.versions?.length || 0} recorded versions</p>
          </div>

          <button class="modal-close" aria-label="Close" data-doc-action="close">
            ${uiIcon('x', 'doc-close-icon')}
          </button>
        </header>

        <div class="doc-version-list">
          ${
            (r.versions || []).slice().reverse().map(v => `
              <div class="doc-version-row">
                <div>
                  <strong>Version ${Number(v.version) || 1}</strong>
                  <small>${esc(v.date || '—')} · ${esc(v.note || 'Version saved')}</small>

                  <small>
                    ${
                      v.fileName
                        ? esc(v.fileName) + ' · ' + fmt(v.size || 0)
                        : v.fileKey ? 'Stored file' : 'Metadata only'
                    }
                  </small>
                </div>

                ${
                  v.fileKey
                    ? `<button
                        class="button button-outline"
                        data-doc-action="download-version"
                        data-version-key="${esc(v.fileKey)}"
                        data-file-name="${esc(v.fileName || r.fileName || 'nems-document')}">
                        ${uiIcon('download', 'doc-action-icon')}
                        Download
                      </button>`
                    : '<span class="doc-no-file">No file snapshot</span>'
                }
              </div>
            `).join('') || '<div class="doc-empty">No version history is available.</div>'
          }
        </div>

        <div class="doc-form-foot">
          <button class="button button-quiet" data-doc-action="close">
            Close
          </button>
        </div>
      </section>
    `;

    document.body.append(modal);
  }

  function exportCSV() {
    const rows = active();

    const keys = [
      'id',
      'title',
      'department',
      'category',
      'type',
      'classification',
      'owner',
      'fileName',
      'createdAt',
      'updatedAt',
      'status'
    ];

    const csv = [
      keys.join(','),
      ...rows.map(r =>
        keys.map(k =>
          '"' + String(r[k] ?? '').replace(/"/g, '""') + '"'
        ).join(',')
      )
    ].join('\r\n');

    const a = document.createElement('a');
    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    );

    a.href = url;
    a.download = 'nems-document-register-demo.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Repository register exported.');
  }

  function moveToRecycleBin(id) {
    const r = db.records.find(x => x.id === id);
    if (!r || r.deletedAt) return;

    r.previousStatus = r.status || 'Published';
    r.deletedAt = new Date().toISOString();
    r.status = 'Deleted';
    r.updatedAt = new Date().toISOString().slice(0, 10);

    save();

    $('#doc-modal')?.remove();
    render();

    notify('Record moved to recycle bin.');
  }

  function restoreRecord(id) {
    const r = db.records.find(x => x.id === id);
    if (!r || !r.deletedAt) return;

    r.deletedAt = null;
    r.status = r.previousStatus || 'Published';

    delete r.previousStatus;

    r.updatedAt = new Date().toISOString().slice(0, 10);

    save();
    render();

    notify('Record restored successfully.');
  }

  async function permanentlyDeleteRecord(id) {
    const index = db.records.findIndex(r => r.id === id);
    if (index === -1) return;

    const record = db.records[index];

    if (!record.deletedAt) {
      notify('Move the record to the recycle bin before permanently deleting it.');
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete "${record.title}"?\n\n` +
      'This will remove the record, all its historical versions, ' +
      'and its stored files. This action cannot be undone.'
    );

    if (!confirmed) return;

    const fileKeys = [
      record.fileKey,
      ...(record.versions || []).map(v => v.fileKey)
    ].filter(Boolean);

    db.records.splice(index, 1);

    try {
      save();
    } catch (error) {
      db.records.splice(index, 0, record);

      notify(
        error.message ||
        'Could not update the repository. Record retained.'
      );

      return;
    }

    try {
      if (fileKeys.length) {
        if (typeof window.NEMSBinaryStore?.deleteMany !== 'function') {
          throw new Error(
            'Binary storage deleteMany() is unavailable. Update binary-storage.js first.'
          );
        }

        await window.NEMSBinaryStore.deleteMany(fileKeys);
      }

      $('#doc-modal')?.remove();
      render();

      notify('Record and associated stored files permanently deleted.');
    } catch (error) {
      render();

      notify(
        error.message ||
        'Record was deleted, but some stored binary files may remain.'
      );
    }
  }

  /*
   * Main delegated click handler.
   */
  document.addEventListener('click', e => {
    const b = e.target.closest(
      '[data-doc-action],[data-doc-tab],[data-doc-department]'
    );

    if (!b) return;

    if (b.dataset.docTab) {
      tab = b.dataset.docTab;
      department = '';
      query = '';
      render();
      return;
    }

    if (b.dataset.docDepartment) {
      department = b.dataset.docDepartment;
      tab = 'all';
      query = '';
      classification = 'All classifications';
      render();
      return;
    }

    const action = b.dataset.docAction;
    const id = b.dataset.id;

    if (action === 'back') {
      window.NEMSNavigation.showPage('dashboard');
      return;
    }

    if (action === 'departments') {
      tab = 'departments';
      department = '';
      render();
      return;
    }

    if (action === 'new') {
      openForm();
      return;
    }

    if (action === 'close') {
      $('#doc-modal')?.remove();
      modalId = null;
      return;
    }

    if (action === 'view') {
      view(id);
      return;
    }

    if (action === 'download') {
      downloadFile(id);
      return;
    }

    if (action === 'download-version') {
      downloadVersion(b.dataset.versionKey, b.dataset.fileName);
      return;
    }

    if (action === 'edit') {
      openForm(id);
      return;
    }

    if (action === 'share') {
      share(id);
      return;
    }

    if (action === 'export') {
      exportCSV();
      return;
    }

    if (action === 'clear-filter') {
      department = '';
      query = '';
      classification = 'All classifications';
      render();
      return;
    }

    if (action === 'delete') {
      moveToRecycleBin(id);
      return;
    }

    if (action === 'restore') {
      restoreRecord(id);
      return;
    }

    if (action === 'permanent-delete') {
      permanentlyDeleteRecord(id);
      return;
    }

    if (action === 'revoke') {
      const r = db.records.find(x => x.id === id);

      if (r) {
        r.shares.splice(Number(b.dataset.share), 1);
        save();
        view(id);
        notify('Demo share revoked.');
      }

      return;
    }

    if (action === 'version') {
      versionHistory(id);
      return;
    }
  });

  /*
   * Search.
   */
  document.addEventListener('input', e => {
    if (e.target.id !== 'doc-search') return;

    query = e.target.value;

    const position = e.target.selectionStart;

    render();

    const input = $('#doc-search');

    input?.focus();
    input?.setSelectionRange(position, position);
  });

  /*
   * Classification filter.
   */
  document.addEventListener('change', e => {
    if (e.target.id === 'doc-classification') {
      classification = e.target.value;
      render();
    }
  });

  /*
   * Form submissions.
   */
  document.addEventListener('submit', async e => {
    if (e.target.id === 'doc-form') {
      e.preventDefault();

      const f = e.target;
      const fd = new FormData(f);
      const id = modalId;

      const old = id
        ? db.records.find(x => x.id === id)
        : null;

      const file = f.querySelector('input[type="file"]').files[0];

      const recordId = id || 'DOC-' + String(Date.now()).slice(-8);
      const today = new Date().toISOString().slice(0, 10);

      const versions = [...(old?.versions || [])];

      let fileKey = old?.fileKey || null;

      let fileName = file?.name ||
        String(fd.get('fileName') || '').trim() ||
        old?.fileName || '';

      let format = file
        ? (file.name.split('.').pop() || 'OTHER').toUpperCase()
        : (old?.format || fd.get('format'));

      let size = old?.size || 0;
      let newlyStoredKey = null;

      try {
        if (file) {
          if (!window.NEMSBinaryStore?.put) {
            throw new Error(
              'Binary storage is unavailable. Check binary-storage.js.'
            );
          }

          const nextVersion =
            (versions.reduce(
              (max, v) => Math.max(max, Number(v.version) || 0),
              0
            ) || 0) + 1;

          const nextKey = `document:${recordId}:v${nextVersion}`;

          await window.NEMSBinaryStore.put(nextKey, file);

          newlyStoredKey = nextKey;
          fileKey = nextKey;
          size = file.size;

          versions.push({
            version: nextVersion,
            date: today,
            note: old ? 'File replaced' : 'Initial file attached',
            fileKey: nextKey,
            fileName: file.name,
            size: file.size
          });
        } else if (old) {
          const nextVersion =
            (versions.reduce(
              (max, v) => Math.max(max, Number(v.version) || 0),
              0
            ) || 0) + 1;

          versions.push({
            version: nextVersion,
            date: today,
            note: 'Metadata updated',
            fileKey,
            fileName,
            size
          });
        } else {
          versions.push({
            version: 1,
            date: today,
            note: 'Record created without an attached file',
            fileKey: null
          });
        }
      } catch (error) {
        notify(
          error.message ||
          'The file could not be saved. No record changes were committed.'
        );

        return;
      }

      const r = {
        ...(old || {}),

        id: recordId,
        title: String(fd.get('title') || '').trim(),
        department: fd.get('department'),
        category: fd.get('category'),
        type: fd.get('type'),
        status: fd.get('status'),
        folder: String(fd.get('folder') || '').trim() || 'General',
        classification: fd.get('classification'),
        owner: String(fd.get('owner') || '').trim(),

        fileName,
        format,
        size,
        fileKey,

        description: String(fd.get('description') || '').trim(),

        tags: String(fd.get('tags') || '')
          .split(',')
          .map(x => x.trim())
          .filter(Boolean),

        createdAt: old?.createdAt || today,
        updatedAt: today,
        createdBy: old?.createdBy || 'NEMS Operator',

        permissions: Object.fromEntries(
          ['view', 'download', 'edit', 'share', 'delete', 'manage'].map(key => [
            key,
            fd.getAll('perm_' + key)
          ])
        ),

        shares: old?.shares || [],
        versions,
        deletedAt: null
      };

      const oldIndex = old
        ? db.records.findIndex(x => x.id === id)
        : -1;

      try {
        if (old) {
          db.records[oldIndex] = r;
        } else {
          db.records.unshift(r);
        }

        save();
      } catch (error) {
        if (old && oldIndex !== -1) {
          db.records[oldIndex] = old;
        } else {
          db.records = db.records.filter(x => x.id !== recordId);
        }

        if (newlyStoredKey) {
          try {
            await window.NEMSBinaryStore.delete(newlyStoredKey);
          } catch (_) {}
        }

        notify(error.message || 'Could not save the record metadata.');
        return;
      }

      $('#doc-modal')?.remove();
      render();

      notify(
        file
          ? (old
            ? 'File replaced; a new binary version was retained.'
            : 'Record and file stored locally.')
          : (old
            ? 'Record metadata updated.'
            : 'New repository record created.')
      );

      modalId = null;
    }

    if (e.target.id === 'doc-share-form') {
      e.preventDefault();

      const f = e.target;
      const fd = new FormData(f);

      const r = db.records.find(x => x.id === f.dataset.id);
      const target = String(fd.get('target') || '').trim();

      if (!r || !target) return;

      if (
        fd.get('targetType') === 'department' &&
        !departments().some(d =>
          d.name.toLowerCase() === target.toLowerCase()
        )
      ) {
        notify('Choose a department from the NEMS organizational directory.');
        return;
      }

      if (
        fd.get('targetType') === 'person' &&
        !(window.NEMSPeople?.people || []).some(p => {
          const fullName = [
            p.firstName || '',
            p.lastName || ''
          ].join(' ').trim().toLowerCase();

          const email = String(p.email || '').trim().toLowerCase();

          return fullName === target.toLowerCase() ||
            (email && email === target.toLowerCase());
        })
      ) {
        notify(
          'Choose an existing person from the People & HR directory by full name or work email.'
        );

        return;
      }

      r.shares.push({
        target,
        targetType: fd.get('targetType'),
        role: fd.get('role'),
        expires: fd.get('expires'),
        createdAt: new Date().toISOString().slice(0, 10)
      });

      save();

      $('#doc-modal')?.remove();

      view(r.id);

      notify('Demo access share created.');
    }
  });

  /*
   * Keep the module synchronized with NEMS events and browser storage.
   */
  window.addEventListener('nems:state-change', () => {
    if ($('#page-content') && location.hash === '#documents') {
      render();
    }
  });

  window.addEventListener('storage', e => {
    if (e.key === KEY && e.newValue) {
      try {
        const incoming = JSON.parse(e.newValue);

        if (Array.isArray(incoming.records)) {
          db = incoming;

          if (location.hash === '#documents') {
            render();
          }
        }
      } catch (_) {}
    }
  });

  window.addEventListener('nems:event', e => {
    if (
      e.detail?.module !== 'Document Repository' &&
      $('#page-content') &&
      location.hash === '#documents' &&
      tab === 'activity'
    ) {
      render();
    }
  });

  /*
   * Public module API.
   */
  window.NEMS_Documents = {
    render,
    getSummary: summary,

    get records() {
      return db.records;
    },

    departmentCount(name) {
      return active().filter(r => r.department === name).length;
    },

    openDepartment(name) {
      department = name;
      tab = 'all';
      query = '';
      classification = 'All classifications';
    },

    resetDemo() {
      db = JSON.parse(JSON.stringify(seed));
      localStorage.setItem(KEY, JSON.stringify(db));
      render();
    }
  };

})();
