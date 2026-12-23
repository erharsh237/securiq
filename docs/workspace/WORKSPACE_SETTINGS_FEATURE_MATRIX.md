# Workspace Settings Feature Matrix

| Section | Status | Plan Gating | Notes |
|---|---|---|---|
| 1. General (Name, Slug, Company, Country, Timezone, Logo) | **VERIFIED** | Seed & Scale | Unique slug check, PNG/JPEG/WebP <= 150KB validation, audit-logged |
| 2. Members & Roles (Invites, Revoke, Role Changes) | **VERIFIED** | Seed & Scale | SHA-256 single-use invite tokens, 7-day expiry, sole-owner protection |
| 3. Security & Access (MFA Policy, Session Timeout) | **VERIFIED** | Seed & Scale | Server-persisted policy (`mfa_required`, `session_timeout_minutes` 15–1440) |
| 4. AWS Account Management | **VERIFIED** | Seed (3) / Scale (5) | Displays org-scoped AWS accounts & links to `/connect` |
| 5. Notifications | **VERIFIED** | In-app (All) / Email+Slack (Scale) | Wired to `/api/organizations/notification-preferences` |
| 6. Integrations (Slack, Email, Terraform PR Guard) | **VERIFIED** | Honest status | Displays real server-configured integration state only |
| 7. Monitoring Preferences | **VERIFIED** | Seed (Manual) / Scale (Auto) | Regions, min severity, suppressed rule IDs persisted & audit-logged |
| 8. Audit Logs | **VERIFIED** | Seed & Scale | Org-isolated, server-generated, filterable by action/resource |
| 9. Data & Retention (Export) | **VERIFIED** | 90d (Seed) / 365d (Scale) | Scoped JSON export via `GET /api/workspace/export` |
| 10. Danger Zone (Transfer Ownership & Delete) | **VERIFIED** | Owner-only | Requires `role === 'owner'` and exact workspace name confirmation |
