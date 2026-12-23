# Securiq Security Test & Build Results

## 1. Production Builds (`npm run build:all`)
- **Marketing (`vite build`):** PASS (1.76s)
- **Dashboard (`apps/dashboard`):** PASS (1.25s)
- **Admin Console (`apps/admin-console`):** PASS (1.96s)
- **Backend (`tsc`):** PASS (0 errors)

## 2. Automated Backend & Security Test Suite (`node --test backend/tests/*.mjs`)
- **Total:** 52 tests | **Passed:** 52 | **Failed:** 0 | **Duration:** 2.72s
- Includes new security tests in `backend/tests/remediation_security.test.mjs`:
  - Centralized entitlement enforcement across `expired`, `cancelled`, `past_due`, `not_started`, `seed` (3 AWS, manual only), and `scale` (5 AWS, automated).
  - SSRF blocking for IPv4-mapped IPv6 (`::ffff:127.0.0.1`), CGNAT (`100.64.0.1`), ULA (`fc00::1`), link-local (`fe80::1`), AWS metadata (`169.254.169.254`), private RFC1918, and credentialed URLs.
  - Backend HTTP security headers (`Strict-Transport-Security`, `Permissions-Policy`, `Content-Security-Policy`, `X-Request-Id`).
  - Live Upstash Redis rate limiting (`429 RATE_LIMIT_EXCEEDED`).
- **Load Benchmark (`qa_load_readiness.test.mjs`):** 200 concurrent `/health` requests -> `errors=0`, `936 RPS`, `p50=151.0ms`, `p95=159.3ms`, `p99=159.7ms`.

## 3. Dependency Vulnerability Audit (`npm audit`)
- **Root:** 0 vulnerabilities (baseline: 9)
- **Dashboard:** 0 vulnerabilities (baseline: 7)
- **Admin Console:** 0 vulnerabilities (baseline: 0)
- **Backend:** 2 moderate dev-only vulnerabilities (`nodemon` -> `minimatch`; not shipped in runtime `dist/`).

## 4. Not Executed / External Dependencies Required
- Live multi-user Supabase RLS integration test against two separate real authenticated user JWTs (requires running `010_security_remediation.sql` in Supabase and supplying two test user accounts).
- Live AWS `AssumeRole` + `GetCallerIdentity` scan against a real customer AWS IAM role (requires real `SECURIQ_AWS_ACCOUNT_ID`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` on Render).
- Live Razorpay test/prod payment & webhook delivery (requires Razorpay keys on Render).
- OWASP ZAP / Playwright E2E suite against deployed staging URLs.
