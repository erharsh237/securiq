# Workspace Settings API Reference (`/api/workspace`)

- `GET /api/workspace/overview` — Consolidated workspace settings, members/invitations, AWS accounts, integrations, monitoring prefs, audit logs, and retention.
- `PATCH /api/workspace/general` — Update workspace name, unique slug, company metadata, country, timezone, and validated PNG/JPEG/WebP logo.
- `POST /api/workspace/invitations` — Create 7-day single-use SHA-256 invitation token.
- `DELETE /api/workspace/invitations/:id` — Revoke pending invitation.
- `POST /api/workspace/invitations/accept` — Accept invitation (validates token hash, expiry, and matching email).
- `PATCH /api/workspace/security` — Update `mfaRequired` and `sessionTimeoutMinutes` (15–1440).
- `PUT /api/workspace/monitoring-preferences` — Update `defaultRegions`, `enabledCategories`, `minSeverity`, `suppressedRules`.
- `GET /api/workspace/audit-logs` — Filterable org-scoped audit events.
- `GET /api/workspace/export` — Admin-only scoped JSON export.
- `POST /api/workspace/transfer-ownership` — Owner-only ownership transfer.
- `DELETE /api/workspace` — Owner-only permanent deletion requiring `confirmName === orgName`.
