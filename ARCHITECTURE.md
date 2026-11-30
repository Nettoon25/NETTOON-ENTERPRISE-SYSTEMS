# NEMS v0.4.0 — Integration Architecture Notes

## Core rule

**Independent modules; shared organizational intelligence; controlled event-driven integration.**

A module owns its domain records. Other modules consume published events or read-only summaries rather than directly editing another module's storage.

## Current prototype boundaries

```text
People & HR ───────┐
Governance ─────────┼──> NEMSCore event stream ──> Executive Overview
Document Repository┘             │
                                  └──> Cross-module activity feed

NEMS Organizational Directory ──> People & HR department assignment
                               └─> Document Repository department index

People & HR person identity ─────> Optional Governance person link
People & HR department ──────────> Department repository shortcut
```

## Event contract

The prototype publishes a browser `CustomEvent` named `nems:event`. Its `detail` payload has this shape:

```js
{
  id: "ACT-...",
  module: "People & HR | Governance | Document Repository | ...",
  action: "Human-readable action",
  detail: "Human-readable event description",
  at: "ISO-8601 timestamp",
  actor: "NEMS Operator",
  actorId: "Optional personnel ID of the person performing the action",
  targetId: "Optional personnel ID of the person affected",
  entityId: "Optional domain record ID",
  department: "Optional department name"
}
```

Consumers must treat event payloads as notifications, not as authoritative data. They should retrieve current state from the owning module/API. Events should be idempotently processed in production.

## Production event examples

- `person.created`
- `person.department_changed`
- `person.status_changed`
- `governance.appointment_created`
- `governance.resolution_status_changed`
- `document.created`
- `document.version_created`
- `document.share_granted`
- `document.share_revoked`
- `document.archived`
- `document.deleted`
- `document.restored`

## Production invariants

1. Department IDs, person IDs, record IDs and governance IDs are stable and never inferred from display names.
2. A person identity is distinct from an employee engagement, governance appointment, shareholder relationship and login account.
3. A department assignment establishes organizational context, not blanket access to every departmental record.
4. Every document has an owning department and record-specific access policy.
5. Sharing grants scoped access to the original record; it does not transfer ownership or create a duplicate.
6. A department transfer triggers an access review and workflow; historical document ownership remains unchanged unless separately authorized.
7. Executive Overview is a read-only projection. It cannot mutate source module records.
8. Database transactions are authoritative. Event delivery must use an outbox or equivalent reliability pattern to avoid lost updates.
9. Access checks happen on the server for every read, write, download, share and delete operation.
10. Audit events are append-only and protected independently from ordinary application records.
