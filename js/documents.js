
/* NEMS Document Repository v0.6.0
   Centralized departmental records.
   Department directory: NEMS Integration (single source of truth).
   Department references: stable departmentId values.
   Metadata: localStorage.
   Binary files: IndexedDB through NEMSBinaryStore.
   Sharing and permissions: demonstration-only.
*/

(function () {
  'use strict';

  const KEY = 'nems-documents-demo-v1';
  const VERSION = '0.6.0';

  const EMPTY_STATE = { records: [], version: VERSION };

  let db = loadState();

  let tab = 'overview';
  let departmentId = '';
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

  const today = () => new Date().toISOString().slice(0, 10);

  const makeId = () =>
    'DOC-' + Date.now().toString(36).toUpperCase() +
    '-' + Math.random().toString(36).slice(2, 6).toUpperCase();

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function loadState() {
    try {
      const stored = JSON.parse(localStorage.getItem(KEY));

      if (stored && Array.isArray(stored.records)) {
        return normalizeState(stored);
      }
    } catch (error) {
      console.warn('[NEMS Documents] Could not load saved repository state.', error);
    }

    // New installations start with an empty repository.
    return clone(EMPTY_STATE);
  }

  function normalizeState(state) {
    const records = Array.isArray(state.records) ? state.records : [];

    return {
      ...state,
      version: VERSION,
      records: records.map(normalizeRecord)
    };
  }

  function normalizeRecord(record) {
    const normalized = {
      ...record,
      id: String(record.id || makeId()),
      title: String(record.title || 'Untitled record'),
      departmentId: String(record.departmentId || ''),
      department: String(record.department || ''),
      legacyDepartmentName: String(record.legacyDepartmentName || ''),
      category: String(record.category || 'Other'),
      type: String(record.type || 'Document'),
      status: String(record.status || 'Draft'),
      classification: String(record.classification || 'Internal'),
      owner: String(record.owner || ''),
      fileName: String(record.fileName || ''),
      format: String(record.format || 'OTHER'),
      size: Number(record.size) || 0,
      fileKey: record.fileKey || null,
      folder: String(record.folder || 'General'),
      description: String(record.description || ''),
      tags: Array.isArray(record.tags) ? record.tags : [],
      permissions: record.permissions && typeof record.permissions === 'object'
        ? record.permissions
        : {},
      shares: Array.isArray(record.shares)
        ? record.shares.map(normalizeShare)
        : [],
      versions: Array.isArray(record.versions)
        ? record.versions
        : [],
      deletedAt: record.deletedAt || null,
      createdAt: record.createdAt || today(),
      updatedAt: record.updatedAt || record.createdAt || today(),
      createdBy: record.createdBy || 'NEMS Operator'
    };

    return normalized;
  }

  function normalizeShare(share) {
    return {
      ...share,
      target: String(share.target || ''),
      targetType: share.targetType || 'person',
      targetDepartmentId: String(share.targetDepartmentId || ''),
      legacyTargetDepartmentName: String(
        share.legacyTargetDepartmentName || ''
      ),
      role: share.role || 'Viewer',
      expires: share.expires || '',
      createdAt: share.createdAt || today()
    };
  }

  /*
   * Department directory integration.
   * NEMS Integration is the only department registry.
   */

  function departments() {
    const list = window.NEMSCore?.departments?.();

    return Array.isArray(list) ? list : [];
  }

  function departmentIdOf(department) {
    return String(department?.id || department?.departmentId || '');
  }

  function getDepartmentById(id) {
    if (!id) return null;

    if (typeof window.NEMSCore?.getDepartmentById === 'function') {
      return window.NEMSCore.getDepartmentById(id) || null;
    }

    return departments().find(d => departmentIdOf(d) === String(id)) || null;
  }

  function getDepartmentByName(name) {
    const normalized = String(name || '').trim().toLowerCase();
    if (!normalized) return null;

    return departments().find(d =>
      String(d.name || '').trim().toLowerCase() === normalized
    ) || null;
  }

  function resolveDepartmentId(name) {
    return departmentIdOf(getDepartmentByName(name));
  }

  function departmentName(id) {
    const department = getDepartmentById(id);
    return department?.name || '';
  }

  function recordDepartmentName(record) {
    if (record?.departmentId) {
      const currentName = departmentName(record.departmentId);
      if (currentName) return currentName;
    }

    return record?.legacyDepartmentName || record?.department || 'Unassigned';
  }

  function shareTargetName(share) {
    if (share.targetType === 'department' && share.targetDepartmentId) {
      return departmentName(share.targetDepartmentId) ||
        share.legacyTargetDepartmentName ||
        share.target ||
        'Unassigned department';
    }

    return share.target || 'Unknown recipient';
  }

  /*
   * One-time migration from name-based department references.
   *
   * Existing records are retained. A department ID is assigned only when
   * an exact department-name match exists in NEMS Integration.
   * Unmatched names remain visible as legacy/unassigned references.
   * No department is automatically created.
   */

  function migrateDepartmentReferences() {
    let changed = false;

    db.records.forEach(record => {
      if (!record.departmentId && record.department) {
        const match = getDepartmentByName(record.department);

        if (match) {
          record.departmentId = departmentIdOf(match);
          changed = true;
        } else if (!record.legacyDepartmentName) {
          record.legacyDepartmentName = record.department;
          changed = true;
        }
      }

      (record.shares || []).forEach(share => {
        if (
          share.targetType === 'department' &&
          !share.targetDepartmentId &&
          share.target
        ) {
          const match = getDepartmentByName(share.target);

          if (match) {
            share.targetDepartmentId = departmentIdOf(match);
            changed = true;
          } else if (!share.legacyTargetDepartmentName) {
            share.legacyTargetDepartmentName = share.target;
            changed = true;
          }
        }
      });
    });

    if (changed) {
      persistOnly();
    }
  }

  function persistOnly() {
    db.version = VERSION;
    localStorage.setItem(KEY, JSON.stringify(db));
  }

  function save(action = 'Repository updated', detail = '') {
    persistOnly();

    window.dispatchEvent(
      new CustomEvent('nems:documents-updated', {
        detail: { action, detail }
      })
    );

    window.dispatchEvent(
      new CustomEvent('nems:state-change')
    );

    if (typeof window.NEMSCore?.emit === 'function') {
      window.NEMSCore.emit(
        'Document Repository',
        action,
        detail || 'Document repository records and metrics were updated.'
      );
    }
  }

  /*
   * Attempt migration after the Integration module is available.
   * This also runs when the directory changes.
   */

  migrateDepartmentReferences();

  const live = () => db.records.filter(r => !r.deletedAt);

  const active = () => live().filter(r => r.status !== 'Archived');

  const summary = () => ({
    total: db.records.length,
    active: active().length,
    shared: live().filter(r => (r.shares || []).length).length,
    deleted: db.records.filter(r => r.deletedAt).length,
    archived: live().filter(r => r.status === 'Archived').length,
    departments: departments().length,
    unassigned: db.records.filter(r =>
      !r.departmentId || !getDepartmentById(r.departmentId)
    ).length
  });

  const fmt = n => {
    const size = Number(n) || 0;

    if (size >= 1000000) return (size / 1000000).toFixed(1) + ' MB';
    if (size >= 1000) return Math.round(size / 1000) + ' KB';

    return size + ' B';
  };

  /*
   * All interface icons use Lucide SVG images through Iconify.
   */

  const iconNames = {
    PDF: 'file-text',
    DOCX: 'file-text',
    DOC: 'file-text',
    XLSX: 'file-spreadsheet',
    XLS: 'file-spreadsheet',
    PPTX: 'file-presentation',
    PPT: 'file-presentation',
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
    const name = iconNames[String(format || 'OTHER').toUpperCase()] || 'file';

    return uiIcon(name, 'doc-file-icon-image');
  }

  const folderIcon = uiIcon('folder-open', 'doc-folder-icon');

  const notify = message => window.NEMSApp?.toast?.(message);

  function shell(body) {
    const content = $('#page-content');
    if (!content) return;

    content.innerHTML = `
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

          <button
            class="button button-primary"
            data-doc-action="new"
            ${departments().length ? '' : 'disabled'}>
            ${uiIcon('plus', 'doc-action-icon')}
            New record
          </button>
        </div>
      </div>

      ${body}

      <footer class="page-footer">
        <span><b>NETTOON</b> Document Repository</span>
        <span>Department-owned records <i>·</i> Prototype v${VERSION}</span>
      </footer>
    `;
  }

  function metric(label, value, sub) {
    return `
      <article class="doc-metric">
        <span>${esc(label)}</span>
        <strong>${esc(value)}</strong>
        <small>${esc(sub)}</small>
      </article>
    `;
  }

  function render() {
    const content = $('#page-content');
    if (!content) return;

    migrateDepartmentReferences();

    const s = summary();

    const body = `
      <div class="doc-metrics">
        ${metric('ACTIVE RECORDS', s.active, 'Across all departments')}
        ${metric('DEPARTMENT REPOSITORIES', s.departments, 'Live organizational directory')}
        ${metric('SHARED RECORDS', s.shared, 'Records with demo shares')}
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

  function departmentEmptyState() {
    return `
      <div class="doc-empty">
        No departments are currently registered in the organizational directory.
        Create and activate a department through the Integration module before
        assigning repository records.
      </div>
    `;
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
                Department ownership is linked to the central organizational
                directory. Department IDs remain stable when names change.
              </p>
            </div>

            <button class="button button-outline" data-doc-action="departments">
              View departments
            </button>
          </div>

          <div class="doc-dept-grid">
            ${
              ds.length
                ? ds.map(d => {
                    const id = departmentIdOf(d);
                    const count = rs.filter(r => r.departmentId === id).length;

                    const sharedCount = rs.filter(r =>
                      r.departmentId === id && (r.shares || []).length
                    ).length;

                    return `
                      <button
                        class="doc-dept-card"
                        data-doc-department="${esc(id)}">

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
                  }).join('')
                : departmentEmptyState()
            }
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

          <div class="doc-control-row">
            <span>Unassigned records</span>
            <b>${summary().unassigned}</b>
          </div>

          <button
            class="button button-primary full-width"
            data-doc-action="new"
            ${ds.length ? '' : 'disabled'}>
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

          <button class="text-action" data-doc-tab="all">View all</button>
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
    const ds = departments();

    return `
      <section class="panel">
        <div class="doc-section-head">
          <div>
            <div class="section-kicker">DEPARTMENT DIRECTORY</div>
            <h2>Department repositories</h2>
            <p>
              This list is read directly from the Integration department
              directory. No independent repository department records are created.
            </p>
          </div>
        </div>

        <div class="doc-dept-grid">
          ${
            ds.length
              ? ds.map(d => {
                  const id = departmentIdOf(d);
                  const rs = active().filter(r => r.departmentId === id);

                  return `
                    <button
                      class="doc-dept-card"
                      data-doc-department="${esc(id)}">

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
                }).join('')
              : departmentEmptyState()
          }
        </div>
      </section>
    `;
  }

  function recordsTable(rows) {
    const filtered = rows.filter(r => {
      const matchesDepartment = !departmentId ||
        r.departmentId === departmentId;

      const searchable = [
        r.title,
        r.id,
        recordDepartmentName(r),
        r.department,
        r.category,
        r.owner,
        r.fileName,
        (r.tags || []).join(' ')
      ].join(' ').toLowerCase();

      const matchesQuery = !query ||
        searchable.includes(query.toLowerCase());

      const matchesClassification =
        classification === 'All classifications' ||
        r.classification === classification;

      return matchesDepartment && matchesQuery && matchesClassification;
    });

    const currentDepartment = departmentId
      ? getDepartmentById(departmentId)
      : null;

    const heading = currentDepartment?.name ||
      (departmentId ? 'Unassigned department' : 'All authorized records');

    return `
      <section class="panel">
        <div class="doc-section-head">
          <div>
            <div class="section-kicker">
              CENTRAL RECORD INDEX
              ${departmentId ? '· ' + esc(heading.toUpperCase()) : ''}
            </div>

            <h2>
              ${departmentId ? esc(heading) + ' records' : 'All authorized records'}
            </h2>

            <p>
              Search and manage records linked to the central department directory.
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

        <div class="doc-table-foot">
          Showing <b>${filtered.length}</b> matching records ·
          Counts update from the local repository state
        </div>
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

                        <span class="doc-file-icon">${fileIcon(r.format)}</span>

                        <span>
                          <strong>${esc(r.title)}</strong>
                          <small>
                            ${esc(r.id)} · ${esc(r.fileName || 'Structured record')}
                          </small>
                        </span>
                      </button>
                    </td>

                    <td>${esc(recordDepartmentName(r))}</td>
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
    const entries = window.NEMSCore?.activity?.() || [];

    const repositoryEntries = entries.filter(x =>
      x.module === 'Document Repository'
    );

    return `
      <section class="panel">
        <div class="section-kicker">REPOSITORY ACTIVITY</div>
        <h2>Recent company activity</h2>

        <p class="panel-subtitle">
          A shared event feed for document actions and connected NEMS module events.
        </p>

        <div class="doc-activity">
          ${
            repositoryEntries.map(x => `
              <div class="doc-activity-row">
                <span class="doc-activity-dot"></span>

                <div>
                  <strong>${esc(x.action)}</strong>
                  <small>${esc(x.module)} · ${esc(x.detail)}</small>
                </div>

                <time>${x.at ? new Date(x.at).toLocaleString() : '—'}</time>
              </div>
            `).join('') ||
            '<div class="doc-empty">No repository activity recorded.</div>'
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
    const ds = departments();

    if (!ds.length) {
      notify('Create a department in the Integration directory before adding repository records.');
      return;
    }

    const selectedId = r?.departmentId || departmentId || '';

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
              <select name="departmentId" required>
                <option value="">Select department</option>
                ${ds.map(d => {
                  const id = departmentIdOf(d);

                  return `
                    <option
                      value="${esc(id)}"
                      ${selectedId === id ? 'selected' : ''}>
                      ${esc(d.name)}
                    </option>
                  `;
                }).join('')}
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
                ${['PDF', 'DOCX', 'XLSX', 'PPTX', 'TXT', 'CSV', 'OTHER'].map(x => `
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
                      Current file stored · ${esc(r.fileName || 'document')} · ${fmt(r.size)}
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
                    ].map(role => {
                      const defaults = key === 'view'
                        ? ['Department']
                        : ['Department Lead', 'Repository Admin'];

                      const selected = r?.permissions?.[key] || defaults;

                      return `
                        <label>
                          <input
                            type="checkbox"
                            name="perm_${key}"
                            value="${role}"
                            ${selected.includes(role) ? 'checked' : ''}>
                          ${role}
                        </label>
                      `;
                    }).join('')}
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
    modal.querySelector('input[name="title"]')?.focus();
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
            <p>${esc(recordDepartmentName(r))} · ${esc(r.category)}</p>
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
          <div><small>FILE SIZE</small><strong>${fmt(r.size)}</strong></div>
          <div><small>CREATED</small><strong>${esc(r.createdAt)}</strong></div>
          <div><small>LAST UPDATED</small><strong>${esc(r.updatedAt)}</strong></div>
        </div>

        <p class="doc-detail-description">
          ${esc(r.description || 'No description supplied.')}
        </p>

        <div class="doc-detail-actions">
          ${
            r.fileKey
              ? `<button class="button button-primary"
                  data-doc-action="download"
                  data-id="${esc(r.id)}">
                  ${uiIcon('download', 'doc-action-icon')}
                  Download file
                </button>`
              : '<span class="doc-no-file">No file content stored</span>'
          }

          <button class="button button-outline"
            data-doc-action="edit" data-id="${esc(r.id)}">
            Edit record
          </button>

          <button class="button button-outline"
            data-doc-action="share" data-id="${esc(r.id)}">
            Share record
          </button>

          <button class="button button-outline"
            data-doc-action="version" data-id="${esc(r.id)}">
            Version history (${r.versions?.length || 0})
          </button>

          ${
            !r.deletedAt
              ? `<button class="button button-danger"
                  data-doc-action="delete" data-id="${esc(r.id)}">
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
                ${esc(shareTargetName(s))} · ${esc(s.role)}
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

    const ds = departments();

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
              <select name="targetType" id="doc-share-target-type">
                <option value="department">Department</option>
                <option value="person">Individual</option>
              </select>
            </label>

            <label id="doc-share-department-field">
              Department
              <select name="targetDepartmentId">
                <option value="">Select department</option>
                ${ds.map(d => `
                  <option value="${esc(departmentIdOf(d))}">
                    ${esc(d.name)}
                  </option>
                `).join('')}
              </select>
            </label>

            <label id="doc-share-person-field" hidden>
              Individual (full name or work email)
              <input
                name="targetPerson"
                placeholder="Enter existing person">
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
            <button type="button" class="button button-quiet" data-doc-action="close">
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

  function resolvePerson(target) {
    const normalized = String(target || '').trim().toLowerCase();

    return (window.NEMSPeople?.people || []).find(person => {
      const fullName = [
        person.firstName || '',
        person.lastName || ''
      ].join(' ').trim().toLowerCase();

      const email = String(person.email || '').trim().toLowerCase();

      return fullName === normalized || (email && email === normalized);
    }) || null;
  }

  async function downloadFile(id) {
    const r = db.records.find(x => x.id === id);

    if (!r?.fileKey) {
      notify('No stored file is attached to this record. Edit the record to upload one.');
      return;
    }

    try {
      const stored = await window.NEMSBinaryStore?.get?.(r.fileKey);

      if (!stored?.blob) {
        notify('The file content could not be found in this browser.');
        return;
      }

      const url = URL.createObjectURL(stored.blob);
      const anchor = document.createElement('a');

      anchor.href = url;
      anchor.download = r.fileName || 'nems-document';

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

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
      const stored = await window.NEMSBinaryStore?.get?.(key);

      if (!stored?.blob) {
        notify('The version file could not be found in this browser.');
        return;
      }

      const url = URL.createObjectURL(stored.blob);
      const anchor = document.createElement('a');

      anchor.href = url;
      anchor.download = fileName || 'nems-document-version';

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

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
          <button class="button button-quiet" data-doc-action="close">Close</button>
        </div>
      </section>
    `;

    document.body.append(modal);
  }

  function exportCSV() {
    const rows = active().filter(r =>
      (!departmentId || r.departmentId === departmentId) &&
      (!query || [
        r.title,
        r.id,
        recordDepartmentName(r),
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

    const keys = [
      'id',
      'title',
      'departmentId',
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
      ...rows.map(r => {
        const values = {
          ...r,
          department: recordDepartmentName(r)
        };

        return keys.map(key =>
          '"' + String(values[key] ?? '').replace(/"/g, '""') + '"'
        ).join(',');
      })
    ].join('\r\n');

    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    );

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'nems-document-register.csv';

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Repository register exported.');
  }

  function moveToRecycleBin(id) {
    const r = db.records.find(x => x.id === id);
    if (!r || r.deletedAt) return;

    r.previousStatus = r.status || 'Published';
    r.deletedAt = new Date().toISOString();
    r.status = 'Deleted';
    r.updatedAt = today();

    save('Document moved to recycle bin', `${r.title} (${r.id})`);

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

    r.updatedAt = today();

    save('Document restored', `${r.title} (${r.id})`);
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
      save('Document permanently deleted', `${record.title} (${record.id})`);
    } catch (error) {
      db.records.splice(index, 0, record);

      notify(error.message || 'Could not update the repository. Record retained.');
      return;
    }

    try {
      if (fileKeys.length) {
        if (typeof window.NEMSBinaryStore?.deleteMany !== 'function') {
          throw new Error(
            'Binary storage deleteMany() is unavailable. Update binary-storage.js first.'
          );
        }

        await window.NEMSBinaryStore.deleteMany([...new Set(fileKeys)]);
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

  function closeModal() {
    $('#doc-modal')?.remove();
    modalId = null;
  }

  /*
   * Main delegated click handler.
   */

  document.addEventListener('click', event => {
    const button = event.target.closest(
      '[data-doc-action],[data-doc-tab],[data-doc-department]'
    );

    if (!button) return;

    if (button.dataset.docTab) {
      tab = button.dataset.docTab;
      departmentId = '';
      query = '';
      render();
      return;
    }

    if (button.dataset.docDepartment) {
      departmentId = button.dataset.docDepartment;
      tab = 'all';
      query = '';
      classification = 'All classifications';
      render();
      return;
    }

    const action = button.dataset.docAction;
    const id = button.dataset.id;

    if (action === 'back') {
      window.NEMSNavigation?.showPage?.('dashboard');
      return;
    }

    if (action === 'departments') {
      tab = 'departments';
      departmentId = '';
      render();
      return;
    }

    if (action === 'new') {
      openForm();
      return;
    }

    if (action === 'close') {
      closeModal();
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
      downloadVersion(button.dataset.versionKey, button.dataset.fileName);
      return;
    }

    if (action === 'edit') {
      closeModal();
      openForm(id);
      return;
    }

    if (action === 'share') {
      closeModal();
      share(id);
      return;
    }

    if (action === 'export') {
      exportCSV();
      return;
    }

    if (action === 'clear-filter') {
      departmentId = '';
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
        r.shares.splice(Number(button.dataset.share), 1);

        save('Document share revoked', `${r.title} (${r.id})`);

        closeModal();
        view(id);

        notify('Demo share revoked.');
      }

      return;
    }

    if (action === 'version') {
      closeModal();
      versionHistory(id);
    }
  });

  /*
   * Search.
   */

  document.addEventListener('input', event => {
    if (event.target.id !== 'doc-search') return;

    query = event.target.value;

    const position = event.target.selectionStart;

    render();

    const input = $('#doc-search');

    input?.focus();
    input?.setSelectionRange(position, position);
  });

  /*
   * Classification and sharing-target controls.
   */

  document.addEventListener('change', event => {
    if (event.target.id === 'doc-classification') {
      classification = event.target.value;
      render();
      return;
    }

    if (event.target.id === 'doc-share-target-type') {
      const isDepartment = event.target.value === 'department';

      const departmentField = $('#doc-share-department-field');
      const personField = $('#doc-share-person-field');

      if (departmentField) departmentField.hidden = !isDepartment;
      if (personField) personField.hidden = isDepartment;
    }
  });

  /*
   * Form submissions.
   */

  document.addEventListener('submit', async event => {
    if (event.target.id === 'doc-form') {
      event.preventDefault();

      const form = event.target;
      const fd = new FormData(form);
      const id = modalId;

      const old = id
        ? db.records.find(x => x.id === id)
        : null;

      const selectedDepartmentId = String(
        fd.get('departmentId') || ''
      ).trim();

      const selectedDepartment = getDepartmentById(selectedDepartmentId);

      if (!selectedDepartment) {
        notify('Select a valid department from the NEMS organizational directory.');
        return;
      }

      const file = form.querySelector('input[type="file"]')?.files?.[0] || null;

      const recordId = id || makeId();
      const currentDate = today();

      const versions = [...(old?.versions || [])];

      let fileKey = old?.fileKey || null;

      const fileName = file?.name ||
        String(fd.get('fileName') || '').trim() ||
        old?.fileName || '';

      const format = file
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
              (max, version) => Math.max(max, Number(version.version) || 0),
              0
            ) || 0) + 1;

          const nextKey = `document:${recordId}:v${nextVersion}`;

          await window.NEMSBinaryStore.put(nextKey, file);

          newlyStoredKey = nextKey;
          fileKey = nextKey;
          size = file.size;

          versions.push({
            version: nextVersion,
            date: currentDate,
            note: old ? 'File replaced' : 'Initial file attached',
            fileKey: nextKey,
            fileName: file.name,
            size: file.size
          });
        } else if (old) {
          const nextVersion =
            (versions.reduce(
              (max, version) => Math.max(max, Number(version.version) || 0),
              0
            ) || 0) + 1;

          versions.push({
            version: nextVersion,
            date: currentDate,
            note: 'Metadata updated',
            fileKey,
            fileName,
            size
          });
        } else {
          versions.push({
            version: 1,
            date: currentDate,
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

      const record = {
        ...(old || {}),

        id: recordId,
        title: String(fd.get('title') || '').trim(),

        // Stable department reference is authoritative.
        departmentId: selectedDepartmentId,

        // Display snapshot retained for compatibility with older consumers.
        department: selectedDepartment.name,
        legacyDepartmentName: '',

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
          .map(value => value.trim())
          .filter(Boolean),

        createdAt: old?.createdAt || currentDate,
        updatedAt: currentDate,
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
          db.records[oldIndex] = record;
        } else {
          db.records.unshift(record);
        }

        save(
          old ? 'Document record updated' : 'Document record created',
          `${record.title} (${record.id})`
        );
      } catch (error) {
        if (old && oldIndex !== -1) {
          db.records[oldIndex] = old;
        } else {
          db.records = db.records.filter(x => x.id !== recordId);
        }

        if (newlyStoredKey) {
          try {
            await window.NEMSBinaryStore?.delete?.(newlyStoredKey);
          } catch (_) {}
        }

        notify(error.message || 'Could not save the record metadata.');
        return;
      }

      closeModal();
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

      return;
    }

    if (event.target.id === 'doc-share-form') {
      event.preventDefault();

      const form = event.target;
      const fd = new FormData(form);

      const record = db.records.find(x => x.id === form.dataset.id);
      if (!record) return;

      const targetType = String(fd.get('targetType') || 'department');
      const role = String(fd.get('role') || 'Viewer');
      const expires = String(fd.get('expires') || '');

      let shareRecord;

      if (targetType === 'department') {
        const targetDepartmentId = String(
          fd.get('targetDepartmentId') || ''
        );

        const targetDepartment = getDepartmentById(targetDepartmentId);

        if (!targetDepartment) {
          notify('Choose a department from the NEMS organizational directory.');
          return;
        }

        shareRecord = {
          target: targetDepartment.name,
          targetType: 'department',
          targetDepartmentId,
          legacyTargetDepartmentName: '',
          role,
          expires,
          createdAt: today()
        };
      } else {
        const target = String(fd.get('targetPerson') || '').trim();

        if (!target || !resolvePerson(target)) {
          notify(
            'Choose an existing person from the People & HR directory by full name or work email.'
          );
          return;
        }

        shareRecord = {
          target,
          targetType: 'person',
          targetDepartmentId: '',
          legacyTargetDepartmentName: '',
          role,
          expires,
          createdAt: today()
        };
      }

      record.shares.push(shareRecord);

      save(
        'Document shared',
        `${record.title} (${record.id}) shared with ${shareRecord.target}`
      );

      closeModal();
      view(record.id);

      notify('Demo access share created.');
    }
  });

  /*
   * Keep the module synchronized with NEMS events and browser storage.
   */

  window.addEventListener('nems:state-change', () => {
    if ($('#page-content') && location.hash === '#documents') {
      migrateDepartmentReferences();
      render();
    }
  });

  window.addEventListener('nems:event', event => {
    if (
      event.detail?.module !== 'Document Repository' &&
      $('#page-content') &&
      location.hash === '#documents' &&
      tab === 'activity'
    ) {
      render();
    }
  });

  window.addEventListener('storage', event => {
    if (event.key === KEY && event.newValue) {
      try {
        const incoming = JSON.parse(event.newValue);

        if (Array.isArray(incoming.records)) {
          db = normalizeState(incoming);
          migrateDepartmentReferences();

          if (location.hash === '#documents') {
            render();
          }
        }
      } catch (error) {
        console.warn('[NEMS Documents] Could not synchronize repository state.', error);
      }
    }
  });

  /*
   * Public module API.
   */

  window.NEMS_Documents = {
    version: VERSION,
    render,
    getSummary: summary,

    get records() {
      return db.records;
    },

    get departments() {
      return departments();
    },

    getDepartmentName: departmentName,

    getRecord(id) {
      return db.records.find(record => record.id === id) || null;
    },

    getRecordsByDepartment(id) {
      return active().filter(record => record.departmentId === id);
    },

    departmentCount(id) {
      const department = getDepartmentById(id) ||
        getDepartmentByName(id);

      if (!department) return 0;

      const resolvedId = departmentIdOf(department);

      return active().filter(record =>
        record.departmentId === resolvedId
      ).length;
    },

    openDepartment(id) {
      const department = getDepartmentById(id) ||
        getDepartmentByName(id);

      if (!department) {
        departmentId = '';
        return false;
      }

      departmentId = departmentIdOf(department);
      tab = 'all';
      query = '';
      classification = 'All classifications';

      return true;
    },

    refresh() {
      migrateDepartmentReferences();
      render();
    },

    /*
     * Deliberately clears repository metadata.
     * It does not delete binary files or affect department records.
     */
    resetDemo() {
      const confirmed = window.confirm(
        'Clear all document repository records from this browser? ' +
        'This does not remove stored binary files.'
      );

      if (!confirmed) return;

      db = clone(EMPTY_STATE);
      save('Repository cleared', 'Document repository records were cleared.');

      tab = 'overview';
      departmentId = '';
      query = '';
      classification = 'All classifications';

      render();
      notify('Document repository metadata cleared.');
    }
  };

})();
