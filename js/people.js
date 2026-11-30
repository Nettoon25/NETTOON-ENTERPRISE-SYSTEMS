
/*
 * NEMS People & HR v0.6.0
 *
 * Central personnel identity and synchronized profile photographs.
 *
 * Department ownership:
 * - Integration owns the authoritative department directory.
 * - People & HR owns personnel records and department membership.
 * - Personnel records reference departments using departmentId.
 * - Department names are resolved dynamically through NEMSCore.
 *
 * Personnel photographs:
 * - Stored in IndexedDB.
 * - Indexed by permanent personnel ID.
 * - Static project photographs remain available as placeholders.
 *
 * Storage:
 * - Personnel data: nems-people-demo-v1
 * - Photographs: nems-people-images
 *
 * Demonstration data only.
 */

(function () {
  'use strict';

  const KEY = 'nems-people-demo-v1';
  const PHOTO_DB = 'nems-people-images';
  const PHOTO_STORE = 'profile-images';
  const VERSION = '0.6.0';

  /* ---------------------------------------------------------
     STATIC PROFILE PHOTOGRAPHS
  --------------------------------------------------------- */

  const profilePlaceholders = {
    'P-0001': './FOUNDER.png',
    'P-0002': './Nasri.png',
    'P-0005': './ANNASTACIA%20II.jpeg',
    'P-0007': './JACKY.jpeg',
    'P-0008': './Arwkings.png',
    'P-0009': './Kiema.jpeg',
    'P-0010': './Edgar%20HR.jpeg'
  };

  /* ---------------------------------------------------------
     INITIAL PERSONNEL DATA
     
     Department records are deliberately excluded.
     Integration is the sole department registry.
  --------------------------------------------------------- */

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
        departmentId: '',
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
        departmentId: '',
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
        departmentId: '',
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
        title: 'Project Manager',
        department: '',
        departmentId: '',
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
        departmentId: '',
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
        departmentId: '',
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
        departmentId: '',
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
        departmentId: '',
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
        title: 'Creator Onboarding Lead',
        department: 'Content & Partnerships',
        departmentId: '',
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
        departmentId: '',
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

    tasks: []
  };

  /* ---------------------------------------------------------
     UTILITIES
  --------------------------------------------------------- */

  const clone = value =>
    value == null ? value : JSON.parse(JSON.stringify(value));

  const clean = value => String(value ?? '').trim();

  const normalize = value =>
    clean(value).toLowerCase().replace(/\s+/g, ' ');

  const esc = value =>
    String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[character]));

  const content = () => document.getElementById('page-content');

  const notify = message => window.NEMSApp?.toast?.(message);

  const full = person =>
    `${person?.firstName || ''} ${person?.lastName || ''}`.trim();

  const initials = person =>
    `${person?.firstName?.[0] || ''}${person?.lastName?.[0] || ''}`
      .toUpperCase();

  const person = id =>
    db.people.find(item => item.id === id) || null;

  const nextId = () => {
    const highest = db.people.reduce((max, item) => {
      const number = Number(String(item.id || '').split('-')[1]) || 0;
      return Math.max(max, number);
    }, 0);

    return `P-${String(highest + 1).padStart(4, '0')}`;
  };

  const active = () =>
    db.people.filter(item => item.status === 'Active').length;

  const pending = () =>
    db.people.filter(item => item.status === 'Onboarding').length;

  const statusClass = status =>
    status === 'Active' ? 'status-active' :
    status === 'Onboarding' ? 'status-pending' :
    status === 'On leave' ? 'status-leave' :
    'status-inactive';

  /* ---------------------------------------------------------
     INTEGRATION DEPARTMENT API
  --------------------------------------------------------- */

  function core() {
    return window.NEMSCore || null;
  }

  function requireCore() {
    const api = core();

    if (!api || typeof api.departments !== 'function') {
      throw new Error(
        'The Integration department directory is unavailable. Load integration.js before people.js.'
      );
    }

    return api;
  }

  function departments(options = {}) {
    const api = core();

    if (!api || typeof api.departments !== 'function') {
      return [];
    }

    try {
      const result = api.departments({
        includeInactive: options.includeInactive === true
      });

      return Array.isArray(result) ? result : [];
    } catch (error) {
      console.error('[People & HR] Department retrieval failed:', error);
      return [];
    }
  }

  function getDepartmentById(id) {
    const departmentId = clean(id);
    if (!departmentId) return null;

    const api = core();

    if (typeof api?.getDepartmentById === 'function') {
      return api.getDepartmentById(departmentId);
    }

    return departments({
      includeInactive: true
    }).find(item => item.id === departmentId) || null;
  }

  function getDepartmentByName(name) {
    const value = normalize(name);
    if (!value) return null;

    const api = core();

    if (typeof api?.getDepartment === 'function') {
      return api.getDepartment(name);
    }

    return departments({
      includeInactive: true
    }).find(item => normalize(item.name) === value) || null;
  }

  function departmentIdOf(personRecord) {
    if (!personRecord) return '';

    const id = clean(personRecord.departmentId);

    if (id && getDepartmentById(id)) {
      return id;
    }

    return '';
  }

  function departmentOf(personRecord) {
    if (!personRecord) return null;

    const id = departmentIdOf(personRecord);

    return id ? getDepartmentById(id) : null;
  }

  function departmentName(personRecord) {
    const linked = departmentOf(personRecord);

    if (linked) {
      return linked.name;
    }

    return '';
  }

  function departmentLabel(personRecord) {
    const linked = departmentOf(personRecord);

    if (linked) {
      return linked.name;
    }

    if (personRecord?.legacyDepartmentName) {
      return `Unassigned — legacy: ${personRecord.legacyDepartmentName}`;
    }

    if (personRecord?.department && !personRecord?.departmentId) {
      return `Unassigned — legacy: ${personRecord.department}`;
    }

    return 'Unassigned';
  }

  function departmentMembers(departmentId) {
    const id = clean(departmentId);

    if (!id) return [];

    return db.people.filter(item => departmentIdOf(item) === id);
  }

  function members(departmentId) {
    return departmentMembers(departmentId);
  }

  function syncDepartmentSnapshot(personRecord) {
    if (!personRecord) return;

    const linked = departmentOf(personRecord);

    personRecord.departmentId = linked ? linked.id : '';
    personRecord.department = linked ? linked.name : '';
  }

  /* ---------------------------------------------------------
     PERSONNEL DATA LOADING AND MIGRATION
  --------------------------------------------------------- */

  function loadDatabase() {
    let stored = null;

    try {
      stored = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch (error) {
      console.error('[People & HR] Could not read personnel storage:', error);
    }

    if (!stored || typeof stored !== 'object') {
      stored = clone(seed);
    }

    if (!Array.isArray(stored.people)) {
      stored.people = clone(seed.people);
    }

    if (!Array.isArray(stored.tasks)) {
      stored.tasks = [];
    }

    /*
     * Old People & HR versions maintained a local departments
     * array. It is intentionally not restored or used.
     *
     * Integration is now the only department registry.
     */

    return {
      people: stored.people,
      tasks: stored.tasks,
      version: VERSION
    };
  }

  let db = loadDatabase();

  /*
   * Migrate legacy department names to stable Integration IDs.
   *
   * Exact department names are matched first.
   * Backend and Frontend are supported as unambiguous aliases
   * for Backend Development and Frontend Development.
   *
   * Ambiguous or missing matches remain unassigned.
   * No department is automatically created.
   */

  function resolveLegacyDepartment(name) {
    const value = normalize(name);

    if (!value) return null;

    const exact = getDepartmentByName(name);

    if (exact) return exact;

    const aliases = {
      'backend': 'Backend Development',
      'frontend': 'Frontend Development'
    };

    const alias = aliases[value];

    return alias ? getDepartmentByName(alias) : null;
  }

  function migratePerson(personRecord) {
    if (!personRecord || typeof personRecord !== 'object') {
      return null;
    }

    const p = personRecord;

    p.id = clean(p.id) || nextId();

    p.firstName = clean(p.firstName);
    p.lastName = clean(p.lastName);
    p.email = clean(p.email);
    p.phone = clean(p.phone);
    p.title = clean(p.title);

    p.status = clean(p.status) || 'Active';
    p.relationships = Array.isArray(p.relationships)
      ? p.relationships
      : [];

    p.professional = p.professional && typeof p.professional === 'object'
      ? p.professional
      : {};

    const existingId = clean(p.departmentId);

    if (existingId && getDepartmentById(existingId)) {
      const linked = getDepartmentById(existingId);

      p.departmentId = linked.id;
      p.department = linked.name;
      delete p.legacyDepartmentName;

      return p;
    }

    const legacyName = clean(
      p.legacyDepartmentName ||
      p.department
    );

    const matched = resolveLegacyDepartment(legacyName);

    if (matched) {
      p.departmentId = matched.id;
      p.department = matched.name;
      delete p.legacyDepartmentName;
    } else {
      p.departmentId = '';
      p.department = '';
      p.legacyDepartmentName = legacyName;
    }

    return p;
  }

  function migrateDatabase() {
    db.people = db.people
      .map(migratePerson)
      .filter(Boolean);

    db.tasks = db.tasks
      .filter(task => task && typeof task === 'object')
      .map(task => ({
        ...task,
        id: clean(task.id),
        personId: clean(task.personId),
        title: clean(task.title),
        done: task.done === true
      }));

    db.version = VERSION;
  }

  /* ---------------------------------------------------------
     PERSISTENCE AND ACTIVITY
  --------------------------------------------------------- */

  function save(options = {}) {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch (error) {
      console.error('[People & HR] Unable to save personnel records:', error);
      notify('Unable to save personnel data. Browser storage may be full.');
      return false;
    }

    if (!options.silent) {
      window.dispatchEvent(new CustomEvent('nems:people-updated'));

      window.dispatchEvent(new CustomEvent('nems:state-change', {
        detail: {
          module: 'people',
          version: VERSION
        }
      }));
    }

    return true;
  }

  function emit(action, detail, personRecord, options = {}) {
    const api = core();

    if (typeof api?.emit !== 'function') return null;

    const linked = personRecord
      ? departmentOf(personRecord)
      : null;

    return api.emit(
      'People & HR',
      action,
      detail,
      {
        entityType: options.entityType || 'person',
        entityId: personRecord?.id || options.entityId || '',
        targetId: options.targetId || '',
        departmentId: linked?.id || options.departmentId || '',
        department: linked?.name || ''
      }
    );
  }

  /* ---------------------------------------------------------
     PROFILE IMAGE STORAGE
  --------------------------------------------------------- */

  let photoDatabase = null;
  let photoDatabasePromise = null;

  const photoURLs = new Map();
  const photoLoads = new Map();

  let pendingPhotoBlob = null;
  let removePendingPhoto = false;
  let photoPreviewURL = null;

  function openPhotoDatabase() {
    if (photoDatabase) {
      return Promise.resolve(photoDatabase);
    }

    if (photoDatabasePromise) {
      return photoDatabasePromise;
    }

    photoDatabasePromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB is unavailable.'));
        return;
      }

      const request = indexedDB.open(PHOTO_DB, 1);

      request.onupgradeneeded = () => {
        const database = request.result;

        if (!database.objectStoreNames.contains(PHOTO_STORE)) {
          database.createObjectStore(PHOTO_STORE);
        }
      };

      request.onsuccess = () => {
        photoDatabase = request.result;

        photoDatabase.onversionchange = () => {
          photoDatabase.close();
          photoDatabase = null;
          photoDatabasePromise = null;
        };

        resolve(photoDatabase);
      };

      request.onerror = () => {
        photoDatabasePromise = null;
        reject(request.error);
      };

      request.onblocked = () => {
        console.warn('[People & HR] Photograph database upgrade is blocked.');
      };
    }).catch(error => {
      photoDatabasePromise = null;
      throw error;
    });

    return photoDatabasePromise;
  }

  async function storePhoto(personId, blob) {
    const id = clean(personId);

    if (!id || !(blob instanceof Blob)) {
      throw new Error('A valid personnel ID and image are required.');
    }

    const database = await openPhotoDatabase();

    await new Promise((resolve, reject) => {
      const transaction = database.transaction(PHOTO_STORE, 'readwrite');

      transaction.objectStore(PHOTO_STORE).put(blob, id);

      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });

    const previousURL = photoURLs.get(id);

    if (previousURL) {
      URL.revokeObjectURL(previousURL);
    }

    photoURLs.set(id, URL.createObjectURL(blob));
    photoLoads.delete(id);
  }

  async function readPhoto(personId) {
    const id = clean(personId);

    if (!id) return null;

    if (photoURLs.has(id)) {
      return photoURLs.get(id);
    }

    if (photoLoads.has(id)) {
      return photoLoads.get(id);
    }

    const load = (async () => {
      try {
        const database = await openPhotoDatabase();

        const blob = await new Promise((resolve, reject) => {
          const transaction = database.transaction(PHOTO_STORE, 'readonly');
          const request = transaction.objectStore(PHOTO_STORE).get(id);

          request.onsuccess = () => resolve(request.result || null);
          request.onerror = () => reject(request.error);
        });

        if (!blob) return null;

        const url = URL.createObjectURL(blob);

        photoURLs.set(id, url);

        return url;

      } catch (error) {
        console.error('[People & HR] Photograph loading failed:', error);
        return null;

      } finally {
        photoLoads.delete(id);
      }
    })();

    photoLoads.set(id, load);

    return load;
  }

  async function deletePhoto(personId) {
    const id = clean(personId);

    if (!id) return;

    const database = await openPhotoDatabase();

    await new Promise((resolve, reject) => {
      const transaction = database.transaction(PHOTO_STORE, 'readwrite');

      transaction.objectStore(PHOTO_STORE).delete(id);

      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });

    const previousURL = photoURLs.get(id);

    if (previousURL) {
      URL.revokeObjectURL(previousURL);
    }

    photoURLs.delete(id);
    photoLoads.delete(id);
  }

  function getPersonPhoto(personRecord) {
    if (!personRecord) return '';

    return photoURLs.get(personRecord.id) ||
      profilePlaceholders[personRecord.id] ||
      '';
  }

  function personProfileImage(personRecord, extraClass = '') {
    if (!personRecord) return '';

    const image = getPersonPhoto(personRecord);

    return `
      <span
        class="people-avatar person-avatar-image ${esc(extraClass)} ${image ? '' : 'has-fallback'}"
        data-person-photo="${esc(personRecord.id)}"
      >
        <img
          src="${esc(image)}"
          alt="${esc(full(personRecord))}"
          loading="lazy"
          referrerpolicy="no-referrer"
          onerror="this.remove();this.parentElement.classList.add('has-fallback')"
          ${image ? '' : 'hidden'}
        >
        <span class="avatar-fallback">${esc(initials(personRecord))}</span>
      </span>
    `;
  }

  async function hydrateProfileImages(root = document) {
    const elements = [
      ...root.querySelectorAll('[data-person-photo]')
    ];

    const ids = [
      ...new Set(elements.map(element => element.dataset.personPhoto))
    ];

    for (const id of ids) {
      const url = await readPhoto(id);

      if (!url) continue;

      document
        .querySelectorAll(`[data-person-photo="${CSS.escape(id)}"] img`)
        .forEach(image => {
          image.src = url;
          image.hidden = false;
          image.parentElement.classList.remove('has-fallback');
        });
    }
  }

  async function refreshPersonImages(id) {
    const p = person(id);

    if (!p) return;

    const url = await readPhoto(id);
    const fallback = profilePlaceholders[id] || '';
    const image = url || fallback;

    document
      .querySelectorAll(`[data-person-photo="${CSS.escape(id)}"]`)
      .forEach(wrapper => {
        let img = wrapper.querySelector('img');

        if (!img && image) {
          img = document.createElement('img');
          img.alt = full(p);
          wrapper.prepend(img);
        }

        if (img) {
          img.src = image;
          img.hidden = !image;
        }

        wrapper.classList.toggle('has-fallback', !image);
      });
  }

  /* ---------------------------------------------------------
     PAGE SHELL
  --------------------------------------------------------- */

  function shell(inner) {
    return `
      <div class="page-heading people-page-heading">
        <div>
          <div class="eyebrow">
            NEMS MODULE
            <span class="eyebrow-line"></span>
            PEOPLE OPERATIONS
          </div>
          <h1>People <em>&amp; HR.</em></h1>
          <p class="page-subtitle">
            Personnel records, onboarding, organizational relationships and people operations.
          </p>
        </div>

        <div class="heading-actions">
          <button class="button button-quiet" data-people-action="back">
            <span>Back to overview</span>
          </button>
          <button class="button button-primary" data-people-action="new">
            <span>New profile</span>
          </button>
        </div>
      </div>

      ${inner}

      <footer class="page-footer">
        <span><b>NETTOON</b> People &amp; HR</span>
        <span>Personnel workspace · ${VERSION}</span>
      </footer>
    `;
  }

  /* ---------------------------------------------------------
     PAGE RENDERING
  --------------------------------------------------------- */

  let tab = 'directory';
  let query = '';
  let statusFilter = 'All statuses';
  let departmentFilter = 'All departments';
  let selectedId = null;

  function render() {
    if (!content()) return;

    const directory = departments();

    const filtered = db.people.filter(p => {
      const linkedName = departmentName(p);
      const legacyName = p.legacyDepartmentName || '';

      const haystack = [
        full(p),
        p.email,
        p.title,
        linkedName,
        legacyName,
        p.id,
        ...(p.relationships || [])
      ].join(' ').toLowerCase();

      const matchesQuery =
        !query || haystack.includes(query.toLowerCase());

      const matchesStatus =
        statusFilter === 'All statuses' ||
        p.status === statusFilter;

      const matchesDepartment =
        departmentFilter === 'All departments' ||
        departmentIdOf(p) === departmentFilter;

      return matchesQuery && matchesStatus && matchesDepartment;
    });

    const tasksOpen = db.tasks.filter(task => !task.done).length;

    const inner = `
      <div class="people-metrics">
        <article class="people-metric">
          <span class="people-metric-label">TOTAL PEOPLE</span>
          <strong>${String(db.people.length).padStart(2, '0')}</strong>
          <small>Unique personnel identities</small>
        </article>

        <article class="people-metric">
          <span class="people-metric-label">ACTIVE</span>
          <strong>${String(active()).padStart(2, '0')}</strong>
          <small>Current active engagements</small>
        </article>

        <article class="people-metric">
          <span class="people-metric-label">ONBOARDING</span>
          <strong>${String(pending()).padStart(2, '0')}</strong>
          <small>People joining the company</small>
        </article>

        <article class="people-metric">
          <span class="people-metric-label">OPEN CHECKLIST ITEMS</span>
          <strong>${String(tasksOpen).padStart(2, '0')}</strong>
          <small>Across onboarding journeys</small>
        </article>
      </div>

      <div class="people-tabs" role="tablist" aria-label="People and HR sections">
        <button class="people-tab ${tab === 'directory' ? 'selected' : ''}" data-people-tab="directory">
          Directory <span>${db.people.length}</span>
        </button>

        <button class="people-tab ${tab === 'onboarding' ? 'selected' : ''}" data-people-tab="onboarding">
          Onboarding <span>${pending()}</span>
        </button>

        <button class="people-tab ${tab === 'organisation' ? 'selected' : ''}" data-people-tab="organisation">
          Organisation
        </button>

        <button class="people-tab ${tab === 'relationships' ? 'selected' : ''}" data-people-tab="relationships">
          Relationships
        </button>

        <button class="people-tab ${tab === 'departments' ? 'selected' : ''}" data-people-tab="departments">
          Departments <span>${directory.length}</span>
        </button>
      </div>

      ${
        tab === 'directory' ? renderDirectory(filtered) :
        tab === 'onboarding' ? renderOnboarding() :
        tab === 'organisation' ? renderOrganisation() :
        tab === 'relationships' ? renderRelationships() :
        renderDepartmentDirectory()
      }
    `;

    content().innerHTML = shell(inner);

    hydrateProfileImages(content());
  }

  /* ---------------------------------------------------------
     PERSONNEL DIRECTORY
  --------------------------------------------------------- */

  function renderDirectory(rows) {
    const directory = departments();

    return `
      <section class="panel people-directory-panel">
        <div class="people-section-head">
          <div>
            <div class="section-kicker">PERSONNEL REGISTER</div>
            <h2>People directory</h2>
            <p>One person record can hold multiple company relationships.</p>
          </div>

          <button class="button button-outline" data-people-action="export">
            Export CSV
          </button>
        </div>

        <div class="people-toolbar">
          <label class="people-search">
            <input
              id="people-search"
              type="search"
              placeholder="Search name, role, department or ID…"
              value="${esc(query)}"
            >
          </label>

          <select id="people-status">
            <option>All statuses</option>
            ${['Active', 'Onboarding', 'On leave', 'Inactive'].map(status => `
              <option ${statusFilter === status ? 'selected' : ''}>
                ${status}
              </option>
            `).join('')}
          </select>

          <select id="people-department">
            <option value="All departments">All departments</option>
            ${directory.map(department => `
              <option
                value="${esc(department.id)}"
                ${departmentFilter === department.id ? 'selected' : ''}
              >
                ${esc(department.name)}
              </option>
            `).join('')}
          </select>
        </div>

        <div class="people-table-wrap">
          <table class="people-table">
            <thead>
              <tr>
                <th>PERSON</th>
                <th>ROLE &amp; DEPARTMENT</th>
                <th>RELATIONSHIP</th>
                <th>START DATE</th>
                <th>STATUS</th>
                <th></th>
              </tr>
            </thead>

            <tbody>
              ${
                rows.length
                  ? rows.map(p => `
                    <tr>
                      <td>
                        <button
                          class="person-cell"
                          data-people-action="view"
                          data-id="${esc(p.id)}"
                        >
                          ${personProfileImage(p)}
                          <span class="person-cell-copy">
                            <strong>${esc(full(p))}</strong>
                            <small>${esc(p.id)} · ${esc(p.email)}</small>
                          </span>
                        </button>
                      </td>

                      <td>
                        <strong class="table-primary">${esc(p.title)}</strong>
                        <small class="table-secondary">${esc(departmentLabel(p))}</small>
                      </td>

                      <td>
                        <div class="relationship-pills">
                          ${(p.relationships || []).map(item => `
                            <span>${esc(item)}</span>
                          `).join('')}
                        </div>
                      </td>

                      <td>${esc(p.startDate || '—')}</td>

                      <td>
                        <span class="people-status ${statusClass(p.status)}">
                          ${esc(p.status)}
                        </span>
                      </td>

                      <td>
                        <button
                          class="row-more"
                          data-people-action="view"
                          data-id="${esc(p.id)}"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  `).join('')
                  : '<tr><td colspan="6" class="people-empty">No people match these filters.</td></tr>'
              }
            </tbody>
          </table>
        </div>

        <div class="people-table-foot">
          <span>Showing <b>${rows.length}</b> of <b>${db.people.length}</b> people</span>
          <span>Personnel records</span>
        </div>
      </section>
    `;
  }

  /* ---------------------------------------------------------
     ONBOARDING
  --------------------------------------------------------- */

  function renderOnboarding() {
    const rows = db.people.filter(p => p.status === 'Onboarding');

    return `
      <section class="people-two-col">
        <div class="panel">
          <div class="section-kicker">JOINER EXPERIENCE</div>
          <h2>Onboarding pipeline</h2>
          <p class="panel-subtitle">Track each new joiner's readiness.</p>

          ${
            rows.length
              ? rows.map(p => {
                  const tasks = db.tasks.filter(task => task.personId === p.id);
                  const done = tasks.filter(task => task.done).length;

                  return `
                    <button
                      class="onboard-person"
                      data-people-action="onboard-detail"
                      data-id="${esc(p.id)}"
                    >
                      ${personProfileImage(p)}

                      <span class="onboard-copy">
                        <strong>${esc(full(p))}</strong>
                        <small>${esc(p.title)} · Starts ${esc(p.startDate)}</small>

                        <span class="progress-track">
                          <i style="width:${tasks.length ? done / tasks.length * 100 : 0}%"></i>
                        </span>

                        <small>${done} of ${tasks.length} checklist items complete</small>
                      </span>
                    </button>
                  `;
                }).join('')
              : '<div class="people-empty-state"><strong>No active onboarding journeys</strong></div>'
          }
        </div>

        <div class="panel people-guidance">
          <div class="section-kicker">ONBOARDING STANDARD</div>
          <h2>A consistent first day.</h2>
          <p>Coordinate documentation, access, orientation and role clarity.</p>

          <ul>
            <li>Engagement documentation</li>
            <li>Access request and account provisioning</li>
            <li>Policies and company orientation</li>
            <li>Role expectations and first-month objectives</li>
          </ul>

          <button class="button button-outline full-width" data-people-action="new">
            Add a new joiner
          </button>
        </div>
      </section>
    `;
  }

  /* ---------------------------------------------------------
     ORGANISATION STRUCTURE
  --------------------------------------------------------- */

  function renderOrganisation() {
    const directory = departments();

    return `
      <section class="panel">
        <div class="people-section-head">
          <div>
            <div class="section-kicker">ORGANISATIONAL DESIGN</div>
            <h2>Organisational structure</h2>
            <p>Department structure and reporting relationships.</p>
          </div>

          <button class="button button-primary" data-people-tab="departments">
            Manage departments
          </button>
        </div>

        ${
          directory.length
            ? `<div class="department-grid">
                ${directory.map(d => {
                  const list = members(d.id);
                  const head = person(d.headId);

                  return `
                    <article class="department-card">
                      <div class="department-card-top">
                        <span>${String(list.length).padStart(2, '0')} PEOPLE</span>
                      </div>

                      <h3>${esc(d.name)}</h3>

                      <p>
                        ${list.filter(p => p.status === 'Active').length} active ·
                        ${list.filter(p => p.status === 'Onboarding').length} onboarding
                      </p>

                      <div class="department-members">
                        ${
                          head
                            ? `<strong>Department head: ${esc(full(head))}</strong>`
                            : '<small>No department head assigned</small>'
                        }

                        ${list.map(p => `
                          <button
                            class="department-person"
                            data-people-action="view"
                            data-id="${esc(p.id)}"
                          >
                            ${personProfileImage(p)}
                            <span>
                              ${esc(full(p))}
                              <small>${esc(p.title)}</small>
                            </span>
                          </button>
                        `).join('')}
                      </div>

                      <button
                        class="button button-outline full-width"
                        data-people-action="manage-department"
                        data-department-id="${esc(d.id)}"
                      >
                        Manage department
                      </button>
                    </article>
                  `;
                }).join('')}
              </div>`
            : `<div class="people-empty-state">
                <strong>No departments have been created.</strong>
                <p>Create departments in the organizational directory to establish the company structure.</p>
                <button class="button button-primary" data-people-tab="departments">
                  Open department directory
                </button>
              </div>`
        }
      </section>
    `;
  }

  /* ---------------------------------------------------------
     COMPANY RELATIONSHIPS
  --------------------------------------------------------- */

  function renderRelationships() {
    const kinds = [
      'Employee',
      'Director',
      'Shareholder',
      'Investor',
      'Contractor',
      'Intern',
      'Advisor'
    ];

    return `
      <section class="panel">
        <div class="section-kicker">COMPANY RELATIONSHIP REGISTER</div>
        <h2>People can hold more than one relationship.</h2>
        <p class="panel-subtitle">
          NEMS keeps the person identity separate from their legal, governance or working relationship with NETTOON.
        </p>

        <div class="relationship-type-grid">
          ${kinds.map(kind => {
            const count = db.people.filter(p =>
              (p.relationships || []).includes(kind)
            ).length;

            return `
              <article>
                <span>${esc(kind)}</span>
                <strong>${String(count).padStart(2, '0')}</strong>
                <small>Recorded relationships</small>
              </article>
            `;
          }).join('')}
        </div>

        <div class="relationship-note">
          <strong>Governance boundary</strong>
          <p>
            Director, shareholder and investor relationships are recorded here as relationship labels only.
            Formal appointments, share registers, beneficial ownership and resolutions belong in Governance.
          </p>
        </div>

        <button class="button button-primary" data-people-action="new">
          Create a person profile
        </button>
      </section>
    `;
  }

  /* ---------------------------------------------------------
     DEPARTMENT DIRECTORY
  --------------------------------------------------------- */

  function documentCount(departmentId, department) {
    const repository = window.NEMS_Documents;

    if (typeof repository?.departmentCount !== 'function') {
      return 0;
    }

    try {
      return repository.departmentCount(departmentId) ||
        repository.departmentCount(department.name) ||
        0;
    } catch (_) {
      return 0;
    }
  }

  function renderDepartmentDirectory() {
    const directory = departments({
      includeInactive: true
    });

    return `
      <section class="panel">
        <div class="people-section-head">
          <div>
            <div class="section-kicker">ORGANIZATIONAL DIRECTORY</div>
            <h2>Department directory</h2>
            <p>
              Department records are centrally managed by the NEMS Integration layer.
              People &amp; HR manages membership and department leadership.
            </p>
          </div>

          <div class="heading-actions">
            <span class="count-pill">${directory.length} DEPARTMENTS</span>
            <button class="button button-primary" data-people-action="add-department">
              Add department
            </button>
          </div>
        </div>

        ${
          directory.length
            ? `<div class="department-grid">
                ${directory.map(d => {
                  const list = members(d.id);
                  const head = person(d.headId);
                  const inactive = d.status === 'Inactive';

                  return `
                    <article class="department-card ${inactive ? 'department-inactive' : ''}">
                      <div class="department-card-top">
                        <span>${String(list.length).padStart(2, '0')} MEMBERS</span>
                        <span class="people-status ${inactive ? 'status-inactive' : 'status-active'}">
                          ${esc(d.status)}
                        </span>
                      </div>

                      <h3>${esc(d.name)}</h3>

                      <p>${esc(d.description || 'No department description.')}</p>

                      <div class="department-members">
                        ${
                          head
                            ? `<strong>Head: ${esc(full(head))}</strong>`
                            : '<small>Department head not assigned</small>'
                        }

                        ${
                          list.length
                            ? list.map(p => `
                              <div class="department-member-row">
                                <button
                                  class="department-person"
                                  data-people-action="view"
                                  data-id="${esc(p.id)}"
                                >
                                  ${personProfileImage(p)}
                                  <span>
                                    ${esc(full(p))}
                                    <small>${esc(p.title)}</small>
                                  </span>
                                </button>

                                <button
                                  class="row-more"
                                  title="Remove from department"
                                  data-people-action="remove-member"
                                  data-id="${esc(p.id)}"
                                  data-department-id="${esc(d.id)}"
                                >
                                  Remove
                                </button>
                              </div>
                            `).join('')
                            : '<small>No members assigned.</small>'
                        }
                      </div>

                      <div class="department-management-actions">
                        <button
                          class="button button-outline"
                          data-people-action="add-member"
                          data-department-id="${esc(d.id)}"
                          ${inactive ? 'disabled' : ''}
                        >
                          Add person
                        </button>

                        <button
                          class="button button-quiet"
                          data-people-action="manage-department"
                          data-department-id="${esc(d.id)}"
                        >
                          Manage
                        </button>
                      </div>

                      <div class="department-repository-link">
                        <span>${documentCount(d.id, d)} repository records</span>

                        <button
                          data-people-action="department-docs"
                          data-department-id="${esc(d.id)}"
                        >
                          Open repository
                        </button>
                      </div>
                    </article>
                  `;
                }).join('')}
              </div>`
            : `<div class="people-empty-state">
                <strong>No departments have been created.</strong>
                <p>The department directory is empty. Create your first department to begin assigning personnel.</p>
                <button class="button button-primary" data-people-action="add-department">
                  Create first department
                </button>
              </div>`
        }
      </section>
    `;
  }

  /* ---------------------------------------------------------
     PROFILE VIEW
  --------------------------------------------------------- */

  function openProfile(id) {
    const p = person(id);

    if (!p) return;

    selectedId = id;

    document.getElementById('people-modal')?.remove();

    const tasks = db.tasks.filter(task => task.personId === id);
    const professional = p.professional || {};
    const linkedDepartment = departmentOf(p);
    const linkedDepartmentName = departmentLabel(p);

    const repositoryCount = linkedDepartment
      ? documentCount(linkedDepartment.id, linkedDepartment)
      : 0;

    const modal = document.createElement('div');

    modal.id = 'people-modal';
    modal.className = 'people-modal-backdrop';

    modal.innerHTML = `
      <section class="people-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title">
        <div class="people-modal-head">
          <div>
            <div class="section-kicker">PERSONNEL RECORD · ${esc(p.id)}</div>
            <h2 id="profile-title">${esc(full(p))}</h2>
            <p>${esc(p.title)} · ${esc(linkedDepartmentName)}</p>
          </div>

          <button class="modal-close" data-people-action="close">Close</button>
        </div>

        <div class="profile-summary">
          ${personProfileImage(p, 'avatar-large')}

          <div>
            <span class="people-status ${statusClass(p.status)}">
              ${esc(p.status)}
            </span>
            <p>${(p.relationships || []).map(esc).join(' · ')}</p>
          </div>

          <button
            class="button button-outline"
            data-people-action="edit"
            data-id="${esc(p.id)}"
          >
            Edit profile
          </button>
        </div>

        <div class="profile-detail-grid">
          <div><small>PERSONNEL ID</small><strong>${esc(p.id)}</strong></div>
          <div><small>WORK EMAIL</small><strong>${esc(p.email)}</strong></div>
          <div><small>PHONE</small><strong>${esc(p.phone || '—')}</strong></div>
          <div><small>EMPLOYMENT TYPE</small><strong>${esc(p.employmentType || '—')}</strong></div>
          <div><small>START DATE</small><strong>${esc(p.startDate || '—')}</strong></div>
          <div><small>LOCATION</small><strong>${esc(p.location || '—')}</strong></div>
          <div>
            <small>REPORTS TO</small>
            <strong>${esc(person(p.manager) ? full(person(p.manager)) : 'Not assigned')}</strong>
          </div>
          <div><small>DEPARTMENT</small><strong>${esc(linkedDepartmentName)}</strong></div>
        </div>

        ${
          p.legacyDepartmentName
            ? `<div class="relationship-note">
                <strong>Legacy department assignment requires reconciliation</strong>
                <p>${esc(p.legacyDepartmentName)} is retained as historical information. Assign this person to a current department when appropriate.</p>
              </div>`
            : ''
        }

        <div class="profile-notes">
          <small>ROLE NOTES</small>
          <p>${esc(p.notes || 'No notes added.')}</p>
        </div>

        <div class="professional-profile">
          <div class="section-kicker">PROFESSIONAL PROFILE</div>
          <h3>Skills, expertise &amp; experience</h3>

          <div class="profile-detail-grid">
            <div>
              <small>SPECIALIZATION</small>
              <strong>${esc(professional.specialization || 'Not recorded')}</strong>
            </div>

            <div>
              <small>EXPERIENCE</small>
              <strong>${esc(professional.experience || 'Not recorded')}</strong>
            </div>

            <div>
              <small>QUALIFICATIONS</small>
              <strong>${esc((professional.qualifications || []).join(', ') || 'Not recorded')}</strong>
            </div>

            <div>
              <small>CERTIFICATIONS</small>
              <strong>${esc((professional.certifications || []).join(', ') || 'Not recorded')}</strong>
            </div>
          </div>

          <div class="professional-list">
            <small>TECHNOLOGY STACK / SKILLS</small>

            ${
              (professional.skills || []).length
                ? professional.skills.map(skill => `
                  <span class="professional-skill">
                    ${esc(skill.name)}
                    <b>${esc(skill.level)}</b>
                  </span>
                `).join('')
                : '<p>No skills recorded.</p>'
            }
          </div>

          <div class="professional-list">
            <small>PROJECTS &amp; RESPONSIBILITIES</small>
            <p>${esc((professional.projects || []).join(' · ') || 'Not recorded')}</p>
          </div>

          <div class="professional-list">
            <small>DEVELOPMENT GOALS</small>
            <p>${esc(professional.developmentGoals || 'Not recorded')}</p>
          </div>

          <button
            class="button button-outline"
            data-people-action="edit-professional"
            data-id="${esc(p.id)}"
          >
            Edit professional profile
          </button>
        </div>

        <div class="profile-repository-access">
          <div>
            <div class="section-kicker">DEPARTMENT REPOSITORY</div>
            <strong>${esc(linkedDepartmentName)} workspace</strong>
            <small>
              ${repositoryCount} indexed records.
              Record-level permissions still apply.
            </small>
          </div>

          ${
            linkedDepartment
              ? `<button
                  class="button button-outline"
                  data-people-action="department-docs"
                  data-department-id="${esc(linkedDepartment.id)}"
                >
                  Open records
                </button>`
              : '<small>No current department assignment.</small>'
          }
        </div>

        ${
          tasks.length
            ? `<div class="profile-onboarding">
                <div class="section-kicker">ONBOARDING CHECKLIST</div>

                ${tasks.map(task => `
                  <label>
                    <input
                      type="checkbox"
                      data-task="${esc(task.id)}"
                      ${task.done ? 'checked' : ''}
                    >
                    <span>${esc(task.title)}</span>
                  </label>
                `).join('')}
              </div>`
            : ''
        }

        <div class="people-modal-foot">
          <button class="button button-quiet" data-people-action="close">Close</button>

          <button
            class="button button-primary"
            data-people-action="edit"
            data-id="${esc(p.id)}"
          >
            Edit person record
          </button>
        </div>
      </section>
    `;

    document.body.appendChild(modal);

    hydrateProfileImages(modal);
  }

  /* ---------------------------------------------------------
     PROFILE IMAGE EDITOR
  --------------------------------------------------------- */

  function profileImageEditor(p) {
    const hasPhoto = !!(p?.photoStored || pendingPhotoBlob);

    return `
      <div class="profile-image-editor">
        <div class="form-section-label">PROFILE IMAGE</div>

        <div class="profile-image-editor-content">
          <div class="profile-image-preview ${hasPhoto ? 'has-photo' : ''}" data-photo-preview>
            ${
              p
                ? personProfileImage(p, 'avatar-large')
                : `<span class="people-avatar person-avatar-image avatar-large has-fallback">
                    <span class="avatar-fallback">NEW</span>
                  </span>`
            }

            <button
              type="button"
              class="profile-photo-remove"
              data-people-action="remove-photo"
              aria-label="Remove profile image"
              title="Remove profile image"
              ${hasPhoto ? '' : 'hidden'}
            >
              <img
                src="https://api.iconify.design/lucide/x.svg?color=%23ffffff"
                alt=""
                aria-hidden="true"
              >
            </button>
          </div>

          <div class="profile-image-controls">
            <strong>Personnel photograph</strong>

            <p>
              Upload a profile image. It will automatically appear throughout the People &amp; HR module.
            </p>

            <label class="button button-outline profile-upload-button">
              Upload or replace image

              <input
                type="file"
                id="person-photo-input"
                accept="image/jpeg,image/png,image/webp"
                hidden
              >
            </label>

            <small>Accepted formats: JPG, PNG and WebP. Maximum size: 5 MB.</small>
            <small class="profile-photo-status" data-photo-status></small>
          </div>
        </div>
      </div>
    `;
  }

  /* ---------------------------------------------------------
     PERSON FORM
  --------------------------------------------------------- */

  function formModal(id, defaultDepartmentId = '') {
    document.getElementById('people-modal')?.remove();

    const p = id ? person(id) : null;
    const directory = departments();

    const currentDepartmentId = p
      ? departmentIdOf(p)
      : clean(defaultDepartmentId);

    const legacyName = p?.legacyDepartmentName ||
      (p?.department && !currentDepartmentId ? p.department : '');

    const professional = p?.professional || {};

    pendingPhotoBlob = null;
    removePendingPhoto = false;

    if (photoPreviewURL) {
      URL.revokeObjectURL(photoPreviewURL);
      photoPreviewURL = null;
    }

    const modal = document.createElement('div');

    modal.id = 'people-modal';
    modal.className = 'people-modal-backdrop';

    modal.innerHTML = `
      <section class="people-modal people-form-modal" role="dialog" aria-modal="true" aria-labelledby="person-form-title">
        <div class="people-modal-head">
          <div>
            <div class="section-kicker">
              ${p ? 'UPDATE PERSONNEL RECORD' : 'PEOPLE & HR · NEW RECORD'}
            </div>

            <h2 id="person-form-title">
              ${p ? 'Edit profile' : 'Create a person profile'}
            </h2>

            <p>
              Maintain one central personnel identity and extend it with department-specific expertise.
            </p>
          </div>

          <button class="modal-close" data-people-action="close">Close</button>
        </div>

        <form id="person-form" data-id="${esc(p?.id || '')}">
          ${
            p
              ? `<div class="person-identity-reference">
                  <small>PERMANENT PERSONNEL ID</small>
                  <strong>${esc(p.id)}</strong>
                  <span>Your profile image is linked to this ID and remains associated with this record.</span>
                </div>`
              : ''
          }

          ${profileImageEditor(p)}

          <div class="form-section-label">PERSON DETAILS</div>

          <div class="people-form-grid">
            <label>
              First name *
              <input name="firstName" required maxlength="60" value="${esc(p?.firstName || '')}">
            </label>

            <label>
              Last name *
              <input name="lastName" required maxlength="60" value="${esc(p?.lastName || '')}">
            </label>

            <label>
              Work email *
              <input name="email" type="email" required maxlength="120" value="${esc(p?.email || '')}">
            </label>

            <label>
              Phone
              <input name="phone" maxlength="30" value="${esc(p?.phone || '')}">
            </label>

            <label>
              Job title / role *
              <input name="title" required maxlength="100" value="${esc(p?.title || '')}">
            </label>

            <label>
              Department
              <select name="departmentId">
                <option value="">No department assigned</option>

                ${
                  legacyName && !currentDepartmentId
                    ? `<option value="" selected disabled>
                        Unassigned — legacy: ${esc(legacyName)}
                      </option>`
                    : ''
                }

                ${directory.map(d => `
                  <option
                    value="${esc(d.id)}"
                    ${currentDepartmentId === d.id ? 'selected' : ''}
                  >
                    ${esc(d.name)}${d.status === 'Inactive' ? ' (Inactive)' : ''}
                  </option>
                `).join('')}
              </select>

              ${
                legacyName && !currentDepartmentId
                  ? `<small class="field-hint">
                      Historical assignment: ${esc(legacyName)}. Select a current department only after confirming the correct assignment.
                    </small>`
                  : ''
              }
            </label>

            <label>
              Engagement type
              <select name="employmentType">
                ${[
                  'Full-time',
                  'Part-time',
                  'Contract',
                  'Internship',
                  'Advisor',
                  'Volunteer',
                  'Other'
                ].map(value => `
                  <option ${p?.employmentType === value ? 'selected' : ''}>
                    ${value}
                  </option>
                `).join('')}
              </select>
            </label>

            <label>
              Record status
              <select name="status">
                ${['Active', 'Onboarding', 'On leave', 'Inactive'].map(value => `
                  <option ${p?.status === value ? 'selected' : ''}>
                    ${value}
                  </option>
                `).join('')}
              </select>
            </label>

            <label>
              Start / effective date
              <input
                name="startDate"
                type="date"
                value="${esc(p?.startDate || new Date().toISOString().slice(0, 10))}"
              >
            </label>

            <label>
              Work location
              <input
                name="location"
                maxlength="100"
                value="${esc(p?.location || 'Nairobi, Kenya')}"
              >
            </label>

            <label>
              Reports to
              <select name="manager">
                <option value="">No reporting manager</option>

                ${db.people.filter(item => item.id !== id).map(item => `
                  <option
                    value="${esc(item.id)}"
                    ${p?.manager === item.id ? 'selected' : ''}
                  >
                    ${esc(full(item))}
                  </option>
                `).join('')}
              </select>
            </label>
          </div>

          <div class="form-section-label">COMPANY RELATIONSHIPS *</div>

          <div class="relationship-checks">
            ${[
              'Employee',
              'Director',
              'Shareholder',
              'Investor',
              'Contractor',
              'Intern',
              'Advisor'
            ].map(value => `
              <label>
                <input
                  type="checkbox"
                  name="relationships"
                  value="${value}"
                  ${(p?.relationships || ['Employee']).includes(value) ? 'checked' : ''}
                >
                ${value}
              </label>
            `).join('')}
          </div>

          <div class="form-section-label">PROFESSIONAL / DEPARTMENT PROFILE</div>

          <div class="people-form-grid">
            <label>
              Specialization
              <input
                name="specialization"
                maxlength="120"
                value="${esc(professional.specialization || '')}"
              >
            </label>

            <label>
              Experience
              <input
                name="experience"
                maxlength="160"
                value="${esc(professional.experience || '')}"
              >
            </label>

            <label>
              Technology stack / skills
              <textarea name="skills" rows="3" placeholder="TypeScript: Advanced&#10;React: Intermediate">${esc(
                (professional.skills || []).map(skill =>
                  `${skill.name}: ${skill.level}`
                ).join('\n')
              )}</textarea>
            </label>

            <label>
              Projects / responsibilities
              <textarea name="projects" rows="3">${esc(
                (professional.projects || []).join('\n')
              )}</textarea>
            </label>

            <label>
              Qualifications
              <textarea name="qualifications" rows="2">${esc(
                (professional.qualifications || []).join('\n')
              )}</textarea>
            </label>

            <label>
              Certifications
              <textarea name="certifications" rows="2">${esc(
                (professional.certifications || []).join('\n')
              )}</textarea>
            </label>

            <label class="people-notes-label">
              Development goals
              <textarea name="developmentGoals" rows="2">${esc(
                professional.developmentGoals || ''
              )}</textarea>
            </label>
          </div>

          <label class="people-notes-label">
            Role notes
            <textarea name="notes" rows="3" maxlength="1000">${esc(p?.notes || '')}</textarea>
          </label>

          <div class="people-form-foot">
            <button type="button" class="button button-quiet" data-people-action="close">
              Cancel
            </button>

            <button class="button button-primary" type="submit">
              ${p ? 'Save changes' : 'Create profile'}
            </button>
          </div>

          <p class="form-demo-warning">
            Demo only. Do not enter real personal, medical, financial or confidential information.
          </p>
        </form>
      </section>
    `;

    document.body.appendChild(modal);

    modal.querySelector('input[name="firstName"]')?.focus();

    hydrateProfileImages(modal);
  }

  /* ---------------------------------------------------------
     DEPARTMENT CREATION
  --------------------------------------------------------- */

  function departmentModal() {
    document.getElementById('department-modal')?.remove();

    const modal = document.createElement('div');

    modal.className = 'people-modal-backdrop';
    modal.id = 'department-modal';

    modal.innerHTML = `
      <section class="people-modal" role="dialog" aria-modal="true">
        <div class="people-modal-head">
          <div>
            <div class="section-kicker">ORGANIZATIONAL DIRECTORY</div>
            <h2>Add a department</h2>
            <p>Create a department in the central organizational directory.</p>
          </div>

          <button class="modal-close" data-people-action="close-department">
            Close
          </button>
        </div>

        <form id="department-form">
          <div class="people-form-grid">
            <label>
              Department name *
              <input name="name" required maxlength="80">
            </label>

            <label>
              Department code
              <input name="code" maxlength="24">
            </label>

            <label class="people-notes-label">
              Description
              <textarea name="description" rows="3"></textarea>
            </label>
          </div>

          <div class="people-form-foot">
            <button type="button" class="button button-quiet" data-people-action="close-department">
              Cancel
            </button>

            <button class="button button-primary" type="submit">
              Create department
            </button>
          </div>
        </form>
      </section>
    `;

    document.body.appendChild(modal);

    modal.querySelector('input[name="name"]')?.focus();
  }

  /* ---------------------------------------------------------
     DEPARTMENT MANAGEMENT
  --------------------------------------------------------- */

  function departmentManagement(id) {
    const d = getDepartmentById(id);

    if (!d) {
      notify('Department could not be found.');
      return;
    }

    document.getElementById('department-modal')?.remove();

    const list = members(d.id);
    const head = person(d.headId);

    const modal = document.createElement('div');

    modal.id = 'department-modal';
    modal.className = 'people-modal-backdrop';

    modal.innerHTML = `
      <section class="people-modal" role="dialog" aria-modal="true">
        <div class="people-modal-head">
          <div>
            <div class="section-kicker">
              DEPARTMENT MANAGEMENT · ${esc(d.code || 'NO CODE')}
            </div>

            <h2>${esc(d.name)}</h2>
            <p>${esc(d.description || 'No description recorded.')}</p>
          </div>

          <button class="modal-close" data-people-action="close-department">
            Close
          </button>
        </div>

        <div class="profile-detail-grid">
          <div><small>MEMBERS</small><strong>${list.length}</strong></div>
          <div>
            <small>DEPARTMENT HEAD</small>
            <strong>${esc(head ? full(head) : 'Not assigned')}</strong>
          </div>
          <div><small>STATUS</small><strong>${esc(d.status)}</strong></div>
        </div>

        <div class="form-section-label">DEPARTMENT SETTINGS</div>

        <form id="department-edit-form" data-id="${esc(d.id)}">
          <div class="people-form-grid">
            <label>
              Department name
              <input name="name" required maxlength="80" value="${esc(d.name)}">
            </label>

            <label>
              Department code
              <input name="code" maxlength="24" value="${esc(d.code || '')}">
            </label>

            <label>
              Department status
              <select name="status">
                <option value="Active" ${d.status === 'Active' ? 'selected' : ''}>Active</option>
                <option value="Inactive" ${d.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
              </select>
            </label>

            <label>
              Department head
              <select name="headId">
                <option value="">Not assigned</option>

                ${list.map(p => `
                  <option
                    value="${esc(p.id)}"
                    ${d.headId === p.id ? 'selected' : ''}
                  >
                    ${esc(full(p))}
                  </option>
                `).join('')}
              </select>
            </label>

            <label class="people-notes-label">
              Description
              <textarea name="description" rows="3">${esc(d.description || '')}</textarea>
            </label>
          </div>

          <div class="people-form-foot">
            <button class="button button-quiet" type="button" data-people-action="close-department">
              Cancel
            </button>

            <button class="button button-primary" type="submit">
              Save department
            </button>
          </div>
        </form>

        <div class="people-modal-foot">
          <button
            class="button button-outline"
            data-people-action="add-member"
            data-department-id="${esc(d.id)}"
            ${d.status === 'Inactive' ? 'disabled' : ''}
          >
            Add existing person
          </button>

          <button
            class="button button-outline"
            data-people-action="new-in-department"
            data-department-id="${esc(d.id)}"
            ${d.status === 'Inactive' ? 'disabled' : ''}
          >
            Register new person
          </button>
        </div>

        <p class="form-demo-warning">
          Deactivating a department does not delete its members or their personnel records.
        </p>
      </section>
    `;

    document.body.appendChild(modal);
  }

  /* ---------------------------------------------------------
     ADD EXISTING PERSON TO DEPARTMENT
  --------------------------------------------------------- */

  function addMemberModal(departmentId) {
    const d = getDepartmentById(departmentId);

    if (!d || d.status !== 'Active') {
      notify('An active department is required.');
      return;
    }

    const available = db.people.filter(p =>
      departmentIdOf(p) !== d.id
    );

    if (!available.length) {
      notify('All existing people are already assigned to this department.');
      return;
    }

    document.getElementById('department-modal')?.remove();

    const modal = document.createElement('div');

    modal.id = 'department-modal';
    modal.className = 'people-modal-backdrop';

    modal.innerHTML = `
      <section class="people-modal" role="dialog" aria-modal="true">
        <div class="people-modal-head">
          <div>
            <div class="section-kicker">DEPARTMENT MEMBERSHIP</div>
            <h2>Add an existing person</h2>
            <p>Assign an existing personnel identity to ${esc(d.name)}.</p>
          </div>

          <button class="modal-close" data-people-action="close-department">
            Close
          </button>
        </div>

        <form id="member-form" data-department-id="${esc(d.id)}">
          <label>
            Choose person
            <select name="personId" required>
              ${available.map(p => `
                <option value="${esc(p.id)}">
                  ${esc(full(p))} · ${esc(p.title)}
                </option>
              `).join('')}
            </select>
          </label>

          <div class="people-form-foot">
            <button type="button" class="button button-quiet" data-people-action="close-department">
              Cancel
            </button>

            <button class="button button-primary" type="submit">
              Assign to department
            </button>
          </div>
        </form>
      </section>
    `;

    document.body.appendChild(modal);
  }

  /* ---------------------------------------------------------
     REMOVE DEPARTMENT MEMBERSHIP
  --------------------------------------------------------- */

  function removeMember(id, departmentId) {
    const p = person(id);
    const d = getDepartmentById(departmentId);

    if (!p || !d || departmentIdOf(p) !== d.id) {
      return;
    }

    p.departmentId = '';
    p.department = '';
    delete p.legacyDepartmentName;

    if (d.headId === p.id) {
      try {
        requireCore().updateDepartment(d.id, {
          headId: ''
        });
      } catch (error) {
        console.error('[People & HR] Department head update failed:', error);
      }
    }

    save();

    emit(
      'Department membership removed',
      `${full(p)} removed from ${d.name}`,
      p,
      {
        entityType: 'department-membership',
        targetId: d.id
      }
    );

    notify('Department assignment removed. Personnel record retained.');

    render();
  }

  /* ---------------------------------------------------------
     FORM PARSING
  --------------------------------------------------------- */

  function parseLines(value) {
    return String(value || '')
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean);
  }

  function parseSkills(value) {
    return parseLines(value)
      .map(line => {
        const parts = line.split(':');

        return {
          name: parts[0].trim(),
          level: (parts[1] || 'Not assessed').trim()
        };
      })
      .filter(skill => skill.name);
  }

  /* ---------------------------------------------------------
     ONBOARDING TASK CREATION
  --------------------------------------------------------- */

  function createOnboardingTasks(personId) {
    const defaults = [
      'Issue engagement documentation',
      'Create system access request',
      'Share company policies',
      'Complete role orientation',
      'Confirm first-month objectives'
    ];

    const categories = [
      'Documentation',
      'Access',
      'Orientation',
      'Orientation',
      'Performance'
    ];

    defaults.forEach((title, index) => {
      const taskId = `${personId}-T${index + 1}`;

      if (db.tasks.some(task => task.id === taskId)) {
        return;
      }

      db.tasks.push({
        id: taskId,
        personId,
        title,
        category: categories[index],
        done: false
      });
    });
  }

  /* ---------------------------------------------------------
     CSV EXPORT
  --------------------------------------------------------- */

  function exportCSV() {
    const columns = [
      'ID',
      'First name',
      'Last name',
      'Email',
      'Phone',
      'Title',
      'Department',
      'Department ID',
      'Engagement type',
      'Status',
      'Start date',
      'Location',
      'Manager ID',
      'Relationships',
      'Specialization',
      'Experience',
      'Skills',
      'Projects',
      'Qualifications',
      'Certifications',
      'Development goals'
    ];

    const rows = db.people.map(p => [
      p.id,
      p.firstName,
      p.lastName,
      p.email,
      p.phone,
      p.title,
      departmentLabel(p),
      departmentIdOf(p),
      p.employmentType,
      p.status,
      p.startDate,
      p.location,
      p.manager,
      (p.relationships || []).join('; '),
      p.professional?.specialization,
      p.professional?.experience,
      (p.professional?.skills || []).map(skill =>
        `${skill.name}: ${skill.level}`
      ).join('; '),
      (p.professional?.projects || []).join('; '),
      (p.professional?.qualifications || []).join('; '),
      (p.professional?.certifications || []).join('; '),
      p.professional?.developmentGoals
    ]);

    const csv = [columns, ...rows]
      .map(row => row.map(value =>
        '"' + String(value ?? '').replace(/"/g, '""') + '"'
      ).join(','))
      .join('\r\n');

    const url = URL.createObjectURL(
      new Blob([csv], {
        type: 'text/csv;charset=utf-8'
      })
    );

    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = 'nems-people-register-demo.csv';
    anchor.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    notify('People register exported as CSV.');
  }

  /* ---------------------------------------------------------
     PHOTO INPUT
  --------------------------------------------------------- */

  document.addEventListener('change', event => {
    if (event.target.id !== 'person-photo-input') return;

    const file = event.target.files?.[0];

    if (!file) return;

    const status = document.querySelector('[data-photo-status]');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('Choose a JPG, PNG or WebP image.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      notify('Profile images must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }

    pendingPhotoBlob = file;
    removePendingPhoto = false;

    if (photoPreviewURL) {
      URL.revokeObjectURL(photoPreviewURL);
    }

    photoPreviewURL = URL.createObjectURL(file);

    const preview = document.querySelector('[data-photo-preview]');
    const form = document.getElementById('person-form');
    const p = person(form?.dataset.id);
    const fallback = p ? initials(p) : 'NEW';

    if (preview) {
      const avatar = preview.querySelector('.people-avatar');

      if (avatar) {
        avatar.outerHTML = `
          <span class="people-avatar person-avatar-image avatar-large">
            <img
              src="${esc(photoPreviewURL)}"
              alt="New profile image"
              onerror="this.remove();this.parentElement.classList.add('has-fallback')"
            >
            <span class="avatar-fallback">${esc(fallback)}</span>
          </span>
        `;
      }

      preview.classList.add('has-photo');

      const removeButton = preview.querySelector('.profile-photo-remove');

      if (removeButton) {
        removeButton.hidden = false;
      }
    }

    if (status) {
      status.textContent = 'New image selected. Save changes to apply it.';
    }
  });

  /* ---------------------------------------------------------
     CLICK EVENTS
  --------------------------------------------------------- */

  document.addEventListener('click', event => {
    const tabButton = event.target.closest('[data-people-tab]');

    if (tabButton) {
      tab = tabButton.dataset.peopleTab;
      selectedId = null;
      render();
      return;
    }

    const button = event.target.closest('[data-people-action]');

    if (!button) return;

    const action = button.dataset.peopleAction;
    const id = button.dataset.id;
    const departmentId = button.dataset.departmentId;

    if (action === 'remove-photo') {
      event.preventDefault();

      pendingPhotoBlob = null;
      removePendingPhoto = true;

      if (photoPreviewURL) {
        URL.revokeObjectURL(photoPreviewURL);
        photoPreviewURL = null;
      }

      const p = person(
        document.getElementById('person-form')?.dataset.id
      );

      const preview = document.querySelector('[data-photo-preview]');

      if (preview) {
        preview.innerHTML = p
          ? `<span class="people-avatar person-avatar-image avatar-large has-fallback">
               <span class="avatar-fallback">${esc(initials(p))}</span>
             </span>`
          : `<span class="people-avatar person-avatar-image avatar-large has-fallback">
               <span class="avatar-fallback">NEW</span>
             </span>`;
      }

      const status = document.querySelector('[data-photo-status]');

      if (status) {
        status.textContent = 'Image will be removed when you save the record.';
      }

      return;
    }

    if (action === 'back') {
      window.NEMSNavigation?.showPage?.('dashboard');
      return;
    }

    if (action === 'new') {
      formModal();
      return;
    }

    if (action === 'new-in-department') {
      document.getElementById('department-modal')?.remove();
      formModal(null, departmentId);
      return;
    }

    if (action === 'view' || action === 'onboard-detail') {
      openProfile(id);
      return;
    }

    if (action === 'edit' || action === 'edit-professional') {
      formModal(id);
      return;
    }

    if (action === 'close') {
      closePeopleModal();
      return;
    }

    if (action === 'close-department') {
      document.getElementById('department-modal')?.remove();
      return;
    }

    if (action === 'export') {
      exportCSV();
      return;
    }

    if (action === 'department-docs') {
      if (!departmentId) {
        notify('This person or department has no current department assignment.');
        return;
      }

      window.NEMS_Documents?.openDepartment?.(departmentId);
      window.NEMSNavigation?.showPage?.('documents');
      return;
    }

    if (action === 'add-department') {
      departmentModal();
      return;
    }

    if (action === 'manage-department') {
      departmentManagement(departmentId);
      return;
    }

    if (action === 'add-member') {
      addMemberModal(departmentId);
      return;
    }

    if (action === 'remove-member') {
      removeMember(id, departmentId);
      return;
    }
  });

  function closePeopleModal() {
    document.getElementById('people-modal')?.remove();

    selectedId = null;
    pendingPhotoBlob = null;
    removePendingPhoto = false;

    if (photoPreviewURL) {
      URL.revokeObjectURL(photoPreviewURL);
      photoPreviewURL = null;
    }
  }

  /* ---------------------------------------------------------
     SEARCH
  --------------------------------------------------------- */

  document.addEventListener('input', event => {
    if (event.target.id !== 'people-search') return;

    query = event.target.value;

    const position = event.target.selectionStart;

    render();

    const input = document.getElementById('people-search');

    if (input) {
      input.focus();
      input.setSelectionRange(position, position);
    }
  });

  /* ---------------------------------------------------------
     FILTERS AND ONBOARDING CHECKLIST
  --------------------------------------------------------- */

  document.addEventListener('change', event => {
    if (event.target.id === 'people-status') {
      statusFilter = event.target.value;
      render();
      return;
    }

    if (event.target.id === 'people-department') {
      departmentFilter = event.target.value;
      render();
      return;
    }

    if (event.target.matches('[data-task]')) {
      const task = db.tasks.find(item =>
        item.id === event.target.dataset.task
      );

      if (!task) return;

      task.done = event.target.checked;

      save();

      emit(
        'Onboarding checklist updated',
        'Onboarding progress changed',
        person(selectedId)
      );

      openProfile(selectedId);

      notify('Onboarding checklist updated.');
    }
  });

  /* ---------------------------------------------------------
     DEPARTMENT FORM SUBMISSION
  --------------------------------------------------------- */

  document.addEventListener('submit', async event => {
    const form = event.target;

    if (form.id === 'department-form') {
      event.preventDefault();

      const data = new FormData(form);

      try {
        const created = requireCore().addDepartment({
          name: clean(data.get('name')),
          code: clean(data.get('code')),
          description: clean(data.get('description')),
          status: 'Active',
          headId: ''
        });

        document.getElementById('department-modal')?.remove();

        tab = 'departments';

        render();

        notify(`${created.name} department created.`);

      } catch (error) {
        console.error('[People & HR] Department creation failed:', error);
        notify(error.message || 'Unable to create department.');
      }

      return;
    }

    if (form.id === 'department-edit-form') {
      event.preventDefault();

      const id = form.dataset.id;
      const data = new FormData(form);

      try {
        const updated = requireCore().updateDepartment(id, {
          name: clean(data.get('name')),
          code: clean(data.get('code')),
          description: clean(data.get('description')),
          status: clean(data.get('status')),
          headId: clean(data.get('headId'))
        });

        document.getElementById('department-modal')?.remove();

        render();

        notify(`${updated.name} department updated.`);

      } catch (error) {
        console.error('[People & HR] Department update failed:', error);
        notify(error.message || 'Unable to update department.');
      }

      return;
    }

    if (form.id === 'member-form') {
      event.preventDefault();

      const data = new FormData(form);
      const p = person(data.get('personId'));
      const departmentId = form.dataset.departmentId;
      const d = getDepartmentById(departmentId);

      if (!p || !d) {
        notify('The person or department could not be found.');
        return;
      }

      if (d.status !== 'Active') {
        notify('People cannot be assigned to an inactive department.');
        return;
      }

      const previous = departmentOf(p);

      p.departmentId = d.id;
      p.department = d.name;
      delete p.legacyDepartmentName;

      save();

      emit(
        'Department membership changed',
        `${full(p)} assigned to ${d.name}`,
        p,
        {
          entityType: 'department-membership',
          targetId: d.id
        }
      );

      document.getElementById('department-modal')?.remove();

      render();

      notify(
        previous
          ? `Department assignment changed from ${previous.name} to ${d.name}.`
          : `Person assigned to ${d.name}.`
      );

      return;
    }

    if (form.id !== 'person-form') return;

    event.preventDefault();

    const formElement = form;
    const data = new FormData(formElement);
    const id = formElement.dataset.id;

    const relationships = data.getAll('relationships');

    if (!relationships.length) {
      notify('Select at least one company relationship.');
      return;
    }

    const selectedDepartmentId = clean(data.get('departmentId'));
    const selectedDepartmentRecord = selectedDepartmentId
      ? getDepartmentById(selectedDepartmentId)
      : null;

    if (selectedDepartmentId && !selectedDepartmentRecord) {
      notify('The selected department no longer exists. Refresh and try again.');
      return;
    }

    if (selectedDepartmentRecord?.status === 'Inactive') {
      notify('You cannot assign a person to an inactive department.');
      return;
    }

    const existing = id ? person(id) : null;

    if (id && !existing) {
      notify('Personnel record could not be found.');
      return;
    }

    const email = clean(data.get('email')).toLowerCase();

    if (db.people.some(p =>
      clean(p.email).toLowerCase() === email &&
      p.id !== id
    )) {
      notify('A profile with this email already exists.');
      return;
    }

    const previousDepartmentId = existing
      ? departmentIdOf(existing)
      : '';

    const personData = {
      firstName: clean(data.get('firstName')),
      lastName: clean(data.get('lastName')),
      email: clean(data.get('email')),
      phone: clean(data.get('phone')),
      title: clean(data.get('title')),

      departmentId: selectedDepartmentRecord?.id || '',
      department: selectedDepartmentRecord?.name || '',

      employmentType: clean(data.get('employmentType')),
      status: clean(data.get('status')),
      startDate: clean(data.get('startDate')),
      location: clean(data.get('location')),
      manager: clean(data.get('manager')),

      relationships,
      notes: clean(data.get('notes')),

      professional: {
        specialization: clean(data.get('specialization')),
        experience: clean(data.get('experience')),
        skills: parseSkills(data.get('skills')),
        projects: parseLines(data.get('projects')),
        qualifications: parseLines(data.get('qualifications')),
        certifications: parseLines(data.get('certifications')),
        developmentGoals: clean(data.get('developmentGoals'))
      }
    };

    const submitButton = formElement.querySelector('button[type="submit"]');

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Saving...';
    }

    try {
      let savedPerson;

      if (id) {
        const wasOnboarding = existing.status === 'Onboarding';

        /*
         * Preserve the historical department label if the
         * record remains unassigned and had an unresolved
         * legacy department name.
         */

        const oldLegacyName = existing.legacyDepartmentName ||
          existing.department ||
          '';

        Object.assign(existing, personData);

        if (selectedDepartmentRecord) {
          delete existing.legacyDepartmentName;
        } else if (oldLegacyName && !existing.departmentId) {
          existing.legacyDepartmentName = oldLegacyName;
        } else {
          delete existing.legacyDepartmentName;
        }

        syncDepartmentSnapshot(existing);

        savedPerson = existing;

        if (
          personData.status === 'Onboarding' &&
          !wasOnboarding &&
          !db.tasks.some(task =>
            task.personId === id && !task.done
          )
        ) {
          createOnboardingTasks(id);
        }

      } else {
        const newPerson = {
          id: nextId(),
          ...personData,
          createdAt: new Date().toISOString().slice(0, 10)
        };

        db.people.unshift(newPerson);

        savedPerson = newPerson;

        if (newPerson.status === 'Onboarding') {
          createOnboardingTasks(newPerson.id);
        }
      }

      /*
       * Photograph storage is keyed by the permanent
       * personnel ID and remains independent of departments.
       */

      if (pendingPhotoBlob) {
        await storePhoto(savedPerson.id, pendingPhotoBlob);
        savedPerson.photoStored = true;

      } else if (removePendingPhoto) {
        await deletePhoto(savedPerson.id);
        savedPerson.photoStored = false;
      }

      save();

      if (id) {
        emit(
          'Employee profile updated',
          `${full(savedPerson)} profile updated`,
          savedPerson
        );

        if (previousDepartmentId !== departmentIdOf(savedPerson)) {
          emit(
            'Department membership changed',
            `${full(savedPerson)} department assignment updated`,
            savedPerson,
            {
              entityType: 'department-membership',
              targetId: departmentIdOf(savedPerson)
            }
          );
        }

        notify('Personnel profile updated.');

      } else {
        emit(
          'Employee recruited',
          `${full(savedPerson)} personnel profile created`,
          savedPerson
        );

        notify('New personnel profile created.');
      }

      selectedId = null;
      pendingPhotoBlob = null;
      removePendingPhoto = false;

      if (photoPreviewURL) {
        URL.revokeObjectURL(photoPreviewURL);
        photoPreviewURL = null;
      }

      document.getElementById('people-modal')?.remove();

      render();

      await refreshPersonImages(savedPerson.id);

    } catch (error) {
      console.error('[People & HR] Personnel record save failed:', error);

      notify(
        error.message ||
        'Unable to save the personnel record. Please try again.'
      );

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = id
          ? 'Save changes'
          : 'Create profile';
      }
    }
  });

  /* ---------------------------------------------------------
     KEYBOARD EVENTS
  --------------------------------------------------------- */

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;

    closePeopleModal();

    document.getElementById('department-modal')?.remove();
  });

  /* ---------------------------------------------------------
     INTEGRATION EVENT HANDLERS
  --------------------------------------------------------- */

  function handleDepartmentRefresh() {
    /*
     * Department names are resolved dynamically from
     * Integration, so a rename automatically updates
     * People & HR views without rewriting personnel records.
     */

    if (location.hash === '#people') {
      render();
    }
  }

  window.addEventListener(
    'nems:integration-refreshed',
    handleDepartmentRefresh
  );

  window.addEventListener(
    'nems:department-created',
    handleDepartmentRefresh
  );

  window.addEventListener(
    'nems:department-updated',
    handleDepartmentRefresh
  );

  window.addEventListener('nems:state-change', event => {
    if (event.detail?.module === 'integration') {
      handleDepartmentRefresh();
    }
  });

  /* ---------------------------------------------------------
     PUBLIC PEOPLE API
  --------------------------------------------------------- */

  window.NEMSPeople = {
    version: VERSION,

    render,

    get people() {
      return db.people;
    },

    get departments() {
      return departments();
    },

    getPersonPhoto,
    personProfileImage,

    getDepartment(id) {
      return getDepartmentById(id);
    },

    getDepartmentById,

    getDepartmentByName,

    getDepartmentMembers(departmentId) {
      return departmentMembers(departmentId);
    },

    getDepartmentIdForPerson(personId) {
      const p = person(personId);
      return p ? departmentIdOf(p) : '';
    },

    getPersonById(id) {
      return person(id);
    },

    async refreshPersonImages(id) {
      await refreshPersonImages(id);
    },

    getSummary() {
      const directory = departments({
        includeInactive: true
      });

      return {
        total: db.people.length,
        active: active(),
        onboarding: pending(),

        departments: directory.length,

        assigned: db.people.filter(p =>
          !!departmentIdOf(p)
        ).length,

        unassigned: db.people.filter(p =>
          !departmentIdOf(p)
        ).length,

        openChecklistItems: db.tasks.filter(task =>
          !task.done
        ).length
      };
    }
  };

  /* ---------------------------------------------------------
     INITIALIZATION
  --------------------------------------------------------- */

  function initialize() {
    migrateDatabase();

    /*
     * Persist only the People & HR data.
     * No local department registry is created or saved.
     */

    save({
      silent: true
    });

    openPhotoDatabase()
      .then(() => {
        if (location.hash === '#people') {
          render();
        }
      })
      .catch(error => {
        console.error(
          '[People & HR] Photograph storage initialization failed:',
          error
        );

        notify('Profile image storage is unavailable in this browser.');
      });

    window.addEventListener('storage', event => {
      if (event.key !== KEY || !event.newValue) return;

      try {
        const incoming = JSON.parse(event.newValue);

        if (!incoming || !Array.isArray(incoming.people)) {
          return;
        }

        db = {
          people: incoming.people,
          tasks: Array.isArray(incoming.tasks)
            ? incoming.tasks
            : [],
          version: VERSION
        };

        migrateDatabase();

        if (location.hash === '#people') {
          render();
        }

        window.dispatchEvent(new CustomEvent('nems:people-updated'));

      } catch (error) {
        console.error(
          '[People & HR] Cross-tab personnel synchronization failed:',
          error
        );
      }
    });
  }

  initialize();

})();
