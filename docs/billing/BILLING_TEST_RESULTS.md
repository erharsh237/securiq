# Securiq Billing Test Results

- **Unit & Architecture Tests (`npm test`):**
  - `getAuthoritativeBillingQuote` rejects tampered/invalid plans and enforces authoritative Seed (₹12,499/mo) & Scale (₹32,999/mo) prices.
  - `verifyRazorpayWebhookSignature` rejects invalid HMAC signatures and blocks replay duplicates.
  - `evaluateTrialPlanSwitch` preserves remaining trial days on upgrade/downgrade and rejects expired trials (`403 TRIAL_EXPIRED`).
  - `calculateInvoiceTotals` & `formatInvoiceNumber` compute 18% GST for INR and format `SQ-YYYYMM-XXXXXX`.
  - Route access tests enforce `401` on `/api/billing/overview`, `/api/billing/cancel`, `/api/billing/reactivate`, `/api/billing/downgrade`, `/api/billing/payment-methods` when unauthenticated.
- **Live External Limitation:** Live Razorpay sandbox checkout & webhook round-trip require live `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` credentials in Render.
