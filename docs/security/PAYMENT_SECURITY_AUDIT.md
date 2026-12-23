# Payment Security Audit

- **Server-Side Pricing:** `getAuthoritativeBillingQuote` enforces Seed (`₹12,499/mo`) and Scale (`₹32,999/mo`) server-side; client price tampering rejected (`pentest_security.test.mjs`).
- **Checkout & Order Verification:** `/api/billing/verify` verifies Razorpay HMAC-SHA256 signature and confirms `order.notes.orgId === req.auth.orgId` and `order.notes.planId === req.body.planId`.
- **Webhook Idempotency:** `/api/billing/webhook` validates `x-razorpay-signature` against `rawBody` and deduplicates via `payment_webhook_events`.
- **Raw Card Isolation:** `billing_payment_methods` accepts only `last4` (`^\d{4}$`) and masked metadata.
- **Live Razorpay Sandbox:** **BLOCKED** pending live Razorpay credentials in Render.
