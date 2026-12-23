# Securiq Final Verification Matrix

## 1. Runtime-Verified (Actual Output Captured in Sandbox)

| Check | Command / Evidence | Result |
| --- | --- | --- |
| Marketing production build (`sourcemap: false`) | `npm run build:marketing` | **PASS** (`2.12s`, `0` `.map` files) |
| Dashboard production build (`sourcemap: false`) | `npm run build:dashboard` | **PASS** (`1.44s`, `0` `.map` files) |
| Backend TypeScript compile | `npm run build:backend` (`tsc`) | **PASS** (`0` errors) |
| All 8 backend automated suites | `node --test backend/tests/*.test.mjs` | **48/48 PASS** (`2.58s`) |
| Live HTTP `GET /health` | In-process Express smoke probe | **200** `{"ok":true,"service":"securiq-backend","version":"1.0.0"}` |
| Live HTTP `GET /api/v1` | In-process Express smoke probe | **200** sanitized Scale REST API discovery JSON |
| Live HTTP `POST /api/trials/activate` (bad email) | In-process Express smoke probe | **400** `{"error":"Please enter a valid work email address."}` |
| Live HTTP `GET /api/api-keys` (no token) | In-process Express smoke probe | **401** `{"error":"Missing Authorization Bearer token."}` |
| Live HTTP `POST /api/monitoring/events/ingest` (no secret) | In-process Express smoke probe | **401** `{"error":"Invalid event ingestion secret."}` |
| Frontend bundle secret scan | PowerShell regex scan of `dist/` and `apps/dashboard/dist/` | **PASS** (`0` matches) |
| Load / concurrency probe (`/health`, 200 concurrent) | `qa_load_readiness.test.mjs` | **0 errors**, `715 rps`, `p50=212.9ms`, `p95=229.3ms`, `p99=230.1ms` |

## 2. Not Runtime-Verified Yet (Missing Live Credentials / Sandbox Network)

These integrations are **implemented in code and unit-tested with deterministic fixtures**, NOT verified against live third-party services in this sandbox:

| Integration | Blocker | Required Action Before Sign-Off |
| --- | --- | --- |
| Supabase PostgreSQL migrations `006` & `007` + live RLS isolation | No live DEV Supabase credentials in sandbox | Apply `006` & `007` in DEV Supabase SQL Editor; run Org A vs Org B cross-tenant JWT test |
| Live Resend welcome email delivery | `RESEND_API_KEY` unset (returns `pending_config` honestly) | Set DEV `RESEND_API_KEY` in `backend/.env` and test real inbox delivery |
| Live AWS STS `AssumeRole`, collectors & EventBridge ingestion | No live AWS sandbox IAM role in sandbox | Deploy CloudFormation stack on a DEV AWS account; introduce/fix reversible S3/SG/IAM misconfigurations and capture live findings |
| Live Razorpay order & signed webhook replay | No live Razorpay test credentials in sandbox | Configure test-mode `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` and test via webhook tunnel |
| `npm audit --omit=dev --audit-level=high` | Sandbox has no outbound DNS (`ENOTFOUND registry.npmjs.org`) | Run `npm audit --omit=dev --audit-level=high` in a networked shell or CI |
