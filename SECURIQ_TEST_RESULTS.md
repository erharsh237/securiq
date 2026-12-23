# Securiq Test Results

**Execution Date:** 2026-12-23
**Command Environment:** Windows PowerShell 5.1, Node.js (`node --test`)

## 1. Automated Test Suite (`npm test` -> `node --test backend/tests/*.mjs`)
- **Total Tests:** 56
- **Passed:** 56
- **Failed:** 0
- **Skipped / Cancelled:** 0
- **Duration:** ~2359.8 ms

### Breakdown by Test Coverage Area
1. **QA Architecture & Browser Storage Enforcement (`backend/tests/qa_architecture.test.mjs`)** — 4/4 passed:
   - `apps/dashboard/src` contains zero `localStorage`, `sessionStorage`, `indexedDB`, or `document.cookie` usage.
   - `apps/dashboard/src` contains zero `SERVICE_ROLE`, `AWS_SECRET_ACCESS_KEY`, `RAZORPAY_KEY_SECRET`, or `SECURIQ_ADMIN_SESSION_SECRET` references.
   - `backend/src/app.ts` enforces `securityHeaders`, `X-Request-Id`, `apiLimiter`, and `limit: '256kb'`.
   - `.github/workflows/ci.yml` executes `npm run build:all` and `npm test`.
2. **Security Remediation & Pentest Regressions (`backend/tests/remediation_security.test.mjs` & `pentest_security.test.mjs`)** — All passed:
   - Centralized entitlements block expired, cancelled, `past_due`, and unactivated orgs across all features.
   - Seed (3 AWS accounts, manual only) vs Scale (5 AWS accounts, full automation) limits enforced.
   - SSRF guards block IPv4-mapped IPv6, CGNAT, ULA, link-local, metadata, and credentialed URLs.
   - Security headers (`HSTS`, `Permissions-Policy`, `CSP`, `X-Request-Id`) enforced and `X-Powered-By` omitted.
   - `requireOrgAdmin` blocks `member` role and allows `owner`/`admin`.
   - `createRateLimiter` returns `429 RATE_LIMIT_EXCEEDED` after `maxRequests`.
   - Protected Express endpoints reject unauthenticated requests (`401`) and invalid `x-org-id`.
   - Welcome email HTML escapes XSS/injection payloads; system username strips script/SQLi chars.
   - Billing quote rejects tampered/invalid plans and enforces authoritative prices; Razorpay HMAC verification blocks invalid signatures and replay duplicates.
   - Production frontend `dist` bundles contain zero public `.map` source maps.
3. **Edge Cases & Load/Concurrency (`edge_load_regression.test.mjs`)** — All passed:
   - Malformed JSON returns `400` and oversized body (`>256kb`) returns `413` without stack trace.
   - Load benchmark (200 concurrent `/health` requests): `errors=0`, `rps=1337`, `p50=110.0ms`, `p95=120.8ms`, `p99=122.6ms`.
4. **AWS, Monitoring, Trials, API Keys, Webhooks, Website Audit** — All passed (unit + Express route auth tests with mocked AWS/DB boundaries where external credentials are absent).

## 2. Build, Typecheck, and Dependency Audit Results
- **`npm run build:all`:**
  - `build:marketing` (`vite build`): **PASS** (1.05s)
  - `build:dashboard` (`vite build`): **PASS** (982ms)
  - `build:admin` (`vite build`): **PASS** (1.31s)
  - `build:backend` (`tsc`): **PASS**
- **`npm run typecheck` (`npx tsc -p backend/tsconfig.json --noEmit`):** **PASS** (exit 0)
- **`npm --prefix backend audit --omit=dev`:** **PASS** (`found 0 vulnerabilities`)

## 3. Unverified Live External Tests (Not Run Without Credentials)
- Live Supabase 2-user cross-tenant RLS query execution.
- Live AWS STS `AssumeRole` against real customer IAM role.
- Live Razorpay payment webhook round-trip.
- Live Playwright E2E against deployed `app.securiq.co`.
