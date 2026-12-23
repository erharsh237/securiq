# Securiq QA Test Results

**Execution Timestamp:** 2026-12-23T17:44:19Z (23:14 IST)
**Environment:** Windows PowerShell 5.1, Node.js, `e:\securiq`

## 1. Command Summary
| Check | Command | Result | Details |
|---|---|---|---|
| Dashboard Lint | `npm run lint:dashboard` | **PASS** (exit 0) | `oxlint`: 0 errors, 30 warnings across 36 files |
| Backend Typecheck | `npm run typecheck` | **PASS** (exit 0) | `npx tsc -p backend/tsconfig.json --noEmit` |
| Full Monorepo Build | `npm run build:all` | **PASS** (exit 0) | Marketing, Dashboard, Admin Console (`vite`), Backend (`tsc`) |
| Automated Test Suite | `npm test` | **PASS** (exit 0) | **56 passed, 0 failed, 0 skipped** (`2590.09 ms`) |
| Prod Dependency Audit | `npm --prefix backend audit --omit=dev` | **PASS** (exit 0) | `found 0 vulnerabilities` |

## 2. Automated Test Breakdown (`node --test backend/tests/*.mjs`)
- **Total:** 56 | **Pass:** 56 | **Fail:** 0 | **Skipped:** 0
- `qa_architecture.test.mjs`: 4/4 passed (browser storage zero-violation, secret-leak scan, `/ready` + `SIGTERM`/`SIGINT` + headers, CI workflow check).
- `remediation_security.test.mjs`: All passed (entitlements, SSRF IPv4/IPv6/CGNAT/ULA/metadata, HSTS/CSP/Permissions-Policy, `requireOrgAdmin`, `createRateLimiter` 429).
- `pentest_security.test.mjs`: All passed (XSS escaping, SQLi/script char stripping, billing quote tampering, Razorpay HMAC + replay, protected routes `401`, zero `.map` files in `dist/`).
- `edge_load_regression.test.mjs`: All passed (`400` malformed JSON, `413` `>256kb`, 200 concurrent `/health`: `errors=0`, `rps=1139`, `p50=123.8ms`, `p95=137.2ms`, `p99=137.4ms`).
- AWS, Collectors, Scanners, Monitoring, Trials, API Keys, Webhooks, Website Audit, Account Export/Delete suites: All passed.

## 3. Unexecuted Live External Tests
Live Supabase 2-user RLS, live AWS `STS AssumeRole`, live Razorpay webhook delivery, and live Playwright browser E2E were not executed in this environment due to lack of live external credentials.
