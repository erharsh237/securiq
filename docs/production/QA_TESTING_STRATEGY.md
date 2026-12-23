# Securiq QA Testing Strategy

## 1. Test Pyramid & Tooling
- **Runner:** Node.js built-in test runner (`node --test backend/tests/*.mjs`), invoked via `npm test`.
- **Static Analysis & Lint:** `oxlint` (`npm run lint:dashboard`) and TypeScript compiler (`npm run typecheck` -> `npx tsc -p backend/tsconfig.json --noEmit`).
- **Build Verification:** `npm run build:all` across marketing (`vite`), dashboard (`vite`), admin-console (`vite`), and backend (`tsc`).
- **Dependency Security:** `npm --prefix backend audit --omit=dev`.

## 2. Test Layers Implemented
1. **Unit Tests:** Entitlements (`Seed` vs `Scale`), trial lifecycle, Securiq Score calculation, AWS Top 10 checks, CloudFormation template validation, Terraform PR guard, API key hashing, SSRF IP/URL guards, XSS escaping.
2. **API & Security Regression Tests (`remediation_security.test.mjs`, `pentest_security.test.mjs`):** Express app routes tested for `401` on unauthenticated calls, `400` on malformed JSON, `413` on `>256kb` payloads, `429` rate limiting, `X-Request-Id`, security headers (`HSTS`, `CSP`, `Permissions-Policy`), Razorpay HMAC & replay protection, and zero `.map` source maps in production `dist/`.
3. **Architecture & Persistence Tests (`qa_architecture.test.mjs`):** Scans `apps/dashboard/src` to guarantee zero `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`, or secret env references.
4. **Concurrency / Load Tests (`edge_load_regression.test.mjs`):** Fires 200 concurrent HTTP requests against `/health` and measures error rate, RPS, p50, p95, and p99 latency.
5. **CI Gate (`.github/workflows/ci.yml`):** Blocks merge/deploy if lint, typecheck, `build:all`, `npm test`, or `npm audit --omit=dev` fails.

## 3. Live-Environment Tests Required Before GA
- Live 2-user cross-tenant Supabase RLS verification.
- Live AWS `STS AssumeRole` + `ExternalId` scan against a sandbox AWS account.
- Live Razorpay sandbox webhook delivery and Playwright E2E against staging `app.securiq.co`.
