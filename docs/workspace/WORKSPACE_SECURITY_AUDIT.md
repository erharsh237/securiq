# Workspace Security Audit

- **Tenant Isolation:** Every `/api/workspace/*` query filters by `req.auth!.orgId` derived from server-verified Supabase JWT + `organization_members` lookup.
- **No Privilege Escalation:** Owner-only routes (`transfer-ownership`, `DELETE /api/workspace`) enforce `req.auth!.role === 'owner'`; admin routes enforce `requireOrgAdmin`.
- **Invitation Token Security:** Raw tokens are returned once at creation and stored strictly as SHA-256 `token_hash` with 7-day expiry and email matching on acceptance.
- **Logo Upload Hardening:** Rejects non-image MIME types and payloads >150KB; no SVG script injection permitted (`png|jpeg|webp` only).
- **Zero Browser Persistence:** `SettingsPage.tsx` uses React state only.
