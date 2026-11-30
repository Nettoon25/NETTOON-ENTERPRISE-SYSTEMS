# NETTOON Enterprise Management System (NEMS)

**Prototype release:** v0.4.0  
**Release focus:** Integrated Executive Overview, People & HR, Governance and Document Repository.

NEMS is a proposed internal operating environment for NETTOON Technologies. This release is a browser-based functional prototype using HTML, CSS, vanilla JavaScript and browser `localStorage`. It uses fictional demonstration records only.

## Run locally

1. Extract the ZIP archive.
2. Open a terminal in the `NETTOON_NEMS_PROTOTYPE` folder.
3. Run:

   ```bash
   python -m http.server 5500
   ```

4. Open `http://localhost:5500` in your browser.

A local HTTP server is recommended instead of opening `index.html` directly because browser storage and cross-tab events behave more consistently on an HTTP origin.

## v0.4.0 scope

### 1. Executive Overview

- Reworked into a read-only, aggregated company view.
- Pulls current People & HR, Governance, Document Repository and organizational-directory summaries from their owning modules.
- Shows workforce, active departments, governance records/open decisions, active repository records, shares and recycle-bin counts.
- Displays a shared cross-module activity feed.
- Updates in the current browser session when connected module events are published.
- Overview CSV export uses current aggregate figures rather than hardcoded example metrics.
- It does not own or directly edit underlying departmental or module records.

### 2. People & HR

- Retains the existing personnel directory, profile creation/editing, search, filters, relationships, onboarding checklists and CSV export.
- Department selection now uses the shared NEMS Organizational Directory, while preserving legacy department labels already present in demonstration people records.
- Organization view displays the department's repository record count and links to that department's repository view.
- Person profiles show a shortcut to the assigned department's records.
- New departments can be created from the Organization tab. A new department automatically appears in the shared organizational directory and Document Repository department index.
- New hire, profile update and onboarding checklist events are published to the integration activity stream.
- Governance appointments and ownership remain in Governance; People & HR stores the person's identity and working relationship.

### 3. Governance

- Retains Board & Appointments, Ownership Register, Resolutions and Meetings.
- Governance summary counts are now available to Executive Overview.
- Governance create/update operations publish events to the shared activity stream.
- Board appointments and individual ownership entries can optionally link to an existing People & HR person profile. When linked, the profile's name (and email for board appointments) is used as the identity reference in the demonstration record.
- Ownership percentages remain illustrative and are not legal ownership evidence.

### 4. Document Repository

- Central repository overview with live-in-session counts and department repository cards.
- Department-indexed records, central record search, filters, CSV export and recent updates.
- Record metadata: title, department owner, category, type, lifecycle status, folder/subfolder label, classification, owner, file metadata, tags and description.
- Lifecycle states: Draft, In review, Approved, Published and Archived.
- Record-level permission matrix for View, Download, Edit, Share, Delete and Manage access, assignable to Department, Department Lead, Executive, Shared and Repository Admin demo roles.
- Sharing with an existing department or an existing People & HR person, with Viewer/Editor role and optional expiry date.
- Shared records workspace, share revocation, record version entries, soft deletion and recycle-bin restoration.
- Record creation, updates, sharing, deletion and restoration publish events to the shared activity stream.
- People profiles and department workspaces link directly to relevant department records.

### 5. Organizational and Integration Framework

- Shared department directory with stable IDs, names, codes, descriptions and status.
- Modules keep their own records and storage keys.
- Modules publish domain events through `NEMSCore.emit()`.
- Executive Overview reads aggregate summaries through module APIs.
- Same-tab updates use custom browser events; updates from another tab in the same browser profile use the browser `storage` event where implemented.
- A department created in People & HR becomes available in Document Repository without manual duplication.
- The architecture is designed to be replaced by server-side APIs, database-backed event delivery and real-time transports in production.

## Data boundaries and local storage

| Domain | Prototype storage key |
|---|---|
| People & HR | `nems-people-demo-v1` |
| Governance | `nems_governance_demo_v1` |
| Document Repository | `nems-documents-demo-v1` |
| Organizational Directory & Activity | `nems-integration-demo-v1` |
| Theme / shell preferences | Existing NEMS state key |

The modules remain distinct owners of their domain records. The integration layer stores organizational directory data and a bounded activity feed; it does not become a second copy of People, Governance or Document Repository records.


