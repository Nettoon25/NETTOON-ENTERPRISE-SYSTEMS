
/*
 * NEMS Organizational & Integration Layer
 * Version: 1.2.1
 *
 * Responsibilities:
 * - Own the authoritative organizational department directory.
 * - Coordinate shared activity and module events.
 * - Provide cross-module identity and department references.
 * - Aggregate dashboard information.
 * - Synchronize state across browser tabs.
 *
 * Ownership boundaries:
 * - People & HR owns personnel identity and personnel records.
 * - Governance owns appointments, board records and ownership records.
 * - Integration owns the organizational department directory
 *   and shared activity/event coordination.
 * - Other modules reference departments using stable departmentId values.
 *
 * Storage:
 * - localStorage key: nems-integration-demo-v1
 *
 * Important:
 * - Fresh installations start with an empty department directory.
 * - Existing custom departments are preserved.
 * - Legacy seeded departments are removed only when their ID,
 *   code and name all match the original seed record.
 */

(function () {
  'use strict';

  const KEY = 'nems-integration-demo-v1';
  const VERSION = '1.2.1';
  const MIGRATION_KEY = 'nems-integration-migration-v1.2.1';

  const MAX_ACTIVITY_RECORDS = 500;

  const LEGACY_SEED_DEPARTMENTS = [
    {
      id: 'DEP-FE',
      name: 'Frontend Development',
      code: 'FRONTEND'
    },
    {
      id: 'DEP-BE',
      name: 'Backend Development',
      code: 'BACKEND'
    },
    {
      id: 'DEP-FIN',
      name: 'Finance',
      code: 'FINANCE'
    },
    {
      id: 'DEP-PROJ',
      name: 'Projects',
      code: 'PROJECTS'
    },
    {
      id: 'DEP-HR',
      name: 'Human Resources',
      code: 'HR'
    },
    {
      id: 'DEP-GOV',
      name: 'Governance',
      code: 'GOVERNANCE'
    },
    {
      id: 'DEP-MKT',
      name: 'Marketing & Communications',
      code: 'MARKETING'
    },
    {
      id: 'DEP-ADMIN',
      name: 'Administration',
      code: 'ADMINISTRATION'
    },
    {
      id: 'DEP-CONT',
      name: 'Content & Partnerships',
      code: 'CONTENT'
    },
    {
      id: 'DEP-BRAND',
      name: 'Brand & Creative',
      code: 'BRAND'
    },
    {
      id: 'DEP-PE',
      name: 'Product & Engineering',
      code: 'PRODUCT'
    },
    {
      id: 'DEP-FA',
      name: 'Finance & Administration',
      code: 'FINANCE-ADMIN'
    },
    {
      id: 'DEP-PC',
      name: 'People & Culture',
      code: 'PEOPLE-CULTURE'
    },
    {
      id: 'DEP-LG',
      name: 'Legal & Governance',
      code: 'LEGAL-GOVERNANCE'
    },
    {
      id: 'DEP-EXEC',
      name: 'Executive Office',
      code: 'EXECUTIVE'
    }
  ];

  const EMPTY_STATE = {
    version: VERSION,
    departments: [],
    activity: []
  };

  let state = null;
  let refreshTimer = null;
  let initialized = false;

  /* ---------------------------------------------------------
     BASIC UTILITIES
  --------------------------------------------------------- */

  function clone(value) {
    if (value === undefined || value === null) {
      return value;
    }

    return JSON.parse(JSON.stringify(value));
  }

  function cleanString(value) {
    return String(value ?? '').trim();
  }

  function normalizeCode(value) {
    return cleanString(value)
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function normalizeName(value) {
    return cleanString(value)
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  function makeEvent(name, detail) {
    try {
      return new CustomEvent(name, {
        detail: detail || {}
      });
    } catch (error) {
      const event = document.createEvent('CustomEvent');

      event.initCustomEvent(
        name,
        false,
        false,
        detail || {}
      );

      return event;
    }
  }

  function dispatch(name, detail) {
    try {
      window.dispatchEvent(makeEvent(name, detail));
    } catch (error) {
      console.warn('[NEMS Integration] Event dispatch failed:', name, error);
    }
  }

  function now() {
    return new Date().toISOString();
  }

  function isBrowserStorageAvailable() {
    try {
      return typeof window !== 'undefined' &&
        typeof window.localStorage !== 'undefined';
    } catch (error) {
      return false;
    }
  }

  /* ---------------------------------------------------------
     DEPARTMENT ID GENERATION
  --------------------------------------------------------- */

  /*
   * Intentionally does not access `state`.
   *
   * This function can therefore be defined and used safely
   * during initial state loading.
   */

  function createDepartmentId() {
    const random = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `DEP-${Date.now().toString(36).toUpperCase()}-${random}`;
  }

  function uniqueDepartmentId() {
    let id;

    do {
      id = createDepartmentId();
    } while (
      state &&
      Array.isArray(state.departments) &&
      state.departments.some(department => department.id === id)
    );

    return id;
  }

  /* ---------------------------------------------------------
     DEPARTMENT NORMALIZATION
  --------------------------------------------------------- */

  function normalizeDepartment(input) {
    if (!input || typeof input !== 'object') {
      return null;
    }

    const name = cleanString(input.name);

    if (!name) {
      return null;
    }

    const code = normalizeCode(input.code || name);

    return {
      id: cleanString(input.id) || uniqueDepartmentId(),
      name,
      code,
      description: cleanString(input.description),
      status: cleanString(input.status).toLowerCase() === 'inactive'
        ? 'Inactive'
        : 'Active',
      headId: cleanString(input.headId),
      createdAt: input.createdAt || now(),
      updatedAt: input.updatedAt || input.createdAt || now()
    };
  }

  function normalizeDepartments(items) {
    if (!Array.isArray(items)) {
      return [];
    }

    const result = [];
    const seenIds = new Set();
    const seenNames = new Set();
    const seenCodes = new Set();

    items.forEach(item => {
      const department = normalizeDepartment(item);

      if (!department) {
        return;
      }

      const id = department.id;
      const name = normalizeName(department.name);
      const code = normalizeCode(department.code);

      if (!id || seenIds.has(id)) {
        return;
      }

      if (name && seenNames.has(name)) {
        return;
      }

      if (code && seenCodes.has(code)) {
        return;
      }

      seenIds.add(id);

      if (name) {
        seenNames.add(name);
      }

      if (code) {
        seenCodes.add(code);
      }

      result.push(department);
    });

    return result;
  }

  /* ---------------------------------------------------------
     ACTIVITY NORMALIZATION
  --------------------------------------------------------- */

  function normalizeActivityRecord(input) {
    if (!input || typeof input !== 'object') {
      return null;
    }

    const action = cleanString(input.action);

    if (!action) {
      return null;
    }

    return {
      id: cleanString(input.id) ||
        `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,

      module: cleanString(input.module) || 'System',
      action,

      detail: cleanString(input.detail),

      actor: cleanString(input.actor) || 'System',
      actorId: cleanString(input.actorId),

      entityType: cleanString(input.entityType),
      entityId: cleanString(input.entityId),
      targetId: cleanString(input.targetId),

      departmentId: cleanString(input.departmentId),
      department: cleanString(input.department),

      createdAt: input.createdAt || now()
    };
  }

  function normalizeActivity(items) {
    if (!Array.isArray(items)) {
      return [];
    }

    return items
      .map(normalizeActivityRecord)
      .filter(Boolean)
      .slice(0, MAX_ACTIVITY_RECORDS);
  }

  /* ---------------------------------------------------------
     STATE MIGRATION
  --------------------------------------------------------- */

  function migrateLegacyDepartments(departments) {
    const existing = Array.isArray(departments)
      ? departments
      : [];

    const legacyMap = new Map(
      LEGACY_SEED_DEPARTMENTS.map(item => [
        item.id,
        item
      ])
    );

    /*
     * Remove only a record that matches all three original
     * seed identifiers:
     *
     * ID + code + name.
     *
     * A custom department is retained even if it happens
     * to share one of these values.
     */

    return existing.filter(department => {
      if (!department || typeof department !== 'object') {
        return false;
      }

      const original = legacyMap.get(cleanString(department.id));

      if (!original) {
        return true;
      }

      const exactLegacyMatch =
        cleanString(department.id) === original.id &&
        normalizeCode(department.code) === original.code &&
        cleanString(department.name) === original.name;

      return !exactLegacyMatch;
    });
  }

  function migrateState(raw) {
    const source = raw && typeof raw === 'object'
      ? raw
      : {};

    let departments = normalizeDepartments(source.departments);
    const activity = normalizeActivity(source.activity);

    let migrationApplied = false;

    if (
      isBrowserStorageAvailable() &&
      localStorage.getItem(MIGRATION_KEY) !== 'complete'
    ) {
      departments = migrateLegacyDepartments(departments);
      migrationApplied = true;
    }

    const migrated = {
      version: VERSION,
      departments,
      activity
    };

    if (migrationApplied && isBrowserStorageAvailable()) {
      try {
        localStorage.setItem(MIGRATION_KEY, 'complete');
      } catch (error) {
        console.warn('[NEMS Integration] Migration marker could not be saved:', error);
      }
    }

    return migrated;
  }

  /* ---------------------------------------------------------
     STATE LOADING
  --------------------------------------------------------- */

  function loadState() {
    if (!isBrowserStorageAvailable()) {
      return clone(EMPTY_STATE);
    }

    try {
      const stored = localStorage.getItem(KEY);

      if (!stored) {
        return clone(EMPTY_STATE);
      }

      const parsed = JSON.parse(stored);

      return migrateState(parsed);

    } catch (error) {
      console.error('[NEMS Integration] State loading failed:', error);

      return clone(EMPTY_STATE);
    }
  }

  /* ---------------------------------------------------------
     STATE PERSISTENCE
  --------------------------------------------------------- */

  function persist(options = {}) {
    if (!state) {
      return false;
    }

    state.version = VERSION;

    if (isBrowserStorageAvailable()) {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch (error) {
        console.error('[NEMS Integration] State persistence failed:', error);
        return false;
      }
    }

    if (!options.silent) {
      dispatch('nems:state-change', {
        module: 'integration',
        version: VERSION
      });
    }

    return true;
  }

  /* ---------------------------------------------------------
     DEPARTMENT LOOKUPS
  --------------------------------------------------------- */

  function departmentsList(options = {}) {
    if (!state) {
      return [];
    }

    const includeInactive = options.includeInactive === true;

    return state.departments
      .filter(department => {
        return includeInactive || department.status === 'Active';
      })
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(clone);
  }

  function getDepartmentById(id) {
    const departmentId = cleanString(id);

    if (!departmentId || !state) {
      return null;
    }

    const department = state.departments.find(item => {
      return item.id === departmentId;
    });

    return department ? clone(department) : null;
  }

  function getDepartment(value) {
    const search = normalizeName(value);

    if (!search || !state) {
      return null;
    }

    const department = state.departments.find(item => {
      return (
        normalizeName(item.name) === search ||
        normalizeName(item.code) === search ||
        item.id === cleanString(value)
      );
    });

    return department ? clone(department) : null;
  }

  function resolveDepartmentId(value) {
    const department = getDepartment(value);
    return department ? department.id : '';
  }

  /* ---------------------------------------------------------
     DEPARTMENT VALIDATION
  --------------------------------------------------------- */

  function validateDepartment(data, excludeId = '') {
    const name = cleanString(data.name);
    const code = normalizeCode(data.code || name);

    if (!name) {
      throw new Error('Department name is required.');
    }

    if (!code) {
      throw new Error('A valid department code is required.');
    }

    const duplicateName = state.departments.some(department => {
      return (
        department.id !== excludeId &&
        normalizeName(department.name) === normalizeName(name)
      );
    });

    if (duplicateName) {
      throw new Error('A department with this name already exists.');
    }

    const duplicateCode = state.departments.some(department => {
      return (
        department.id !== excludeId &&
        normalizeCode(department.code) === code
      );
    });

    if (duplicateCode) {
      throw new Error('A department with this code already exists.');
    }

    return {
      name,
      code
    };
  }

  /* ---------------------------------------------------------
     DEPARTMENT CREATION
  --------------------------------------------------------- */

  function addDepartment(data = {}) {
    if (!state) {
      throw new Error('Integration has not been initialized.');
    }

    const validated = validateDepartment(data);

    const department = {
      id: uniqueDepartmentId(),
      name: validated.name,
      code: validated.code,
      description: cleanString(data.description),
      status: cleanString(data.status).toLowerCase() === 'inactive'
        ? 'Inactive'
        : 'Active',
      headId: cleanString(data.headId),
      createdAt: now(),
      updatedAt: now()
    };

    state.departments.push(department);

    persist();

    emit(
      'People & HR',
      'Department created',
      `${department.name} department was created.`,
      {
        entityType: 'department',
        entityId: department.id,
        departmentId: department.id,
        department: department.name
      }
    );

    dispatch('nems:department-created', {
      department: clone(department),
      departmentId: department.id
    });

    dispatch('nems:integration-refreshed', {
      reason: 'department-created',
      departmentId: department.id
    });

    return clone(department);
  }

  /* ---------------------------------------------------------
     DEPARTMENT UPDATES
  --------------------------------------------------------- */

  function updateDepartment(id, patch = {}) {
    if (!state) {
      throw new Error('Integration has not been initialized.');
    }

    const departmentId = cleanString(id);

    const index = state.departments.findIndex(department => {
      return department.id === departmentId;
    });

    if (index === -1) {
      throw new Error('Department not found.');
    }

    const current = state.departments[index];

    const nextName = patch.name !== undefined
      ? cleanString(patch.name)
      : current.name;

    const nextCode = patch.code !== undefined
      ? normalizeCode(patch.code || nextName)
      : current.code;

    const validated = validateDepartment(
      {
        name: nextName,
        code: nextCode
      },
      departmentId
    );

    const updated = {
      ...current,

      name: validated.name,
      code: validated.code,

      description: patch.description !== undefined
        ? cleanString(patch.description)
        : current.description,

      status: patch.status !== undefined
        ? (
            cleanString(patch.status).toLowerCase() === 'inactive'
              ? 'Inactive'
              : 'Active'
          )
        : current.status,

      headId: patch.headId !== undefined
        ? cleanString(patch.headId)
        : current.headId,

      updatedAt: now()
    };

    state.departments[index] = updated;

    persist();

    emit(
      'People & HR',
      'Department updated',
      `${updated.name} department details were updated.`,
      {
        entityType: 'department',
        entityId: updated.id,
        departmentId: updated.id,
        department: updated.name
      }
    );

    dispatch('nems:department-updated', {
      department: clone(updated),
      departmentId: updated.id,
      previousName: current.name
    });

    dispatch('nems:integration-refreshed', {
      reason: 'department-updated',
      departmentId: updated.id
    });

    return clone(updated);
  }

  /* ---------------------------------------------------------
     DEPARTMENT STATUS
  --------------------------------------------------------- */

  function setDepartmentStatus(id, status) {
    const nextStatus = cleanString(status).toLowerCase();

    if (!['active', 'inactive'].includes(nextStatus)) {
      throw new Error('Department status must be Active or Inactive.');
    }

    return updateDepartment(id, {
      status: nextStatus === 'active' ? 'Active' : 'Inactive'
    });
  }

  /* ---------------------------------------------------------
     PERSONNEL IDENTITY HELPERS
  --------------------------------------------------------- */

  function getPeopleRecords() {
    try {
      const peopleModule = window.NEMSPeople;

      if (!peopleModule) {
        return [];
      }

      const people = peopleModule.people;

      return Array.isArray(people) ? people : [];

    } catch (error) {
      return [];
    }
  }

  function personIdOf(person) {
    if (!person || typeof person !== 'object') {
      return '';
    }

    return cleanString(
      person.personnelId ||
      person.personId ||
      person.id
    );
  }

  function personName(person) {
    if (!person || typeof person !== 'object') {
      return '';
    }

    const fullName = cleanString(person.name);

    if (fullName) {
      return fullName;
    }

    return [
      cleanString(person.firstName),
      cleanString(person.middleName),
      cleanString(person.lastName)
    ].filter(Boolean).join(' ');
  }

  function getPerson(id) {
    const personId = cleanString(id);

    if (!personId) {
      return null;
    }

    const person = getPeopleRecords().find(item => {
      return personIdOf(item) === personId;
    });

    return person ? clone(person) : null;
  }

  function getPersonId(person) {
    if (typeof person === 'string' || typeof person === 'number') {
      return cleanString(person);
    }

    return personIdOf(person);
  }

  function getPersonName(id) {
    const person = getPerson(id);

    return person ? personName(person) : 'Unknown user';
  }

  /* ---------------------------------------------------------
     ACTIVITY RECORDING
  --------------------------------------------------------- */

  function resolveActor(options = {}) {
    const actorId = cleanString(
      options.actorId ||
      options.userId ||
      options.personId
    );

    const actor = cleanString(
      options.actor ||
      options.userName ||
      (actorId ? getPersonName(actorId) : '')
    );

    return {
      actor: actor || 'System',
      actorId
    };
  }

  /*
   * Signature:
   *
   * emit(module, action, detail, options)
   *
   * Options may include:
   * actor, actorId, entityType, entityId, targetId,
   * departmentId, department.
   */

  function emit(module, action, detail = '', options = {}) {
    if (!state) {
      return null;
    }

    const moduleName = cleanString(module) || 'System';
    const actionName = cleanString(action);

    if (!actionName) {
      return null;
    }

    const settings = options && typeof options === 'object'
      ? options
      : {};

    const actor = resolveActor(settings);

    const departmentId = cleanString(settings.departmentId);

    const linkedDepartment = departmentId
      ? getDepartmentById(departmentId)
      : getDepartment(settings.department);

    const departmentName = linkedDepartment
      ? linkedDepartment.name
      : cleanString(settings.department);

    const record = {
      id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,

      module: moduleName,
      action: actionName,

      detail: cleanString(detail),

      actor: actor.actor,
      actorId: actor.actorId,

      entityType: cleanString(settings.entityType),
      entityId: cleanString(settings.entityId),
      targetId: cleanString(settings.targetId),

      departmentId: linkedDepartment
        ? linkedDepartment.id
        : departmentId,

      department: departmentName,

      createdAt: now()
    };

    state.activity.unshift(record);

    state.activity = state.activity.slice(
      0,
      MAX_ACTIVITY_RECORDS
    );

    persist();

    dispatch('nems:event', clone(record));
    dispatch('nems:activity-recorded', clone(record));

    return clone(record);
  }

  /* ---------------------------------------------------------
     ACTIVITY RETRIEVAL
  --------------------------------------------------------- */

  function getActivity(options = {}) {
    if (!state) {
      return [];
    }

    const settings = options && typeof options === 'object'
      ? options
      : {};

    let records = state.activity.slice();

    if (settings.module) {
      const moduleName = normalizeName(settings.module);

      records = records.filter(record => {
        return normalizeName(record.module) === moduleName;
      });
    }

    if (settings.actorId) {
      const actorId = cleanString(settings.actorId);

      records = records.filter(record => {
        return record.actorId === actorId;
      });
    }

    if (settings.entityId) {
      const entityId = cleanString(settings.entityId);

      records = records.filter(record => {
        return (
          record.entityId === entityId ||
          record.targetId === entityId
        );
      });
    }

    if (settings.entityType) {
      const entityType = normalizeName(settings.entityType);

      records = records.filter(record => {
        return normalizeName(record.entityType) === entityType;
      });
    }

    if (settings.departmentId) {
      const departmentId = cleanString(settings.departmentId);

      records = records.filter(record => {
        return record.departmentId === departmentId;
      });
    }

    const limit = Number(settings.limit);

    if (Number.isFinite(limit) && limit > 0) {
      records = records.slice(0, limit);
    }

    return records.map(clone);
  }

  function getActivityByEntity(entityId) {
    return getActivity({
      entityId
    });
  }

  function getActivityByModule(module) {
    return getActivity({
      module
    });
  }

  function clearActivity(options = {}) {
    if (!state) {
      return false;
    }

    if (options.confirm !== true) {
      return false;
    }

    state.activity = [];

    persist();

    dispatch('nems:activity-cleared', {
      clearedAt: now()
    });

    return true;
  }

  /* ---------------------------------------------------------
     DASHBOARD AGGREGATION
  --------------------------------------------------------- */

  function safeModuleSummary(moduleName, methodName) {
    try {
      const module = window[moduleName];

      if (
        module &&
        typeof module[methodName] === 'function'
      ) {
        return module[methodName]();
      }
    } catch (error) {
      console.warn(
        `[NEMS Integration] Could not read ${moduleName}.${methodName}:`,
        error
      );
    }

    return null;
  }

  function dashboard() {
    const peopleSummary = safeModuleSummary(
      'NEMSPeople',
      'getSummary'
    );

    const governanceSummary = safeModuleSummary(
      'NEMSGovernance',
      'getSummary'
    );

    const documentSummary = safeModuleSummary(
      'NEMSDocuments',
      'getSummary'
    );

    const activeDepartments = departmentsList();

    const people = getPeopleRecords();

    const recentActivity = getActivity({
      limit: 10
    });

    return {
      version: VERSION,

      departments: {
        total: activeDepartments.length,
        active: activeDepartments.length,
        inactive: state.departments.filter(item => {
          return item.status === 'Inactive';
        }).length,
        records: activeDepartments
      },

      people: peopleSummary || {
        total: people.length,
        active: people.filter(person => {
          return cleanString(person.status).toLowerCase() === 'active';
        }).length
      },

      governance: governanceSummary || null,

      documents: documentSummary || null,

      activity: {
        total: state.activity.length,
        recent: recentActivity
      },

      generatedAt: now()
    };
  }

  /* ---------------------------------------------------------
     INTEGRATION REFRESH
  --------------------------------------------------------- */

  function refresh(options = {}) {
    if (options.reload === true) {
      state = loadState();
    }

    if (options.persist === true) {
      persist({
        silent: true
      });
    }

    dispatch('nems:integration-refreshed', {
      reason: options.reason || 'manual-refresh',
      version: VERSION
    });

    return {
      version: VERSION,
      departments: departmentsList({
        includeInactive: true
      }),
      activity: getActivity({
        limit: 20
      })
    };
  }

  /* ---------------------------------------------------------
     CROSS-TAB STORAGE SYNCHRONIZATION
  --------------------------------------------------------- */

  function handleStorage(event) {
    if (!event || event.key !== KEY) {
      return;
    }

    if (!event.newValue) {
      state = clone(EMPTY_STATE);

      dispatch('nems:integration-refreshed', {
        reason: 'storage-cleared',
        version: VERSION
      });

      dispatch('nems:state-change', {
        module: 'integration',
        external: true
      });

      return;
    }

    try {
      const parsed = JSON.parse(event.newValue);

      state = migrateState(parsed);

      dispatch('nems:integration-refreshed', {
        reason: 'external-storage-update',
        version: VERSION
      });

      dispatch('nems:state-change', {
        module: 'integration',
        external: true
      });

    } catch (error) {
      console.error(
        '[NEMS Integration] External state synchronization failed:',
        error
      );
    }
  }

  function handleVisibilityChange() {
    if (document.visibilityState !== 'visible') {
      return;
    }

    if (refreshTimer) {
      clearTimeout(refreshTimer);
    }

    refreshTimer = setTimeout(() => {
      refresh({
        reason: 'tab-visible'
      });
    }, 100);
  }

  /* ---------------------------------------------------------
     INITIALIZATION
  --------------------------------------------------------- */

  function initialize() {
    if (initialized) {
      return;
    }

    state = loadState();

    /*
     * Persist migrated state once initialization is complete.
     * This ensures that the new empty-directory model and
     * migration results survive subsequent page loads.
     */

    persist({
      silent: true
    });

    window.addEventListener('storage', handleStorage);

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    initialized = true;

    dispatch('nems:integration-ready', {
      version: VERSION,
      departments: departmentsList({
        includeInactive: true
      })
    });

    dispatch('nems:integration-refreshed', {
      reason: 'initialization',
      version: VERSION
    });
  }

  /* ---------------------------------------------------------
     PUBLIC INTEGRATION API
  --------------------------------------------------------- */

  window.NEMSCore = {
    version: VERSION,

    /* Events and activity */
    emit,
    activity: getActivity,
    getActivityByEntity,
    getActivityByModule,
    clearActivity,

    /* Department directory */
    departments: departmentsList,
    getDepartment,
    getDepartmentById,
    resolveDepartmentId,

    addDepartment,
    updateDepartment,
    setDepartmentStatus,

    /* Personnel identity */
    getPerson,
    getPersonName,
    getPersonId,

    /* Dashboard and synchronization */
    dashboard,
    refresh
  };

  /* ---------------------------------------------------------
     INITIALIZE
  --------------------------------------------------------- */

  initialize();

})();
