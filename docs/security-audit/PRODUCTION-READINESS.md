# Securiq Production Readiness & Acceptance Gate

**Verdict:** **CONDITIONALLY READY**

All code-level security remediations, builds (`4/4`), dependency updates (`0` prod vulnerabilities), and automated unit/API security tests (`52/52`) pass. Remaining items are external infrastructure/migration steps:

## Acceptance Checklist
- [x] Centralized backend entitlement & trial expiration enforcement (`backend/src/billing/entitlements/index.ts`)
- [x] WebAuthn `rpID` check + server-side Supabase session revocation on logout (`api/auth/session.js`)
- [x] AWS `STS AssumeRole` + `GetCallerIdentity` account verification (`backend/src/config/awsClient.ts`)
- [x] Durable Razorpay webhook idempotency + `requireOrgAdmin` billing RBAC (`backend/src/routes/billing.ts`)
- [x] API key SHA-256 hashing, scopes, expiration, and per-key rate limiting (`services/apiKeys.ts`, `routes/v1Api.ts`)
- [x] Outbound webhook DNS-rebinding & `redirect: 'manual'` SSRF defense + retries (`services/webhooks.ts`)
- [x] Durable `monitoring_jobs` schema & locking (`monitoringOrchestrator.ts`, `010_security_remediation.sql`)
- [x] Backend HSTS, CSP, Permissions-Policy, `X-Request-Id` & structured security logs (`security.ts`, `app.ts`)
- [ ] Apply `backend/supabase/migrations/010_security_remediation.sql` in Supabase SQL Editor
- [ ] Configure real `SECURIQ_AWS_ACCOUNT_ID`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` on Render and test live `AssumeRole`
- [ ] Configure Razorpay production/test keys & webhook URL on Render and test live payment webhook
- [ ] Rotate any secrets previously pasted in chat (`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `SECURIQ_EVENT_INGESTION_SECRET`)
- [ ] Run live 2-user cross-tenant RLS test & OWASP ZAP scan post-migration

## Rollback Plan
- **Application:** `git revert <commit>` and redeploy on Vercel / Render.
- **Database (`010_security_remediation.sql`):** Additive columns/tables (`monitoring_jobs`, `payment_webhook_events`, `api_keys.scopes/expires_at`) are backwards-compatible and can be dropped without affecting existing customer data.
