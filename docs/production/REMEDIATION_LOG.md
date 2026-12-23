# Securiq Remediation Log

| Phase / Commit | Issue / Scope | Fix Implemented | Verification |
|---|---|---|---|
| Stage 1 (`f1c9cbd`) | RLS & Admin Session Security | Added `backend/supabase/migrations/010_security_remediation.sql`, hardened `api/auth/session.js`, baseline audit docs. | Committed & pushed |
| Stage 2 (`bc61511`) | Entitlements & AWS STS Trust | Centralized Seed/Scale entitlements in `backend/src/billing/entitlements/index.ts`, added `sts:GetCallerIdentity` in `awsClient.ts`, locked `start-trial`. | Committed & pushed |
| Stage 3 (`2e59c06`) | Billing RBAC, Rate Limits, Deps | Enforced `requireOrgAdmin` + `payment_webhook_events` idempotency in `billing.ts`, Upstash Redis + security headers in `security.ts`, scopes/expiry in `apiKeys.ts`/`v1Api.ts`, `npm audit fix`. | 0 prod vulns |
| Stage 4 (`fe2e660`) | SSRF, Monitoring, Logging | Added DNS/redirect SSRF guard + 3x retry in `webhooks.ts`, `monitoring_jobs` persistence in `monitoringOrchestrator.ts`, `X-Request-Id` logging in `app.ts`. | Committed & pushed |
| Stage 5 (`1f38507`) | Automated Security Suite | Added `backend/tests/remediation_security.test.mjs` and security audit docs. | Passed in `npm test` |
| Dashboard Redesign (`20ff52f`) | Seed/Scale UI & Team Routes | Deep-navy theme, collapsible sidebar, `/dashboard/*` routes, `RecommendationsPage.tsx`, `TeamPage.tsx`, `/members` routes. | Builds & 52/52 tests passed |
| QA & Browser Storage Removal (`b6ca2ca`) | Prohibited `localStorage` in dashboard + CI | Removed all `localStorage` usage from `AuthContext.tsx`, `WebsiteAuditPage.tsx`, `Dashboard.tsx`, `OnboardingPage.tsx`; added `qa_architecture.test.mjs`, `npm test`, `typecheck`, and updated `.github/workflows/ci.yml`. | 56/56 tests, `build:all`, `typecheck` PASS |
| Production Readiness Hardening (Current) | Readiness probe, graceful shutdown & 12-doc launch suite | Added `GET /ready` and `SIGTERM`/`SIGINT` graceful shutdown in `backend/src/app.ts`; updated `ci.yml` with lint + typecheck; authored `docs/production/*`. | `lint:dashboard`, `typecheck`, `build:all`, 56/56 `npm test`, `npm audit` PASS |
