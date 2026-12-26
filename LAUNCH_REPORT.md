# Securiq Launch Hardening Report

**Branch:** `launch-hardening`
**Date:** 2026-12-26
**Verdict:** **CONDITIONAL GO (Staging / Controlled Beta Ready; Public GA Blocked on Live External Verification)**

---

## 1. Issues Discovered & Fixed on `launch-hardening`

| ID | Severity | Issue & Root Cause | Fix Implemented | Commit | Evidence |
|---|---|---|---|---|---|
| **LH-01** | High | `api/feedback.js` trusted client-supplied `body.userId` and lacked `sec-fetch-site: cross-site` CSRF rejection | Added `sec-fetch-site: cross-site` `403` guard and derived `userId`/`userEmail` strictly from `supabaseAdmin.auth.getUser(token)` | `9ebd9d4` | `LH-01` test in `backend/tests/launch_hardening.test.mjs` |
| **LH-02** | Medium | `GET /api/findings` (`findings.ts`) and `GET /api/assets` (`assets.ts`) queried Supabase without `.limit(...)` caps | Added bounded `limit` (`1–1000`, default `500`) on `findings` and `cloud_assets`, and `.limit(1000)` on `asset_relationships` | `38ab005` | `LH-02` test in `backend/tests/launch_hardening.test.mjs` |
| **LH-03** | Medium | `api/razorpay/create-order.js` lacked `checkRateLimit`, `setCorsHeaders`, and `try/catch` around `JSON.parse(req.body)` (unhandled `500` on malformed JSON) | Added `setCorsHeaders`, `checkRateLimit` (`20/min`), and `try/catch` returning `400 Malformed JSON request body.` | `cba050b` | `LH-03` test in `backend/tests/launch_hardening.test.mjs` |
| **LH-04** | Low | Boundary edge-case regression coverage for negative/NaN invoice totals and empty Securiq Score inputs | Added automated Phase 2 boundary assertions | `430bce5` | `Phase 2 Edge Cases` in `backend/tests/launch_hardening.test.mjs` |

---

## 2. Verification Evidence Executed on `launch-hardening`
- **`npm run lint:dashboard` (`oxlint`):** **PASS** (0 errors, 35 warnings across 36 files)
- **`npm run typecheck` (`npx tsc -p backend/tsconfig.json --noEmit`):** **PASS** (exit 0)
- **`npm run build:all`:** **PASS** (Marketing, Dashboard, Admin Console, Backend all built cleanly)
- **`npm test` (`node --test backend/tests/*.mjs`):** **73/73 PASS** (0 failed, 0 skipped, `7407.42 ms`)
- **`npm --prefix backend audit --omit=dev`:** **PASS** (`found 0 vulnerabilities`)

---

## 3. Not Tested / Blocked by External Environment (Your Exact Next Steps Before Public GA)
1. **Apply Pending Supabase Migrations (`010`–`013`):** Run `010_security_remediation.sql`, `011_billing_center.sql`, `012_workspace_settings.sql`, and `013_payment_idempotency.sql` in Supabase SQL Editor.
2. **Live Multi-Tenant RLS & Backup Restore Drill:** Test 2 live user JWTs across Organization A & B against Supabase and execute a point-in-time snapshot restore test.
3. **Live AWS `STS AssumeRole` Scan:** Connect a dedicated test AWS account via CloudFormation Quick-Create and verify a live scan end-to-end.
4. **Live Razorpay Checkout & Webhook:** Complete a ₹1 / test-mode checkout and confirm `payment.captured` webhook + `refund` API execution.
5. **Email Deliverability (SPF/DKIM/DMARC) & Legal Review:** Verify `securiq.co` DNS records in Resend and have legal counsel review `/privacy`, `/terms`, `/cookies`, and `/refund-policy` against India DPDP Act & GDPR.
6. **Merge & Deploy:** Review `launch-hardening` and approve merging into `main` / `staging` when ready.
