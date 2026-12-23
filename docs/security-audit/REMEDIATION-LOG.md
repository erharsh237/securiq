# Securiq Security Remediation Log

| Stage | Commit | Summary & Files Changed |
|---|---|---|
| Stage 1 | `f1c9cbd` | `docs/security-audit/BASELINE.md`, `FINDINGS.md`, `backend/supabase/migrations/010_security_remediation.sql`, `api/auth/session.js` (RLS `WITH CHECK` + `REVOKE/GRANT` on `is_org_member`/`is_org_admin`, WebAuthn `rpID` match check, server-side Supabase logout revocation) |
| Stage 2 | `bc61511` | `backend/src/billing/entitlements/index.ts`, `awsClient.ts`, `routes/awsAccounts.ts`, `scan.ts`, `organizations.ts`, `webhooks.ts`, `apiKeys.ts` (centralized `authorize*` helpers blocking all inactive states, `start-trial` reuse lock, `sts:GetCallerIdentity` verification) |
| Stage 3 | `2e59c06` | `backend/src/routes/billing.ts`, `middleware/security.ts`, `services/apiKeys.ts`, `routes/v1Api.ts`, `api/trials/activate.js`, `api/feedback.js`, lockfiles (durable `payment_webhook_events`, `requireOrgAdmin` on billing, API key scopes/expiry, Upstash-backed layered rate limits, HSTS/CSP/Permissions-Policy, `npm audit fix`) |
| Stage 4 | `fe2e660` | `backend/src/services/webhooks.ts`, `monitoring/monitoringOrchestrator.ts`, `app.ts` (DNS-rebinding & `redirect: 'manual'` SSRF guard + 3x retry, `monitoring_jobs` locking & retry scheduling, `X-Request-Id` & structured security logs) |
| Stage 5 | *(current)* | `backend/tests/remediation_security.test.mjs`, `backend/tests/security_audit.test.mjs`, `docs/security-audit/*.md` |
