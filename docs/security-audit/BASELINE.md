# Securiq Security Remediation — Baseline Report

**Date:** 2026-12-23
**Commit Baseline:** `e09e262` (`main`)

---

## 1. Architecture Overview

| Layer | Technology | Entry / Location |
|---|---|---|
| Marketing Site | React 19 + Vite 8 + Tailwind v4 | `src/`, `vercel.json` |
| Customer Dashboard | React 19 + TypeScript + Vite 8 | `apps/dashboard/src/` |
| Admin / Owner Console | React 19 + Vite 8 + Tailwind | `apps/admin-console/src/` |
| Serverless Edge APIs | Vercel Node.js Functions | `api/` (`owner.js`, `auth/session.js`, `trials/activate.js`, `feedback.js`, `razorpay/*`) |
| Core Backend API | Express 5 + TypeScript + Zod | `backend/src/app.ts` |
| Database & Auth | Supabase PostgreSQL + Supabase Auth (JWT) + RLS | `backend/supabase/migrations/001`–`009` |
| Cloud Integration | AWS SDK v3 (`@aws-sdk/client-sts`, `ec2`, `iam`, `s3`, `rds`, `cloudtrail`) | `backend/src/config/awsClient.ts`, `backend/src/collectors/*` |
| Billing | Razorpay REST + HMAC-SHA256 | `backend/src/routes/billing.ts`, `api/razorpay/*` |
| Email | Resend REST API | `backend/src/services/emailService.ts`, `api/trials/activate.js` |

---

## 2. Baseline Build, Test & Audit Measurements

### 2.1 Production Builds (`npm run build:all`)
- **Marketing (`vite build`):** PASS (2.75s)
- **Dashboard (`apps/dashboard`):** PASS (1.25s)
- **Admin Console (`apps/admin-console`):** PASS (4.90s)
- **Backend (`tsc`):** PASS (0 errors)

### 2.2 Automated Tests (`node --test backend/tests/*.mjs`)
- **Total:** 48 tests | **Passed:** 48 | **Failed:** 0 | **Duration:** 4.64s
- Note: Existing tests cover unit logic, SSRF string checks, Express header/auth checks with mocked/unconfigured DB, and load benchmark on `/health` (200 concurrent, 951 RPS, p95=168.5ms). Live cross-tenant RLS integration tests against separate authenticated users were **not** present at baseline.

### 2.3 Dependency Vulnerability Audit (`npm audit`)
- **Root (`package.json`):** 9 vulnerabilities (2 moderate, 6 high, 1 critical)
- **Backend (`backend/package.json`):** 4 vulnerabilities (3 moderate, 1 high)
- **Dashboard (`apps/dashboard/package.json`):** 7 vulnerabilities (1 moderate, 5 high, 1 critical)
- **Admin Console (`apps/admin-console/package.json`):** 0 vulnerabilities

---

## 3. Initial Verification of Audit Findings (`SF-01` – `SF-12`)

| ID | Finding | Verified Status | Actual Root Cause in Codebase |
|---|---|---|---|
| SF-01 | Tenant isolation / RLS | **Partially Mitigated / Gaps** | `requireAuth` derives `orgId` from `organization_members` (good), but `001`–`007` RLS policies need explicit `INSERT`/`UPDATE`/`DELETE` `WITH CHECK` hardening and restricted `EXECUTE` grants on `SECURITY DEFINER` helpers. |
| SF-02 | Session & WebAuthn security | **Confirmed Gap** | `api/auth/session.js` uses `HttpOnly`/`SameSite=Lax`/`sec-fetch-site` (good), but `DELETE` logout does not revoke the Supabase session server-side, and `login-verify` does not clear `p5_webauthn_challenge`, enforce `rpID`, or persist updated authenticator `counter`. |
| SF-03 | Rate limiting | **Confirmed Gap** | `backend/src/middleware/security.ts` uses process-local `Map` keyed only by `req.ip`; no `userId`/`orgId`/`keyId` keying; `api/trials/activate.js` and `api/feedback.js` lack rate limits. |
| SF-04 | AWS cross-account trust | **Mostly Mitigated / Minor Gap** | `awsClient.ts` already uses `STS AssumeRole` + UUIDv4 `ExternalId` + `DurationSeconds: 900` (not `AssumeRoleWithWebIdentity`). `awsAccounts.ts` `/connect` does not call `sts:GetCallerIdentity` to confirm the assumed account matches `RoleArn`, and `externalId` is not server-issued/bound before `/connect`. |
| SF-05 | Subscription & trial enforcement | **Confirmed Critical Gap** | `awsAccounts.ts`, `scan.ts`, `apiKeys.ts`, `webhooks.ts` gate on `trialStatus === 'expired'` instead of `!hasActiveAccess` (allowing `cancelled`/`not_started`/`past_due` bypass); `POST /api/organizations/start-trial` allows unlimited trial restarts; centralized `authorize*` helpers are missing. |
| SF-06 | Payment webhook & billing | **Confirmed Critical Gap** | `billing.ts` verifies HMAC (good) but stores `processedWebhookEvents` only in an in-memory `Set`; `/create-order` and `/verify` omit `requireOrgAdmin`; `payment.failed`/`refund.created` are unhandled; `api/razorpay/webhook.js` does not update Supabase. |
| SF-07 | Durable background monitoring | **Confirmed Gap** | `monitoringOrchestrator.ts` polls Supabase on `setInterval` (better than `setTimeout`), but lacks a durable `monitoring_jobs` table, distributed lock, retry/backoff, and dead-letter visibility. |
| SF-08 | API key security | **Confirmed Gap** | `api_keys` uses SHA-256 + `sq_live_` prefix (good), but lacks `scopes` enforcement, `expires_at` enforcement, and per-key rate limiting. |
| SF-09 | Security headers & CORS | **Confirmed Gap** | `app.ts` uses explicit origin list (good), but `security.ts` omits `Strict-Transport-Security`, `Permissions-Policy`, and `Content-Security-Policy`; `api/trials/activate.js` omits `setCorsHeaders`. |
| SF-10 | Dependency vulnerabilities | **Confirmed** | 9 root, 4 backend, 7 dashboard vulnerabilities reported by `npm audit`. |
| SF-11 | Outgoing webhooks & SSRF | **Confirmed Gap** | `isSafeWebhookUrl` checks hostname strings only; vulnerable to DNS rebinding, hex/IPv6 loopback, and 302 redirect SSRF; no retry/backoff or replay protection on `webhook_deliveries`. |
| SF-12 | Logging & observability | **Confirmed Gap** | `app.ts` lacks request correlation IDs (`X-Request-Id`) and structured security/latency logging; `Slack` webhook URL validation in `organizations.ts` needs SSRF check. |
