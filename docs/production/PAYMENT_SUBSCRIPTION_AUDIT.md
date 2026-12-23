# Securiq Payment & Subscription Audit

## 1. Authoritative Plan Configuration
Enforced server-side in `backend/src/billing/entitlements/index.ts` and `backend/src/routes/billing.ts`:
- **Seed — ₹12,499/month:** Max 3 AWS accounts, manual on-demand security assessments, findings, remediation guidance, reports. Blocks automated monitoring, API keys, webhooks, and Scale notification automation.
- **Scale — ₹32,999/month:** Max 5 AWS accounts, all Seed features + scheduled automated monitoring, security event history, notifications, REST API keys, signed webhooks.
- **Trial:** 7-day free trial for both plans; server computes `active`, `expiring_soon`, `expired`, `converted`, and `cancelled` states and blocks expired/cancelled/`past_due`/unactivated orgs across all features.

## 2. Payment & Webhook Security
- **Quote Tampering Defense:** Client cannot override plan price or currency; backend derives authoritative minor-unit amounts (`billing.ts`).
- **Razorpay Signature & Replay Protection:** Verifies HMAC-SHA256 signature against raw request body (`req.rawBody`) and deduplicates webhook events in `payment_webhook_events` (`billing.ts`, `remediation_security.test.mjs`, `pentest_security.test.mjs`).
- **RBAC:** Billing mutations require `owner` or `admin` organization role (`requireOrgAdmin`).

## 3. Unverified Live Check
Live Razorpay test-mode webhook delivery against the deployed Render endpoint remains to be verified with live Razorpay sandbox credentials.
