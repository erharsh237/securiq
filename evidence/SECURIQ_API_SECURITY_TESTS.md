# Securiq API Security Tests

## 1. Security Controls Implemented & Verified
- **Security Headers (`backend/src/middleware/security.ts`):** `X-Powered-By` disabled; strict security headers verified by automated test.
- **Authentication & RBAC (`backend/src/middleware/auth.ts`):** `requireAuth` validates Supabase JWT + server-side `organization_members` lookup (never trusts client `org_id`). `requireOrgAdmin` blocks `member` role on destructive/config endpoints.
- **Rate Limiting:**
  - Global `/api`: `120 req/min`.
  - Expensive ops (`/api/scan`, `/api/website-audit/*`, `/api/trials/activate`): `12 req/min`.
  - Developer REST API (`/api/v1/*`): `60 req/min`.
- **Payload & Error Hardening (`backend/src/app.ts`):** `256kb` JSON limit (`413` on oversized body), `400` on malformed JSON, sanitized global error handler (no stack traces).
- **API Key Security (`backend/src/services/apiKeys.ts`):** Cryptographically random `sq_live_...` tokens stored exclusively as SHA-256 hashes; shown once; revocable and rotatable; audit-logged.
- **Webhook SSRF & Integrity (`backend/src/services/webhooks.ts`):** Public HTTPS-only URL check blocking `localhost`, `127.0.0.1`, `169.254.169.254`, and RFC1918 private IPs; HMAC-SHA256 `X-Securiq-Signature` with Unix timestamp.
- **Event Ingestion Secret:** `crypto.timingSafeEqual` check on `x-securiq-event-secret`.
- **Public Endpoints Explicitly Scoped:** `GET /health`, `GET /api/v1` (sanitized docs), `GET /api/aws/cloudformation.yaml`, `POST /api/billing/webhook` (Razorpay HMAC verified), `POST /api/monitoring/events/ingest` (shared secret verified), `POST /api/trials/activate` (rate limited + deduped), `POST /api/website-audit/free-scan` (rate limited + SSRF-guarded).

## 2. Executed Test Evidence (ALL PASS)
- `API sets strict security headers and omits X-Powered-By` — **PASS** (`62.49ms`)
- `Express API enforces authentication on all protected endpoints` — **PASS** (`100.06ms`)
- `New Express endpoints enforce authentication and event secret checks` — **PASS** (`116.18ms`)
- `requireOrgAdmin blocks member role and allows owner/admin roles` — **PASS** (`0.59ms`)
- `createRateLimiter returns 429 RATE_LIMIT_EXCEEDED after maxRequests` — **PASS** (`0.47ms`)
- `Edge cases: malformed JSON returns 400 and oversized body (>256kb) returns 413 without stack trace` — **PASS** (`132.09ms`)
- `SSRF guard blocks localhost, loopback, link-local metadata, and private RFC1918 IPs` — **PASS** (`1.72ms`)
- `Webhook URL validation blocks private/HTTP endpoints and allows public HTTPS` — **PASS** (`0.49ms`)
- `Load & Concurrency: 200 concurrent /health requests complete with 0% error rate` — **PASS** (`174.88ms`, `1191 rps`, `p95=123.1ms`)
- `Account export and deletion endpoints enforce authentication` — **PASS** (`78.75ms`)
