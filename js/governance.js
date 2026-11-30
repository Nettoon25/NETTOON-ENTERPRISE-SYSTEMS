
/* NEMS Governance v1.1.0
   Board Members Directory, formal appointments and live People & HR integration.

   Governance owns appointments, ownership entries, resolutions and meetings.
   People & HR owns personnel identity, relationships and profile photographs.

   Canonical personnel identifier: personId
   Legacy personnel identifier: id (supported for compatibility).

   Board hierarchy:
   1. CEO
   2. COO
   3. CFO
   4. CTO
   5. Executive Member
   6. Non-Executive Member

   Board Structure displays active formal appointments.
   Historical, pending and unclassified appointments remain in the register.
   Browser prototype only.
*/

(function () {
  'use strict';

  const KEY = 'nems_governance_demo_v1';

  const emptyState = {
    appointments: [],
    ownershipEntries: [],
    resolutions: [],
    meetings: []
  };

  const clone = value => JSON.parse(JSON.stringify(value));

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);

  const fmt = value => Number(value || 0).toLocaleString('en-KE');
  const now = () => new Date().toISOString();

  const createId = prefix =>
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const COUNTED_OWNERSHIP_STATUSES = ['Recorded', 'Issued'];
  const ACTIVE_APPOINTMENT_STATUS = 'Active';

  /* =========================================
     BOARD HIERARCHY
  ========================================= */

  const BOARD_POSITIONS = [
    {
      value: 'CEO',
      label: 'Chief Executive Officer',
      rank: 1,
      classification: 'Executive'
    },
    {
      value: 'COO',
      label: 'Chief Operating Officer',
      rank: 2,
      classification: 'Executive'
    },
    {
      value: 'CFO',
      label: 'Chief Financial Officer',
      rank: 3,
      classification: 'Executive'
    },
    {
      value: 'CTO',
      label: 'Chief Technology Officer',
      rank: 4,
      classification: 'Executive'
    },
    {
      value: 'Executive Member',
      label: 'Executive Member',
      rank: 5,
      classification: 'Executive'
    },
    {
      value: 'Non-Executive Member',
      label: 'Non-Executive Member',
      rank: 6,
      classification: 'Non-Executive'
    }
  ];

  const EXECUTIVE_OFFICES = [
    { value: 'CEO', label: 'Chief Executive Officer' },
    { value: 'COO', label: 'Chief Operating Officer' },
    { value: 'CFO', label: 'Chief Financial Officer' },
    { value: 'CTO', label: 'Chief Technology Officer' }
  ];

  function normalizePosition(value, role = '') {
    const text = `${value || ''} ${role || ''}`
      .toLowerCase()
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (/\bceo\b|chief executive officer/.test(text)) return 'CEO';
    if (/\bcoo\b|chief operating officer/.test(text)) return 'COO';
    if (/\bcfo\b|chief financial officer/.test(text)) return 'CFO';
    if (/\bcto\b|chief technology officer/.test(text)) return 'CTO';

    if (
      /\bnon executive\b/.test(text) ||
      /\bnonexecutive\b/.test(text)
    ) {
      return 'Non-Executive Member';
    }

    if (/\bexecutive member\b/.test(text)) {
      return 'Executive Member';
    }

    if (
      /\bexecutive\b/.test(text) &&
      !/\bnon executive\b/.test(text)
    ) {
      return 'Executive Member';
    }

    return 'Unclassified';
  }

  function positionDetails(value, role = '') {
    const normalized = normalizePosition(value, role);

    return BOARD_POSITIONS.find(
      item => item.value === normalized
    ) || {
      value: 'Unclassified',
      label: role || value || 'Classification required',
      rank: 99,
      classification: 'Unclassified'
    };
  }

  function boardPositionOptions(selected = '') {
    return `
      <option value="" ${!selected ? 'selected' : ''}>
        Select a board position
      </option>

      ${BOARD_POSITIONS.map(position => `
        <option
          value="${esc(position.value)}"
          ${selected === position.value ? 'selected' : ''}
        >
          ${esc(position.value)} — ${esc(position.label)}
        </option>
      `).join('')}
    `;
  }

  function boardRank(record) {
    return positionDetails(
      record?.category,
      record?.role
    ).rank;
  }

  function boardClassification(record) {
    return positionDetails(
      record?.category,
      record?.role
    ).classification;
  }

  function boardPositionLabel(record) {
    return positionDetails(
      record?.category,
      record?.role
    ).label;
  }

  function normalizeAppointmentRecord(record) {
    const category = record?.category || '';
    const role = record?.role || '';
    const position = positionDetails(category, role);

    return {
      ...record,
      personId: String(
        record?.personId ||
        record?.personnelId ||
        ''
      ),
      classification: position.classification
    };
  }

  function isClassifiedAppointment(record) {
    return Boolean(
      record &&
      BOARD_POSITIONS.some(position =>
        position.value === normalizePosition(
          record.category,
          record.role
        )
      )
    );
  }

  function isActiveAppointment(record) {
    return record?.status === ACTIVE_APPOINTMENT_STATUS;
  }

  function isCurrentOfficeAppointment(record, office) {
    return (
      isActiveAppointment(record) &&
      normalizePosition(record.category, record.role) === office
    );
  }

  /* =========================================
     STATE
  ========================================= */

  let db;

  function normalizeState(source) {
    return {
      appointments: Array.isArray(source?.appointments)
        ? source.appointments.map(normalizeAppointmentRecord)
        : [],

      ownershipEntries: Array.isArray(source?.ownershipEntries)
        ? source.ownershipEntries.map(record => ({
            ...record,
            personId: String(
              record?.personId ||
              record?.personnelId ||
              ''
            )
          }))
        : [],

      resolutions: Array.isArray(source?.resolutions)
        ? source.resolutions.filter(record =>
            !['RES-001', 'RES-002'].includes(record.id)
          )
        : [],

      meetings: Array.isArray(source?.meetings)
        ? source.meetings.map(record => ({
            ...record,
            attendeeIds: Array.isArray(record.attendeeIds)
              ? record.attendeeIds.map(String)
              : []
          })).filter(record =>
            record.id !== 'MTG-001'
          )
        : []
    };
  }

  try {
    db = normalizeState(
      JSON.parse(localStorage.getItem(KEY) || '{}')
    );
  } catch (_) {
    db = clone(emptyState);
  }

  const root = document.getElementById('page-content');

  let tab = 'overview';
  let query = '';
  let modal = null;

  const tabs = [
    ['overview', 'Overview'],
    ['board', 'Board & appointments'],
    ['ownership', 'Ownership register'],
    ['resolutions', 'Resolutions'],
    ['meetings', 'Meetings']
  ];

  const listForType = {
    board: 'appointments',
    ownership: 'ownershipEntries',
    resolutions: 'resolutions',
    meetings: 'meetings'
  };

  const typeLabels = {
    board: 'Board appointment',
    ownership: 'Ownership record',
    resolutions: 'Formal resolution',
    meetings: 'Meeting record'
  };

  /* =========================================
     PEOPLE & HR IDENTITY INTEGRATION
  ========================================= */

  function people() {
    const records = window.NEMSPeople?.people;
    return Array.isArray(records) ? records : [];
  }

  /*
   * Canonical personnel identity.
   * People & HR uses personId.
   * Legacy id is supported for older records.
   */

  function personIdOf(person) {
    return String(
      person?.personId ||
      person?.id ||
      ''
    );
  }

  function personById(id) {
    const target = String(id || '');

    if (!target) return null;

    return people().find(
      person => personIdOf(person) === target
    ) || null;
  }

  function fullName(person) {
    if (!person) return 'Unnamed personnel';

    return [
      person.firstName,
      person.lastName
    ].filter(Boolean).join(' ').trim() ||
      String(person.fullName || person.name || 'Unnamed personnel');
  }

  function hasRelationship(person, relationship) {
    const relationships = Array.isArray(person?.relationships)
      ? person.relationships
      : [];

    return relationships.some(item =>
      String(item).toLowerCase() === relationship.toLowerCase()
    );
  }

  function directors() {
    return people().filter(person =>
      hasRelationship(person, 'Director')
    );
  }

  function shareholders() {
    return people().filter(person =>
      hasRelationship(person, 'Shareholder')
    );
  }

  function linkedPersonOptions(selectedId, relationship) {
    let records = relationship === 'Shareholder'
      ? shareholders()
      : directors();

    const selected = String(selectedId || '');

    if (
      selected &&
      !records.some(person => personIdOf(person) === selected)
    ) {
      const historicPerson = personById(selected);

      if (historicPerson) {
        records = [...records, historicPerson];
      }
    }

    return `
      <option value="">Select a People &amp; HR member</option>

      ${records.map(person => {
        const id = personIdOf(person);
        const relationshipActive = hasRelationship(person, relationship);

        return `
          <option
            value="${esc(id)}"
            ${selected === id ? 'selected' : ''}
          >
            ${esc(fullName(person))} · ${esc(id)}
            ${!relationshipActive ? ' · Relationship changed' : ''}
          </option>
        `;
      }).join('')}
    `;
  }

  /* =========================================
     PROFILE PHOTOGRAPHS
  ========================================= */

  function profileImage(person) {
    if (!person) {
      return `
        <div class="gov-person-photo gov-person-photo-empty"></div>
      `;
    }

    const id = personIdOf(person);

    try {
      const markup =
        window.NEMSPeople?.personProfileImage?.(person);

      if (markup) {
        return `
          <div class="gov-person-photo" data-person-photo="${esc(id)}">
            ${markup}
          </div>
        `;
      }
    } catch (error) {
      console.warn(
        'Governance profile image rendering failed.',
        error
      );
    }

    const photo =
      window.NEMSPeople?.getPersonPhoto?.(person) || '';

    const initials = fullName(person)
      .split(/\s+/)
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    return `
      <div class="gov-person-photo" data-person-photo="${esc(id)}">
        ${photo
          ? `<img src="${esc(photo)}" alt="${esc(fullName(person))}">`
          : `<span class="gov-person-initials">${esc(initials)}</span>`
        }
      </div>
    `;
  }

  function refreshProfileImages() {
    if (!root) return;

    const elements = [
      ...document.querySelectorAll(
        '#page-content [data-person-photo], #gov-modal [data-person-photo]'
      )
    ];

    const ids = new Set(
      elements
        .map(element => element.dataset.personPhoto)
        .filter(Boolean)
    );

    ids.forEach(id => {
      window.NEMSPeople?.refreshPersonImages?.(id);
    });
  }

  /* =========================================
     STORAGE
  ========================================= */

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch (error) {
      console.error('Governance storage failed:', error);

      window.NEMSApp?.toast(
        'Could not save the Governance record.'
      );

      return false;
    }

    window.NEMSCore?.emit(
      'Governance',
      'Governance register updated',
      'A governance record was created or updated.'
    );

    window.dispatchEvent(
      new CustomEvent('nems:governance-updated', {
        detail: {
          source: 'governance',
          timestamp: now()
        }
      })
    );

    return true;
  }

  /* =========================================
     GOVERNANCE LOOKUPS
  ========================================= */

  function appointmentFor(personId) {
    const target = String(personId || '');

    return db.appointments.find(
      item => String(item.personId || '') === target
    ) || null;
  }

  function ownershipFor(personId) {
    const target = String(personId || '');

    return db.ownershipEntries.find(
      item => String(item.personId || '') === target
    ) || null;
  }

  function ownershipEntriesFor(personId) {
    const target = String(personId || '');

    return db.ownershipEntries.filter(
      entry => String(entry.personId || '') === target
    );
  }

  /*
   * All current People & HR Directors and all personnel linked
   * to existing Governance appointments remain visible.
   *
   * Removing a Director relationship does not erase a formal
   * appointment or its history.
   */

  function boardRecords() {
    const ids = new Set([
      ...directors().map(personIdOf),
      ...db.appointments.map(item => String(item.personId || ''))
    ]);

    return [...ids]
      .filter(Boolean)
      .map(id => {
        const person = personById(id);

        if (!person) return null;

        const appointment = appointmentFor(id);

        return {
          person,
          personId: id,
          appointment,
          relationshipActive: hasRelationship(person, 'Director')
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        const rankDifference =
          boardRank(a.appointment) - boardRank(b.appointment);

        if (rankDifference !== 0) return rankDifference;

        return fullName(a.person).localeCompare(fullName(b.person));
      });
  }

  function activeBoardRecords() {
    return boardRecords().filter(({ appointment }) =>
      isActiveAppointment(appointment)
    );
  }

  function boardCounts() {
    const records = boardRecords();

    const counts = {
      total: records.length,
      active: 0,
      CEO: 0,
      COO: 0,
      CFO: 0,
      CTO: 0,
      executive: 0,
      nonExecutive: 0,
      appointed: 0,
      pending: 0,
      ended: 0,
      suspended: 0,
      unappointed: 0,
      unclassified: 0
    };

    records.forEach(({ appointment }) => {
      if (!appointment) {
        counts.unappointed++;
        return;
      }

      if (appointment.status === 'Pending') counts.pending++;
      if (appointment.status === 'Ended') counts.ended++;
      if (appointment.status === 'Suspended') counts.suspended++;

      if (!isActiveAppointment(appointment)) return;

      counts.active++;
      counts.appointed++;

      const position = normalizePosition(
        appointment.category,
        appointment.role
      );

      if (position === 'Unclassified') {
        counts.unclassified++;
        return;
      }

      if (['CEO', 'COO', 'CFO', 'CTO'].includes(position)) {
        counts[position]++;
      }

      const classification = boardClassification(appointment);

      if (classification === 'Executive') {
        counts.executive++;
      } else if (classification === 'Non-Executive') {
        counts.nonExecutive++;
      }
    });

    return counts;
  }

  function officeAppointment(office) {
    return db.appointments.find(item =>
      isCurrentOfficeAppointment(item, office)
    ) || null;
  }

  function pendingOfficeAppointment(office) {
    return db.appointments.find(item =>
      item.status === 'Pending' &&
      normalizePosition(item.category, item.role) === office
    ) || null;
  }

  function ownershipRecords() {
    const ids = new Set([
      ...shareholders().map(personIdOf),
      ...db.ownershipEntries.map(entry => String(entry.personId || ''))
    ]);

    return [...ids]
      .filter(Boolean)
      .flatMap(id => {
        const person = personById(id);

        if (!person) return [];

        const entries = ownershipEntriesFor(id);

        if (!entries.length) {
          return [{
            person,
            personId: id,
            ownership: null,
            relationshipActive: hasRelationship(person, 'Shareholder')
          }];
        }

        return entries.map(ownership => ({
          person,
          personId: id,
          ownership,
          relationshipActive: hasRelationship(person, 'Shareholder')
        }));
      });
  }

  /* =========================================
     OWNERSHIP CALCULATIONS
  ========================================= */

  function countsTowardOwnership(status) {
    return COUNTED_OWNERSHIP_STATUSES.includes(
      status || 'Recorded'
    );
  }

  function recordedShares() {
    return db.ownershipEntries
      .filter(entry => countsTowardOwnership(entry.status))
      .reduce(
        (sum, entry) => sum + Number(entry.shares || 0),
        0
      );
  }

  function percentage(shares, status = 'Recorded') {
    if (!countsTowardOwnership(status)) return '—';

    const total = recordedShares();

    return total
      ? ((Number(shares || 0) / total) * 100).toFixed(2) + '%'
      : '—';
  }

  function ownershipPreview(
    shares,
    excludedId = null,
    status = 'Recorded'
  ) {
    if (!countsTowardOwnership(status)) return '—';

    const otherShares = db.ownershipEntries
      .filter(entry =>
        entry.id !== excludedId &&
        countsTowardOwnership(entry.status)
      )
      .reduce(
        (sum, entry) => sum + Number(entry.shares || 0),
        0
      );

    const currentShares = Math.max(
      0,
      Number(shares) || 0
    );

    const total = otherShares + currentShares;

    return total
      ? ((currentShares / total) * 100).toFixed(2) + '%'
      : '—';
  }

  function ownershipSummaryForPerson(personId) {
    const entries = ownershipEntriesFor(personId);

    const qualifying = entries.filter(entry =>
      countsTowardOwnership(entry.status)
    );

    const shares = qualifying.reduce(
      (sum, entry) => sum + Number(entry.shares || 0),
      0
    );

    const classes = [...new Set(
      qualifying
        .map(entry => entry.className)
        .filter(Boolean)
    )];

    const total = recordedShares();

    const proportion = total > 0 && shares > 0
      ? ((shares / total) * 100).toFixed(2) + '%'
      : '—';

    return {
      entries,
      qualifying,
      shares,
      classes,
      proportion,
      entryCount: entries.length,
      hasRecordedShares: qualifying.length > 0
    };
  }

  function updateOwnershipProportion() {
    const form = document.getElementById('gov-form');

    if (!form || modal?.type !== 'ownership') return;

    const sharesInput = form.querySelector('[name="shares"]');
    const proportionInput = form.querySelector('[name="proportion"]');
    const statusInput = form.querySelector('[name="status"]');

    if (!sharesInput || !proportionInput) return;

    proportionInput.value = ownershipPreview(
      sharesInput.value,
      modal.id || null,
      statusInput?.value || 'Recorded'
    );
  }

  /* =========================================
     STATUS PILL
  ========================================= */

  function pill(status) {
    const value = status || 'Not recorded';

    const className = String(value)
      .toLowerCase()
      .replace(/[^a-z]+/g, '-');

    return `
      <span class="gov-status ${esc(className)}">
        ${esc(value)}
      </span>
    `;
  }

  function classificationPill(record) {
    if (!record) return pill('Not appointed');

    const classification = boardClassification(record);

    return pill(
      classification === 'Unclassified'
        ? 'Classification required'
        : classification
    );
  }

  /* =========================================
     PAGE LAYOUT
  ========================================= */

  function shell(body) {
    if (!root) return;

    root.innerHTML = `
      <div class="page-heading gov-heading">
        <div>
          <div class="eyebrow">
            NEMS MODULE
            <span class="eyebrow-line"></span>
            LIVE WORKSPACE
          </div>

          <h1>Governance<span>.</span></h1>

          <p class="page-subtitle">
            Board composition, appointments, ownership records
            and formal decisions.
          </p>
        </div>

        <div class="heading-actions">
          <button class="button button-quiet" data-gov="back">
            <span>Back to overview</span>
          </button>

          <button class="button button-primary" data-gov="new">
            <span>New record</span>
          </button>
        </div>
      </div>

      <div class="gov-banner">
        <span>LIVE PEOPLE &amp; HR INTEGRATION</span>
        <span>
          Personnel details and profile images are synchronised
          from People &amp; HR.
        </span>
      </div>

      <nav class="gov-tabs" aria-label="Governance sections">
        ${tabs.map(([key, label]) => `
          <button
            data-gov-tab="${key}"
            class="${tab === key ? 'active' : ''}"
          >
            ${label}
          </button>
        `).join('')}
      </nav>

      ${body}

      <footer class="page-footer">
        <span><b>NETTOON</b> Governance</span>
        <span>Company governance workspace</span>
      </footer>
    `;
  }

  /* =========================================
     BOARD MEMBER DIRECTORY
  ========================================= */

  function boardMemberCard({ person, personId, appointment }) {
    const ownership = ownershipSummaryForPerson(personId);
    const position = boardPositionLabel(appointment);
    const classification = boardClassification(appointment);

    const shareClass = ownership.classes.length
      ? ownership.classes.join(', ')
      : 'Not recorded';

    const shareValue = ownership.hasRecordedShares
      ? fmt(ownership.shares)
      : '—';

    const ownershipValue = ownership.hasRecordedShares
      ? ownership.proportion
      : '—';

    return `
      <article class="gov-board-member-card">
        <div class="gov-board-member-top">
          <div class="gov-board-member-identity">
            ${profileImage(person)}

            <div class="gov-board-member-name">
              <h3>${esc(fullName(person))}</h3>
              <span>${esc(personId)}</span>
            </div>
          </div>

          ${pill(appointment.status)}
        </div>

        <div class="gov-board-member-position">
          <span class="gov-board-member-label">BOARD POSITION</span>
          <strong>${esc(position)}</strong>
          <span class="gov-board-classification">
            ${esc(classification === 'Unclassified'
              ? 'Classification required'
              : classification)}
          </span>
        </div>

        <div class="gov-board-member-details">
          <div class="gov-board-member-detail">
            <span>Personnel ID</span>
            <strong>${esc(personId)}</strong>
          </div>

          <div class="gov-board-member-detail">
            <span>Department</span>
            <strong>${esc(person.department || 'Not assigned')}</strong>
          </div>

          <div class="gov-board-member-detail">
            <span>Share class</span>
            <strong>${esc(shareClass)}</strong>
          </div>

          <div class="gov-board-member-detail">
            <span>Appointment date</span>
            <strong>${esc(appointment.appointed || 'Not recorded')}</strong>
          </div>
        </div>

        <div class="gov-board-member-equity">
          <div>
            <span>NUMBER OF SHARES</span>
            <strong>${shareValue}</strong>
          </div>

          <div>
            <span>RECORDED OWNERSHIP</span>
            <strong>${ownershipValue}</strong>
          </div>
        </div>

        ${ownership.entryCount
          ? `
            <p class="gov-board-member-footnote">
              ${ownership.entryCount} ownership record(s) linked.
              ${ownership.hasRecordedShares
                ? 'Only Recorded and Issued entries are included.'
                : 'No qualifying share quantity has been recorded.'}
            </p>
          `
          : `
            <p class="gov-board-member-footnote">
              No ownership entries are linked to this member.
            </p>
          `}

        <div class="gov-board-member-actions">
          <button
            class="gov-row-action"
            data-gov-person-edit="${esc(personId)}"
          >
            Edit appointment
          </button>

          <button
            class="gov-row-action"
            data-gov-person-ownership-add="${esc(personId)}"
          >
            Add share record
          </button>
        </div>
      </article>
    `;
  }

  function boardStructure() {
    const activeMembers = activeBoardRecords();
    const counts = boardCounts();

    const sortedMembers = [...activeMembers].sort((a, b) => {
      const rankDifference =
        boardRank(a.appointment) - boardRank(b.appointment);

      if (rankDifference !== 0) return rankDifference;

      return fullName(a.person).localeCompare(fullName(b.person));
    });

    return `
      <section class="gov-board-directory">
        <div class="gov-board-directory-heading">
          <div>
            <div class="section-kicker">BOARD STRUCTURE</div>
            <h2>Board Members</h2>
            <p>
              Formally appointed board members, linked to their
              People &amp; HR profiles and ownership records.
            </p>
          </div>

          <button class="text-action" data-gov-tab="board">
            Manage board
          </button>
        </div>

        <div class="gov-board-directory-summary">
          <div>
            <span>ACTIVE APPOINTMENTS</span>
            <strong>${counts.active}</strong>
          </div>

          <div>
            <span>EXECUTIVE</span>
            <strong>${counts.executive}</strong>
          </div>

          <div>
            <span>NON-EXECUTIVE</span>
            <strong>${counts.nonExecutive}</strong>
          </div>

          <div>
            <span>PENDING</span>
            <strong>${counts.pending}</strong>
          </div>
        </div>

        ${counts.unclassified
          ? `
            <div class="gov-board-directory-warning">
              ${counts.unclassified} active appointment(s) require
              classification review. They are retained in the register
              and excluded from executive and non-executive totals.
            </div>
          `
          : ''}

        <div class="gov-board-member-grid">
          ${sortedMembers.map(boardMemberCard).join('') || `
            <div class="gov-board-directory-empty">
              <h3>No active board appointments</h3>
              <p>
                No current officeholders or board members have been
                formally appointed in Governance. Add a board appointment
                to populate this directory.
              </p>
              <button class="button button-outline" data-gov-tab="board">
                Open board register
              </button>
            </div>
          `}
        </div>

        <p class="gov-board-directory-note">
          Board positions are determined by formal Governance appointments.
          Shareholding figures are drawn from the Ownership Register.
          A Director or Shareholder relationship in People &amp; HR does not
          independently establish a board appointment or share allocation.
        </p>
      </section>
    `;
  }

  /* =========================================
     OVERVIEW
  ========================================= */

  function overview() {
    const board = boardRecords();
    const boardSummary = boardCounts();
    const holders = ownershipRecords();

    const openResolutions = db.resolutions.filter(item =>
      ['Draft', 'Pending', 'Under review'].includes(item.status)
    ).length;

    return `
      <div class="gov-metrics">
        <article class="gov-metric">
          <small>ACTIVE APPOINTMENTS</small>
          <strong>${String(boardSummary.active).padStart(2, '0')}</strong>
          <span>Current formal board appointments</span>
        </article>

        <article class="gov-metric">
          <small>EXECUTIVE MEMBERS</small>
          <strong>${String(boardSummary.executive).padStart(2, '0')}</strong>
          <span>Active executive appointments</span>
        </article>

        <article class="gov-metric">
          <small>NON-EXECUTIVE MEMBERS</small>
          <strong>${String(boardSummary.nonExecutive).padStart(2, '0')}</strong>
          <span>Active non-executive appointments</span>
        </article>

        <article class="gov-metric">
          <small>OPEN DECISIONS</small>
          <strong>${String(openResolutions).padStart(2, '0')}</strong>
          <span>Draft or pending resolutions</span>
        </article>
      </div>

      ${boardStructure()}

      <div class="gov-overview-grid">
        <section class="panel">
          <div class="panel-heading">
            <div>
              <div class="section-kicker">BOARD REGISTER</div>
              <h2>Board appointments</h2>
              <p>Personnel and formal appointment information.</p>
            </div>

            <button class="text-action" data-gov-tab="board">
              View register
            </button>
          </div>

          ${board.slice(0, 5).map(({ person, personId, appointment, relationshipActive }) => `
            <div class="gov-list-row">
              ${profileImage(person)}

              <div class="gov-list-main">
                <strong>${esc(fullName(person))}</strong>
                <small>
                  ${esc(
                    appointment
                      ? boardPositionLabel(appointment)
                      : 'Appointment not recorded'
                  )}
                  · ${esc(personId)}
                </small>
              </div>

              ${pill(
                appointment?.status ||
                (relationshipActive ? 'Not appointed' : 'Relationship changed')
              )}
            </div>
          `).join('') || `
            <p class="gov-empty">
              No personnel currently have a Director relationship
              or linked appointment in People &amp; HR.
            </p>
          `}
        </section>

        <section class="panel">
          <div class="panel-heading">
            <div>
              <div class="section-kicker">FORMAL DECISIONS</div>
              <h2>Recent resolutions</h2>
              <p>Recorded proposals, approvals and formal outcomes.</p>
            </div>

            <button class="text-action" data-gov-tab="resolutions">
              View register
            </button>
          </div>

          ${db.resolutions.slice(0, 4).map(resolution => `
            <div class="gov-decision">
              <div>
                <strong>${esc(resolution.title)}</strong>
                <small>
                  ${esc(resolution.reference || resolution.id)}
                  · ${esc(resolution.date || 'Date not recorded')}
                </small>
              </div>

              ${pill(resolution.status)}
            </div>
          `).join('') || `
            <p class="gov-empty">
              No resolutions have been recorded.
            </p>
          `}
        </section>
      </div>

      <section class="panel gov-ownership-preview">
        <div class="panel-heading">
          <div>
            <div class="section-kicker">OWNERSHIP &amp; CAPITAL</div>
            <h2>Ownership register snapshot</h2>
            <p>
              Shareholders are sourced from People &amp; HR.
              Share quantities appear only when recorded.
            </p>
          </div>

          <button class="text-action" data-gov-tab="ownership">
            Open ownership register
          </button>
        </div>

        ${ownershipTable(holders.slice(0, 5))}

        <p class="gov-disclaimer">
          A Shareholder relationship does not by itself establish
          a share quantity, issued capital, voting rights
          or beneficial ownership.
        </p>
      </section>
    `;
  }

  /* =========================================
     OWNERSHIP TABLE
  ========================================= */

  function ownershipTable(records, showActions = false) {
    return `
      <div class="gov-table-wrap">
        <table class="gov-table">
          <thead>
            <tr>
              <th>Shareholder</th>
              <th>Personnel ID</th>
              <th>Share class</th>
              <th>Shares</th>
              <th>Recorded proportion</th>
              <th>Record status</th>
              ${showActions ? '<th>Actions</th>' : ''}
            </tr>
          </thead>

          <tbody>
            ${records.map(({ person, personId, ownership, relationshipActive }) => `
              <tr>
                <td>
                  <div class="gov-person-cell">
                    ${profileImage(person)}
                    <strong>${esc(fullName(person))}</strong>
                  </div>
                  ${!relationshipActive
                    ? '<small>People &amp; HR relationship changed</small>'
                    : ''}
                </td>

                <td>${esc(personId)}</td>
                <td>${esc(ownership?.className || 'Not recorded')}</td>
                <td>${ownership ? fmt(ownership.shares) : 'Not recorded'}</td>
                <td>
                  ${ownership
                    ? percentage(ownership.shares, ownership.status)
                    : '—'}
                </td>
                <td>${pill(ownership?.status || 'Not recorded')}</td>

                ${showActions ? `
                  <td>
                    <div class="gov-row-actions">
                      ${ownership ? `
                        <button
                          class="gov-row-action"
                          data-gov-ownership-edit="${esc(ownership.id)}"
                        >
                          Edit
                        </button>
                      ` : ''}

                      <button
                        class="gov-row-action"
                        data-gov-person-ownership-add="${esc(personId)}"
                      >
                        Add entry
                      </button>
                    </div>
                  </td>
                ` : ''}
              </tr>
            `).join('') || `
              <tr>
                <td colspan="${showActions ? 7 : 6}">
                  <div class="gov-empty">
                    No People &amp; HR shareholder records found.
                  </div>
                </td>
              </tr>
            `}
          </tbody>
        </table>
      </div>
    `;
  }

  /* =========================================
     BOARD REGISTER
  ========================================= */

  function boardRegister() {
    const records = boardRecords().filter(({ person, personId, appointment }) => {
      const searchable = [
        fullName(person),
        personId,
        person.email,
        person.phone,
        person.department,
        person.title,
        appointment?.role,
        appointment?.category,
        appointment?.classification,
        appointment?.status
      ].join(' ').toLowerCase();

      return searchable.includes(query);
    });

    const summary = boardCounts();

    return `
      <section class="panel gov-register">
        <div class="gov-register-head">
          <div>
            <div class="section-kicker">BOARD REGISTER</div>
            <h2>Board &amp; appointments</h2>
            <p>
              ${records.length} board member record(s).
              Member identity is managed in People &amp; HR.
            </p>
          </div>

          <div class="gov-register-actions">
            <input
              class="gov-search"
              id="gov-search"
              value="${esc(query)}"
              placeholder="Search board members..."
              aria-label="Search board members"
            >

            <button class="button button-outline" data-gov="export">
              Export CSV
            </button>
          </div>
        </div>

        <div class="gov-board-summary">
          <div><small>CEO</small><strong>${summary.CEO}</strong></div>
          <div><small>COO</small><strong>${summary.COO}</strong></div>
          <div><small>CFO</small><strong>${summary.CFO}</strong></div>
          <div><small>CTO</small><strong>${summary.CTO}</strong></div>
          <div><small>Executive</small><strong>${summary.executive}</strong></div>
          <div><small>Non-Executive</small><strong>${summary.nonExecutive}</strong></div>
        </div>

        <div class="gov-table-wrap">
          <table class="gov-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Personnel ID</th>
                <th>Appointment / office</th>
                <th>Classification</th>
                <th>Department</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>

            <tbody>
              ${records.map(({ person, personId, appointment, relationshipActive }) => `
                <tr>
                  <td>
                    <div class="gov-person-cell">
                      ${profileImage(person)}
                      <strong>${esc(fullName(person))}</strong>
                    </div>
                    ${!relationshipActive
                      ? '<small>Director relationship changed</small>'
                      : ''}
                  </td>

                  <td>${esc(personId)}</td>

                  <td>
                    ${appointment
                      ? esc(boardPositionLabel(appointment))
                      : '<span>Appointment not recorded</span>'}
                    <small>
                      ${esc(appointment?.appointed || 'Appointment date not recorded')}
                    </small>
                  </td>

                  <td>
                    ${appointment
                      ? classificationPill(appointment)
                      : pill('Not appointed')}
                  </td>

                  <td>${esc(person.department || 'Not assigned')}</td>
                  <td>${esc(person.phone || 'Not recorded')}</td>
                  <td>${esc(person.email || 'Not recorded')}</td>

                  <td>
                    ${pill(
                      appointment?.status ||
                      (relationshipActive ? 'Not appointed' : 'Relationship changed')
                    )}
                  </td>

                  <td>
                    <button
                      class="gov-row-action"
                      data-gov-person-edit="${esc(personId)}"
                    >
                      ${appointment ? 'Edit appointment' : 'Add appointment'}
                    </button>
                  </td>
                </tr>
              `).join('') || `
                <tr>
                  <td colspan="9">
                    <div class="gov-empty">
                      No Directors are currently recorded in People &amp; HR.
                      Add or update a person's Director relationship there
                      to make them eligible for a new board appointment.
                    </div>
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <p class="gov-disclaimer">
          Officeholder and composition totals include active formal
          appointments only. Pending, ended and suspended appointments
          remain visible in this register but are not current appointments.
          Legacy appointments without a recognized position are marked
          Classification required and excluded from composition totals.
        </p>
      </section>
    `;
  }

  /* =========================================
     OWNERSHIP REGISTER
  ========================================= */

  function ownershipRegister() {
    const records = ownershipRecords().filter(({ person, personId, ownership }) => {
      const searchable = [
        fullName(person),
        personId,
        person.email,
        person.phone,
        ownership?.className,
        ownership?.status
      ].join(' ').toLowerCase();

      return searchable.includes(query);
    });

    return `
      <section class="panel gov-register">
        <div class="gov-register-head">
          <div>
            <div class="section-kicker">OWNERSHIP REGISTER</div>
            <h2>Shareholders &amp; ownership entries</h2>
            <p>
              ${records.length} register row(s).
              Multiple entries and share classes are supported.
            </p>
          </div>

          <div class="gov-register-actions">
            <input
              class="gov-search"
              id="gov-search"
              value="${esc(query)}"
              placeholder="Search shareholders..."
              aria-label="Search shareholders"
            >

            <button class="button button-outline" data-gov="export">
              Export CSV
            </button>
          </div>
        </div>

        ${ownershipTable(records, true)}

        <p class="gov-disclaimer">
          Only Recorded and Issued ownership entries contribute
          to the recorded share total. No share allocation is
          inferred from a person's People &amp; HR relationship.
        </p>
      </section>
    `;
  }

  /* =========================================
     RESOLUTIONS AND MEETINGS
  ========================================= */

  function simpleRegister(kind) {
    const isResolution = kind === 'resolutions';
    const records = db[kind] || [];

    const filtered = records.filter(record =>
      JSON.stringify(record).toLowerCase().includes(query)
    );

    const heading = isResolution
      ? 'Resolutions register'
      : 'Meeting records';

    const headers = isResolution
      ? [
          'Resolution',
          'Type',
          'Date',
          'Reference',
          'Responsible',
          'Status',
          ''
        ]
      : [
          'Meeting',
          'Type',
          'Date',
          'Attendees',
          'Record status',
          ''
        ];

    return `
      <section class="panel gov-register">
        <div class="gov-register-head">
          <div>
            <div class="section-kicker">${kind.toUpperCase()} REGISTER</div>
            <h2>${heading}</h2>
            <p>${filtered.length} recorded item(s).</p>
          </div>

          <div class="gov-register-actions">
            <input
              class="gov-search"
              id="gov-search"
              value="${esc(query)}"
              placeholder="Search records..."
              aria-label="Search records"
            >

            <button class="button button-outline" data-gov="export">
              Export CSV
            </button>
          </div>
        </div>

        <div class="gov-table-wrap">
          <table class="gov-table">
            <thead>
              <tr>
                ${headers.map(header => `<th>${header}</th>`).join('')}
              </tr>
            </thead>

            <tbody>
              ${filtered.map(record => isResolution ? `
                <tr>
                  <td>
                    <strong>${esc(record.title)}</strong>
                    <small>${esc(record.summary || '')}</small>
                  </td>
                  <td>${esc(record.type)}</td>
                  <td>${esc(record.date)}</td>
                  <td>${esc(record.reference || record.id)}</td>
                  <td>${esc(record.owner || 'Not assigned')}</td>
                  <td>${pill(record.status)}</td>
                  <td>
                    <button
                      class="gov-row-action"
                      data-gov-edit="${esc(record.id)}"
                    >
                      Open / edit
                    </button>
                  </td>
                </tr>
              ` : `
                <tr>
                  <td>
                    <strong>${esc(record.title)}</strong>
                    <small>${esc(record.id)}</small>
                  </td>
                  <td>${esc(record.kind)}</td>
                  <td>${esc(record.date)}</td>
                  <td>${esc(
                    (record.attendeeIds || [])
                      .map(id => {
                        const person = personById(id);
                        const appointment = appointmentFor(id);

                        if (!person) return id;

                        return appointment
                          ? `${fullName(person)} (${boardPositionLabel(appointment)})`
                          : fullName(person);
                      })
                      .join(', ') || record.attendees || 'Not recorded'
                  )}</td>
                  <td>${pill(record.status)}</td>
                  <td>
                    <button
                      class="gov-row-action"
                      data-gov-edit="${esc(record.id)}"
                    >
                      Open / edit
                    </button>
                  </td>
                </tr>
              `).join('') || `
                <tr>
                  <td colspan="${headers.length}">
                    <div class="gov-empty">
                      No records have been created.
                    </div>
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  /* =========================================
     RENDER
  ========================================= */

  function render() {
    if (!root) return;

    let body;

    if (tab === 'overview') {
      body = overview();
    } else if (tab === 'board') {
      body = boardRegister();
    } else if (tab === 'ownership') {
      body = ownershipRegister();
    } else if (
      tab === 'resolutions' ||
      tab === 'meetings'
    ) {
      body = simpleRegister(tab);
    } else {
      tab = 'overview';
      body = overview();
    }

    shell(body);
    refreshProfileImages();
  }

  /* =========================================
     FORM HELPERS
  ========================================= */

  function inputField(
    label,
    name,
    type = 'text',
    value = '',
    required = true
  ) {
    return `
      <label>
        ${label}${required ? ' *' : ''}

        <input
          name="${name}"
          type="${type}"
          value="${esc(value)}"
          ${required ? 'required' : ''}
          ${type === 'number' ? 'min="1" step="1"' : ''}
        >
      </label>
    `;
  }

  function selectField(
    label,
    name,
    options,
    selected = ''
  ) {
    return `
      <label>
        ${label}

        <select name="${name}">
          ${options.map(option => `
            <option
              value="${esc(option)}"
              ${selected === option ? 'selected' : ''}
            >
              ${esc(option)}
            </option>
          `).join('')}
        </select>
      </label>
    `;
  }

  function textareaField(label, name, value = '') {
    return `
      <label class="gov-full">
        ${label}
        <textarea name="${name}" rows="3">${esc(value)}</textarea>
      </label>
    `;
  }

  /* =========================================
     BOARD FORM
  ========================================= */

  function boardFields(record = {}) {
    const linkedPerson = personById(record.personId);

    const normalized = normalizePosition(
      record.category,
      record.role
    );

    const selectedPosition = BOARD_POSITIONS.some(
      item => item.value === normalized
    ) ? normalized : '';

    const relationshipChanged =
      linkedPerson &&
      !hasRelationship(linkedPerson, 'Director');

    const legacyPosition = normalized === 'Unclassified';

    return `
      <label class="gov-full">
        People &amp; HR Director *

        <select name="personId" required>
          ${linkedPersonOptions(record.personId || '', 'Director')}
        </select>

        <small>
          Select an existing Director from People &amp; HR.
          Personnel identity, contact information, department
          and photograph remain managed by People &amp; HR.
        </small>

        ${relationshipChanged ? `
          <small class="gov-form-warning">
            This person's Director relationship has changed.
            The existing Governance appointment is retained.
            Verify the person's eligibility before making changes.
          </small>
        ` : ''}
      </label>

      ${legacyPosition ? `
        <div class="gov-full gov-form-warning">
          This appointment contains a legacy position or classification
          that cannot safely be mapped to the current hierarchy.
          Select the correct position below to classify this record.
          The original value is preserved until you save a replacement.
          <small>
            Previous position: ${esc(record.role || record.category || 'Not recorded')}
          </small>
        </div>
      ` : ''}

      <label class="gov-full">
        Board position / appointment *

        <select name="category" required>
          ${boardPositionOptions(selectedPosition)}
        </select>

        <small>
          Select one of the six defined board positions.
          Classification is assigned automatically.
        </small>
      </label>

      <label>
        Classification

        <input
          type="text"
          value="${esc(
            selectedPosition
              ? positionDetails(selectedPosition).classification
              : 'Select a position'
          )}"
          readonly
          data-gov-classification
        >
      </label>

      ${inputField(
        'Effective / appointment date',
        'appointed',
        'date',
        record.appointed || '',
        false
      )}

      ${inputField(
        'Term end date',
        'termEnd',
        'date',
        record.termEnd || '',
        false
      )}

      ${selectField(
        'Appointment status',
        'status',
        ['Active', 'Pending', 'Ended', 'Suspended'],
        record.status || 'Active'
      )}

      ${textareaField(
        'Appointment notes',
        'notes',
        record.notes || ''
      )}
    `;
  }

  /* =========================================
     FORM CONTENT
  ========================================= */

  function fields(type, record = {}) {
    let content = '';

    if (type === 'board') {
      content = boardFields(record);
    }

    if (type === 'ownership') {
      content = `
        <label class="gov-full">
          People &amp; HR shareholder *

          <select name="personId" required>
            ${linkedPersonOptions(record.personId || '', 'Shareholder')}
          </select>

          <small>
            Select an existing Shareholder from People &amp; HR.
            Personnel identity and photograph remain linked
            to the original personnel record.
          </small>
        </label>

        ${selectField(
          'Share class',
          'className',
          ['Ordinary', 'Preference', 'Founder', 'Other'],
          record.className || 'Ordinary'
        )}

        ${inputField(
          'Shares',
          'shares',
          'number',
          record.shares ?? ''
        )}

        <label>
          Recorded proportion

          <input
            type="text"
            name="proportion"
            value="${esc(
              ownershipPreview(
                record.shares,
                record.id || null,
                record.status || 'Recorded'
              )
            )}"
            readonly
          >

          <small>
            Automatically calculated against the total of
            qualifying recorded ownership entries.
          </small>
        </label>

        ${inputField(
          'Effective date',
          'asOf',
          'date',
          record.asOf || '',
          false
        )}

        ${selectField(
          'Record status',
          'status',
          [
            'Proposed',
            'Recorded',
            'Issued',
            'Transferred',
            'Cancelled'
          ],
          record.status || 'Recorded'
        )}

        ${textareaField(
          'Ownership record notes',
          'notes',
          record.notes || ''
        )}
      `;
    }

    if (type === 'resolutions') {
      content = `
        ${inputField(
          'Resolution title',
          'title',
          'text',
          record.title || ''
        )}

        ${selectField(
          'Resolution type',
          'type',
          [
            'Board resolution',
            'Shareholder resolution',
            'Written resolution',
            'Committee resolution',
            'Other'
          ],
          record.type || 'Board resolution'
        )}

        ${inputField(
          'Decision date',
          'date',
          'date',
          record.date || ''
        )}

        ${inputField(
          'Reference number',
          'reference',
          'text',
          record.reference || '',
          false
        )}

        <label class="gov-full">
          Responsible board member

          <select name="ownerPersonId">
            <option value="">Select a board member (optional)</option>

            ${boardRecords().map(({ person, personId, appointment }) => `
              <option
                value="${esc(personId)}"
                ${record.ownerPersonId === personId ? 'selected' : ''}
              >
                ${esc(fullName(person))}
                · ${esc(
                  appointment
                    ? boardPositionLabel(appointment)
                    : 'Appointment not recorded'
                )}
              </option>
            `).join('')}
          </select>
        </label>

        ${inputField(
          'Responsible person / office',
          'owner',
          'text',
          record.owner || '',
          false
        )}

        ${selectField(
          'Status',
          'status',
          [
            'Draft',
            'Pending',
            'Under review',
            'Approved',
            'Rejected',
            'Withdrawn'
          ],
          record.status || 'Draft'
        )}

        ${textareaField(
          'Summary / decision text',
          'summary',
          record.summary || ''
        )}
      `;
    }

    if (type === 'meetings') {
      const selectedAttendees = Array.isArray(record.attendeeIds)
        ? record.attendeeIds.map(String)
        : [];

      const board = boardRecords();
      const boardIds = new Set(board.map(item => item.personId));

      const otherPeople = people()
        .filter(person => !boardIds.has(personIdOf(person)))
        .sort((a, b) =>
          fullName(a).localeCompare(fullName(b))
        );

      content = `
        ${inputField(
          'Meeting title',
          'title',
          'text',
          record.title || ''
        )}

        ${selectField(
          'Meeting type',
          'kind',
          [
            'Board meeting',
            'Shareholder meeting',
            'Committee meeting',
            'Annual general meeting',
            'Special meeting',
            'Other'
          ],
          record.kind || 'Board meeting'
        )}

        ${inputField(
          'Meeting date',
          'date',
          'date',
          record.date || ''
        )}

        ${selectField(
          'Record status',
          'status',
          [
            'Scheduled',
            'Held — minutes pending',
            'Minutes recorded',
            'Cancelled'
          ],
          record.status || 'Scheduled'
        )}

        <label class="gov-full">
          Attendees

          <select name="attendeeIds" multiple size="8">
            <optgroup label="Board members">
              ${board.map(({ person, personId, appointment }) => `
                <option
                  value="${esc(personId)}"
                  ${selectedAttendees.includes(personId) ? 'selected' : ''}
                >
                  ${esc(fullName(person))}
                  · ${esc(
                    appointment
                      ? boardPositionLabel(appointment)
                      : 'No appointment'
                  )}
                </option>
              `).join('')}
            </optgroup>

            <optgroup label="Other People &amp; HR personnel">
              ${otherPeople.map(person => {
                const id = personIdOf(person);

                return `
                  <option
                    value="${esc(id)}"
                    ${selectedAttendees.includes(id) ? 'selected' : ''}
                  >
                    ${esc(fullName(person))} · ${esc(id)}
                  </option>
                `;
              }).join('')}
            </optgroup>
          </select>

          <small>
            Board members are listed first according to the
            Governance hierarchy. Select additional attendees
            from People &amp; HR where necessary.
          </small>
        </label>

        ${textareaField(
          'Agenda / minutes notes',
          'notes',
          record.notes || ''
        )}
      `;
    }

    return content;
  }

  /* =========================================
     OPEN FORM
  ========================================= */

  function openForm(
    type,
    id = null,
    personId = null,
    forceNew = false
  ) {
    const list = listForType[type];

    if (!list) return;

    let record = id
      ? db[list].find(item => item.id === id) || null
      : null;

    if (type === 'board' && personId && !id) {
      record = appointmentFor(personId);
    }

    if (type === 'ownership' && personId && !forceNew) {
      record = ownershipFor(personId);
    }

    if (type === 'ownership' && forceNew) {
      record = null;
    }

    modal = {
      type,
      id: record?.id || null,
      list,
      personId: record?.personId || personId || null
    };

    const linkedPerson = modal.personId
      ? personById(modal.personId)
      : null;

    const isEditing = Boolean(record);

    const wrap = document.createElement('div');
    wrap.className = 'gov-modal-backdrop';
    wrap.id = 'gov-modal';

    wrap.innerHTML = `
      <section
        class="gov-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gov-modal-title"
      >
        <header>
          <div>
            <div class="section-kicker">
              GOVERNANCE · ${isEditing ? 'UPDATE RECORD' : 'NEW RECORD'}
            </div>

            <h2 id="gov-modal-title">
              ${isEditing ? 'Edit' : 'Create'}
              ${typeLabels[type].toLowerCase()}
            </h2>
          </div>

          <button
            type="button"
            class="modal-close"
            data-gov="close"
            aria-label="Close"
          >
            <img
              src="https://api.iconify.design/lucide/x.svg?color=%238b929e"
              alt=""
              aria-hidden="true"
            >
          </button>
        </header>

        ${linkedPerson ? `
          <div class="gov-linked-person">
            ${profileImage(linkedPerson)}

            <div>
              <strong>${esc(fullName(linkedPerson))}</strong>
              <small>
                ${esc(personIdOf(linkedPerson))}
                · ${esc(linkedPerson.email || 'No email recorded')}
              </small>
            </div>
          </div>
        ` : ''}

        <form id="gov-form">
          <div class="gov-form-grid">
            ${fields(type, {
              ...(record || {}),
              personId: modal.personId || ''
            })}
          </div>

          <div class="gov-form-foot">
            <button
              type="button"
              class="button button-quiet"
              data-gov="close"
            >
              Cancel
            </button>

            <button class="button button-primary" type="submit">
              ${isEditing ? 'Save changes' : 'Create record'}
            </button>
          </div>

          <p class="gov-disclaimer">
            Governance records are stored in this browser prototype.
            They are not a statutory register or legal filing.
          </p>
        </form>
      </section>
    `;

    document.getElementById('gov-modal')?.remove();
    document.body.append(wrap);

    if (type === 'ownership') {
      updateOwnershipProportion();
    }

    refreshProfileImages();

    wrap.querySelector('input, select')?.focus();
  }

  /* =========================================
     CSV EXPORT
  ========================================= */

  function exportCSV() {
    let data = [];

    if (tab === 'board') {
      data = boardRecords().map(({ person, personId, appointment, relationshipActive }) => ({
        personnelId: personId,
        name: fullName(person),
        department: person.department || '',
        phone: person.phone || '',
        email: person.email || '',
        boardPosition: appointment
          ? boardPositionLabel(appointment)
          : '',
        positionCode: appointment?.category || '',
        classification: appointment
          ? boardClassification(appointment)
          : '',
        appointmentDate: appointment?.appointed || '',
        termEnd: appointment?.termEnd || '',
        appointmentStatus: appointment?.status || '',
        directorRelationshipActive: relationshipActive ? 'Yes' : 'No',
        notes: appointment?.notes || ''
      }));
    } else if (tab === 'ownership') {
      data = ownershipRecords().map(({ person, personId, ownership, relationshipActive }) => ({
        ownershipRecordId: ownership?.id || '',
        personnelId: personId,
        name: fullName(person),
        phone: person.phone || '',
        email: person.email || '',
        shareClass: ownership?.className || '',
        shares: ownership?.shares ?? '',
        recordedProportion: ownership
          ? percentage(ownership.shares, ownership.status)
          : '',
        effectiveDate: ownership?.asOf || '',
        status: ownership?.status || 'Not recorded',
        shareholderRelationshipActive: relationshipActive ? 'Yes' : 'No',
        notes: ownership?.notes || ''
      }));
    } else {
      data = db[tab] || [];
    }

    if (!data.length) {
      window.NEMSApp?.toast('There are no records to export.');
      return;
    }

    const keys = [
      ...new Set(data.flatMap(item => Object.keys(item)))
    ];

    const csv = [
      keys.join(','),
      ...data.map(item =>
        keys.map(key =>
          '"' + String(item[key] ?? '').replace(/"/g, '""') + '"'
        ).join(',')
      )
    ].join('\n');

    const url = URL.createObjectURL(
      new Blob([csv], {
        type: 'text/csv;charset=utf-8'
      })
    );

    const link = document.createElement('a');
    link.href = url;
    link.download = `nems-governance-${tab}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    window.NEMSApp?.toast('Governance register exported.');
  }

  /* =========================================
     CLICK EVENTS
  ========================================= */

  document.addEventListener('click', event => {
    const target = event.target.closest([
      '[data-gov-tab]',
      '[data-gov]',
      '[data-gov-edit]',
      '[data-gov-person-edit]',
      '[data-gov-ownership-edit]',
      '[data-gov-person-ownership-add]'
    ].join(', '));

    if (!target) return;

    if (target.dataset.govTab) {
      tab = target.dataset.govTab;
      query = '';
      render();
      return;
    }

    if (target.dataset.govPersonEdit) {
      openForm('board', null, target.dataset.govPersonEdit);
      return;
    }

    if (target.dataset.govOwnershipEdit) {
      openForm('ownership', target.dataset.govOwnershipEdit);
      return;
    }

    if (target.dataset.govPersonOwnershipAdd) {
      openForm(
        'ownership',
        null,
        target.dataset.govPersonOwnershipAdd,
        true
      );
      return;
    }

    if (target.dataset.govEdit) {
      openForm(tab, target.dataset.govEdit);
      return;
    }

    if (target.dataset.gov === 'back') {
      window.NEMSNavigation?.showPage('dashboard');
      return;
    }

    if (target.dataset.gov === 'new') {
      if (tab === 'overview') {
        tab = 'board';
        query = '';
        render();
      }

      if (tab === 'board' && !directors().length) {
        window.NEMSApp?.toast(
          'Add a Director relationship to a person in People & HR first.'
        );
        return;
      }

      if (tab === 'ownership' && !shareholders().length) {
        window.NEMSApp?.toast(
          'Add a Shareholder relationship to a person in People & HR first.'
        );
        return;
      }

      if (!listForType[tab]) {
        window.NEMSApp?.toast(
          'Select a Governance register before creating a record.'
        );
        return;
      }

      openForm(tab);
      return;
    }

    if (target.dataset.gov === 'close') {
      document.getElementById('gov-modal')?.remove();
      modal = null;
      return;
    }

    if (target.dataset.gov === 'export') {
      exportCSV();
    }
  });

  /* =========================================
     SEARCH AND FORM INPUT EVENTS
  ========================================= */

  document.addEventListener('input', event => {
    if (event.target.name === 'shares') {
      updateOwnershipProportion();
      return;
    }

    if (event.target.id !== 'gov-search') return;

    const position = event.target.selectionStart;
    query = event.target.value.toLowerCase();

    render();

    const search = document.getElementById('gov-search');

    if (search) {
      search.focus();

      if (position !== null) {
        search.setSelectionRange(position, position);
      }
    }
  });

  document.addEventListener('change', event => {
    if (
      event.target.name === 'status' &&
      event.target.closest('#gov-form') &&
      modal?.type === 'ownership'
    ) {
      updateOwnershipProportion();
    }

    if (
      event.target.name === 'category' &&
      event.target.closest('#gov-form') &&
      modal?.type === 'board'
    ) {
      const classification = event.target.value
        ? positionDetails(event.target.value).classification
        : 'Select a position';

      const output = document.querySelector(
        '[data-gov-classification]'
      );

      if (output) output.value = classification;
    }
  });

  /* =========================================
     FORM SUBMISSION
  ========================================= */

  document.addEventListener('submit', event => {
    if (event.target.id !== 'gov-form') return;

    event.preventDefault();

    if (!modal) return;

    const form = event.target;
    const formData = new FormData(form);
    const values = Object.fromEntries(formData.entries());

    delete values.proportion;

    const { type, id, list } = modal;

    /* -----------------------------------------
       PEOPLE & HR VALIDATION
    ----------------------------------------- */

    if (type === 'board' || type === 'ownership') {
      const linked = personById(values.personId);

      if (!linked) {
        window.NEMSApp?.toast(
          'Select a valid People & HR member.'
        );
        return;
      }

      const canonicalId = personIdOf(linked);

      const requiredRelationship = type === 'board'
        ? 'Director'
        : 'Shareholder';

      const existingRecord = id
        ? db[list].find(item => item.id === id)
        : null;

      const isExistingLinkedRecord =
        existingRecord &&
        String(existingRecord.personId) === canonicalId;

      if (
        !hasRelationship(linked, requiredRelationship) &&
        !isExistingLinkedRecord
      ) {
        window.NEMSApp?.toast(
          `The selected person must have the ${requiredRelationship} relationship in People & HR.`
        );
        return;
      }

      values.personId = canonicalId;
    }

    /* -----------------------------------------
       BOARD APPOINTMENT VALIDATION
    ----------------------------------------- */

    if (type === 'board') {
      const position = BOARD_POSITIONS.find(
        item => item.value === values.category
      );

      if (!position) {
        window.NEMSApp?.toast(
          'Select a valid board position.'
        );
        return;
      }

      values.category = position.value;
      values.role = position.label;
      values.classification = position.classification;

      const isSubmittingActive =
        values.status === ACTIVE_APPOINTMENT_STATUS;

      /*
       * One active appointment per executive office.
       */

      if (
        isSubmittingActive &&
        EXECUTIVE_OFFICES.some(
          office => office.value === values.category
        )
      ) {
        const duplicatePosition = db.appointments.find(item =>
          item.id !== id &&
          normalizePosition(item.category, item.role) === values.category &&
          isActiveAppointment(item)
        );

        if (duplicatePosition) {
          window.NEMSApp?.toast(
            `An active ${position.label} appointment already exists. Update or end that appointment before assigning this office to another person.`
          );
          return;
        }
      }

      /*
       * One appointment record per person in this prototype.
       * Edit the existing record instead of creating a second one.
       */

      const duplicatePerson = db.appointments.find(item =>
        String(item.personId || '') === values.personId &&
        item.id !== id
      );

      if (duplicatePerson) {
        window.NEMSApp?.toast(
          'This person already has a Governance appointment record. Edit the existing appointment instead.'
        );
        return;
      }

      /*
       * Appointment date checks.
       */

      if (
        values.appointed &&
        values.termEnd &&
        values.termEnd < values.appointed
      ) {
        window.NEMSApp?.toast(
          'The term end date cannot be earlier than the appointment date.'
        );
        return;
      }
    }

    /* -----------------------------------------
       OWNERSHIP VALIDATION
    ----------------------------------------- */

    if (type === 'ownership') {
      const shares = Number(values.shares);

      if (
        !Number.isSafeInteger(shares) ||
        shares <= 0
      ) {
        window.NEMSApp?.toast(
          'Enter a valid whole share quantity greater than zero.'
        );
        return;
      }

      values.shares = shares;

      if (!values.className) {
        window.NEMSApp?.toast('Select a share class.');
        return;
      }
    }

    /* -----------------------------------------
       MEETING ATTENDEES
    ----------------------------------------- */

    if (type === 'meetings') {
      values.attendeeIds = [
        ...new Set(
          formData.getAll('attendeeIds')
            .map(String)
            .filter(id => Boolean(personById(id)))
        )
      ];
    }

    /* -----------------------------------------
       RESOLUTION PERSON REFERENCE
    ----------------------------------------- */

    if (type === 'resolutions') {
      if (values.ownerPersonId) {
        const owner = personById(values.ownerPersonId);

        if (!owner) {
          window.NEMSApp?.toast(
            'The selected responsible board member could not be found in People & HR.'
          );
          return;
        }

        values.ownerPersonId = personIdOf(owner);
      } else {
        values.ownerPersonId = '';
      }
    }

    /* -----------------------------------------
       RECORD CREATE / UPDATE
    ----------------------------------------- */

    let existingIndex = -1;

    if (id) {
      existingIndex = db[list].findIndex(
        item => item.id === id
      );
    }

    if (type === 'board' && existingIndex < 0) {
      existingIndex = db[list].findIndex(
        item => String(item.personId || '') === values.personId
      );
    }

    const existing = existingIndex >= 0
      ? db[list][existingIndex]
      : null;

    const prefix = {
      board: 'APPT',
      ownership: 'OWN',
      resolutions: 'RES',
      meetings: 'MTG'
    }[type];

    const record = {
      ...values,
      id: existing?.id || id || createId(prefix),
      createdAt: existing?.createdAt || now(),
      updatedAt: now()
    };

    if (existingIndex >= 0) {
      db[list][existingIndex] = record;
    } else {
      db[list].unshift(record);
    }

    if (!save()) return;

    document.getElementById('gov-modal')?.remove();
    modal = null;

    render();

    window.NEMSApp?.toast(
      existing
        ? 'Governance record updated.'
        : 'Governance record created.'
    );
  });

  /* =========================================
     KEYBOARD EVENTS
  ========================================= */

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      document.getElementById('gov-modal')?.remove();
      modal = null;
    }
  });

  /* =========================================
     LIVE PEOPLE & HR SYNCHRONISATION
  ========================================= */

  function isGovernancePageActive() {
    return Boolean(
      root &&
      (
        location.hash === '#governance' ||
        root.querySelector('.gov-heading')
      )
    );
  }

  function refreshFromPeople() {
    if (isGovernancePageActive()) {
      render();
    }
  }

  window.addEventListener(
    'nems:people-updated',
    refreshFromPeople
  );

  window.addEventListener(
    'nems:state-change',
    refreshFromPeople
  );

  window.addEventListener('storage', event => {
    if (event.key === KEY && event.newValue) {
      try {
        db = normalizeState(JSON.parse(event.newValue));

        if (isGovernancePageActive()) {
          render();
        }
      } catch (_) {
        console.warn(
          'Governance storage update could not be read.'
        );
      }
    }

    if (event.key === 'nems-people-demo-v1') {
      refreshFromPeople();
    }
  });

  /* =========================================
     PUBLIC MODULE API
  ========================================= */

  function getBoardMembers() {
    return boardRecords().map(({ person, personId, appointment, relationshipActive }) => ({
      id: personId,
      personId,
      name: fullName(person),
      email: person.email || '',
      phone: person.phone || '',
      department: person.department || '',
      personnelStatus: person.status || '',
      relationshipActive,

      appointment: appointment ? {
        id: appointment.id,
        position: boardPositionLabel(appointment),
        positionCode: appointment.category,
        classification: boardClassification(appointment),
        appointed: appointment.appointed || '',
        termEnd: appointment.termEnd || '',
        status: appointment.status || ''
      } : null,

      ownership: ownershipSummaryForPerson(personId),

      photo:
        window.NEMSPeople?.getPersonPhoto?.(person) || ''
    }));
  }

  function getLinkedMembers() {
    const mapPerson = person => {
      const id = personIdOf(person);

      return {
        id,
        personId: id,
        name: fullName(person),
        email: person.email || '',
        phone: person.phone || '',
        department: person.department || '',
        status: person.status || '',
        photo:
          window.NEMSPeople?.getPersonPhoto?.(person) || ''
      };
    };

    return {
      directors: directors().map(mapPerson),
      shareholders: shareholders().map(mapPerson),
      boardMembers: getBoardMembers()
    };
  }

  function getOwnershipEntries() {
    return db.ownershipEntries.map(entry => {
      const person = personById(entry.personId);

      return {
        ...entry,
        person: person ? {
          id: personIdOf(person),
          personId: personIdOf(person),
          name: fullName(person)
        } : null
      };
    });
  }

  function getAppointments() {
    return db.appointments.map(appointment => {
      const person = personById(appointment.personId);

      return {
        ...appointment,
        person: person ? {
          id: personIdOf(person),
          personId: personIdOf(person),
          name: fullName(person)
        } : null
      };
    });
  }

  function getHierarchy() {
    const members = getBoardMembers();

    return BOARD_POSITIONS.map(position => ({
      ...position,
      members: members.filter(member =>
        member.appointment?.positionCode === position.value &&
        member.appointment?.status === ACTIVE_APPOINTMENT_STATUS
      )
    }));
  }

  window.NEMS_Governance = {
    render,

    getSummary() {
      const board = boardCounts();

      return {
        total:
          board.total +
          shareholders().length +
          db.resolutions.length +
          db.meetings.length,

        board: board.total,
        activeAppointments: board.active,

        CEO: board.CEO,
        COO: board.COO,
        CFO: board.CFO,
        CTO: board.CTO,

        executive: board.executive,
        nonExecutive: board.nonExecutive,

        appointed: board.appointed,
        pendingAppointments: board.pending,
        endedAppointments: board.ended,
        suspendedAppointments: board.suspended,
        unappointed: board.unappointed,
        unclassifiedAppointments: board.unclassified,

        shareholders: shareholders().length,
        resolutions: db.resolutions.length,
        meetings: db.meetings.length,

        open: db.resolutions.filter(item =>
          ['Draft', 'Pending', 'Under review'].includes(item.status)
        ).length,

        recordedShares: recordedShares(),
        ownershipEntries: db.ownershipEntries.length
      };
    },

    getBoardMembers,
    getLinkedMembers,
    getOwnershipEntries,
    getAppointments,
    getHierarchy,

    /*
     * Additional direct lookup helpers.
     * These return copies and do not expose the internal database.
     */

    getPerson(personId) {
      const person = personById(personId);

      if (!person) return null;

      return {
        personId: personIdOf(person),
        name: fullName(person),
        email: person.email || '',
        phone: person.phone || '',
        department: person.department || '',
        status: person.status || '',
        relationships: Array.isArray(person.relationships)
          ? [...person.relationships]
          : [],
        photo:
          window.NEMSPeople?.getPersonPhoto?.(person) || ''
      };
    },

    getAppointmentForPerson(personId) {
      const appointment = appointmentFor(personId);
      return appointment ? clone(appointment) : null;
    },

    getOwnershipForPerson(personId) {
      return clone(ownershipEntriesFor(personId));
    },

    refresh: refreshFromPeople
  };

  /* =========================================
     INITIAL STATE PERSISTENCE
  ========================================= */

  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (_) {
    console.warn('Could not persist initial Governance state.');
  }

})();
