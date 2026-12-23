# Securiq Payment Security

- **Server-Side Quotes:** `getAuthoritativeBillingQuote` derives INR/USD prices server-side; client price tampering is ignored.
- **Checkout Signature & Order Metadata Verification:** `/api/billing/verify` verifies Razorpay HMAC-SHA256 (`orderId|paymentId`) with `crypto.timingSafeEqual` and fetches the Razorpay order to confirm `notes.orgId === req.auth.orgId` and `notes.planId === req.body.planId`.
- **Webhook Security & Idempotency:** `/api/billing/webhook` verifies `x-razorpay-signature` against raw request bytes (`req.rawBody`) and deduplicates `x-razorpay-event-id` via both in-memory set and `payment_webhook_events` unique constraint.
- **RBAC & Raw Card Protection:** Billing mutations require `requireOrgAdmin`; `billing_payment_methods` accepts only `last4` (`^\d{4}$`) and masked brand metadata.