### Personnel photographs

The personnel directory now uses the actual team photographs included at the project root for the matching personnel IDs:

| Personnel ID | Profile asset |
|---|---|
| P-0001 | `FOUNDER.png` |
| P-0002 | `Nasri.png` |
| P-0005 | `ANNASTACIA II.jpeg` |
| P-0007 | `JACKY.jpeg` |
| P-0008 | `Arwkings.png` |
| P-0009 | `Kiema.jpeg` |
| P-0010 | `Edgar HR.jpeg` |

These project assets are shared with everyone who receives the deployed project. People without a supplied photograph display initials instead of a stock/mock profile image. A photograph uploaded through the current People & HR editor is still stored in that browser's IndexedDB only; it does not synchronize to other users or devices.

To make newly uploaded or replaced photographs globally persistent, NEMS needs an authenticated server endpoint and private object storage (for example, Cloudflare R2 or S3-compatible storage). The browser-only prototype does not contain that backend or its credentials, so this release does not claim cross-device upload synchronization.

## Important prototype limitations

This is not a production document management or enterprise security system.

- Authentication is bypassed. There are no real user sessions or verified employee accounts.
- Permission matrices and share roles are demonstrative UI metadata. They do **not** enforce access security. Anyone with access to this browser profile can inspect or alter local data.
- Data is stored in the browser's localStorage. It is not centrally hosted, backed up, encrypted at rest by this application, or shared between different users/devices.
- File selection captures file name and size metadata only. The file's binary contents are not uploaded, stored, scanned or previewed.
- Real-time synchronization is limited to browser events and same-origin storage events. It is not multi-user WebSocket/SSE synchronization.
- Activity entries are an application-level demo feed, not immutable or tamper-proof audit records.
- The prototype does not implement legal retention schedules, statutory records, permanent deletion approvals, formal document approval workflows, malware scanning, DLP, or legal/e-signature controls.
- Seed data is fictional. Do not enter real employee, shareholder, financial, legal, confidential or sensitive company information.

## Production architecture direction

Before production use, migrate to:

1. PostgreSQL as the authoritative store for people, departments, governance metadata, document metadata, permissions, shares, versions and audit events.
2. Backend-enforced authorization on every API and file operation (RBAC plus record-level ACL/ABAC rules, least privilege and separation of duties).
3. Private object storage for file binaries, short-lived authorized download URLs, encryption, malware scanning and retention controls.
4. A transactional outbox and idempotent event consumers for reliable cross-module updates.
5. WebSockets or Server-Sent Events for authenticated real-time updates, with database state remaining authoritative.
6. Immutable/append-only security and audit trails, monitoring, backups and tested restoration.
7. Formal identity lifecycle workflows for onboarding, transfers, leave and offboarding. Department changes must trigger access review and must not silently transfer historical record ownership.
8. Approval and retention policies for restricted documents, corporate records and permanent deletion.

## Verification performed for v0.4.0

- `node --check` passed for every JavaScript file.
- A Node-based smoke harness loaded the four module entry points and confirmed that Executive Overview, People & HR, Governance and Document Repository render functions execute against the prototype data model.
- The smoke harness confirmed initial summary aggregation: 6 people, 15 configured departments (including legacy department labels), 7 governance records and 6 active document records, with 1 demonstration share.
- ZIP archive integrity is checked at packaging time.
- A full interactive browser automation test was not completed in this environment. Please perform the local user-journey checks listed below before treating this prototype release as accepted.

## Suggested local acceptance checks

1. Open Executive Overview and confirm that initial summary figures appear.
2. In People & HR → Organization, create a new department. Confirm it appears in the department directory and Document Repository.
3. Create a new People & HR profile and assign the new department. Confirm the profile and organization card show the assignment.
4. Open the profile's department repository shortcut.
5. In Document Repository, create a record for that department. Confirm the department count and Executive Overview document count update.
6. Edit the record, change its lifecycle status and permission matrix, and confirm a new version entry is created.
7. Share the record with an existing department and an existing People & HR person; then revoke one share.
8. Move the record to the recycle bin and restore it.
9. Create or update a Governance record. Confirm Executive Overview governance totals and the activity feed update.
10. Open the application in a second tab on the same browser profile and check the implemented storage-event refresh behaviour.

---

**NEMS v0.4.0 is a functional integration prototype, not a production deployment.**
