# Securiq Remediation Log

| Phase / Commit | Scope | Key Changes | Verification |
|---|---|---|---|
| Stage 1 (`f1c9cbd`) | DB & Admin Session Hardening | Added `backend/supabase/migrations/010_security_remediation.sql` (RLS & helper functions), hardened `api/auth/session.js`, created `docs/security-audit/BASELINE.md` & `FINDINGS.md`. | Committed & pushed |
| Stage 2 (`bc61511`) | Entitlements & AWS Trust | Centralized Seed/Scale entitlements in `backend/src/billing/entitlements/index.ts`, added `sts:GetCallerIdentity` in `awsClient.ts`, locked `start-trial`. | Committed & pushed |
| Stage 3 (`2e59c06`) | Billing, Rate Limiting & Deps | Enforced RBAC + `payment_webhook_events` idempotency in `billing.ts`, Upstash Redis + security headers in `security.ts`, scopes/expiry in `apiKeys.ts`/`v1Api.ts`, `npm audit fix`. | 0 prod vulns (`npm audit`) |
| Stage 4 (`fe2e660`) | SSRF, Monitoring & Observability | Added DNS/redirect SSRF guard + 3x retry in `webhooks.ts`, `monitoring_jobs` persistence in `monitoringOrchestrator.ts`, `X-Request-Id` logging in `app.ts`. | Committed & pushed |
| Stage 5 (`1f38507`) | Security Test Suite | Added `backend/tests/remediation_security.test.mjs` and security audit docs. | Passed in `npm test` |
| Dashboard Redesign (`20ff52f`) | Seed/Scale UI & Routes | Deep-navy dashboard theme, collapsible sidebar, `/dashboard/*` routes, `RecommendationsPage.tsx`, `TeamPage.tsx`, `/members` backend routes. | Builds & 52/52 tests passed |
| QA & Server-Side Enforcement (Current) | Browser Storage Removal, CI, QA Suite | Removed all `localStorage` usage from `AuthContext.tsx`, `WebsiteAuditPage.tsx`, `Dashboard.tsx`, `OnboardingPage.tsx`; added `npm test`, `test:unit`, `test:security`, `typecheck` in `package.json`; updated `.github/workflows/ci.yml`; added `backend/tests/qa_architecture.test.mjs`. | `build:all` PASS, `typecheck` PASS, 56/56 tests PASS, 0 prod vulns |
