# Securiq Billing Architecture

- **Authoritative Source of Truth:** Express backend (`backend/src/routes/billing.ts`, `backend/src/services/billing.ts`, `backend/src/billing/entitlements/index.ts`) and Supabase Postgres (`backend/supabase/migrations/011_billing_center.sql`).
- **Database Tables:** `organizations` (plan tier, trial dates, `billing_interval`, `auto_renew`, `next_billing_at`, `cancel_at_period_end`), `billing_profiles` (company, address, GSTIN), `billing_payment_methods` (masked brand & last4 only), `billing_invoices` (authoritative subtotal, GST, total, status), `payment_webhook_events` (durable Razorpay deduplication).
- **Zero Browser Persistence:** `apps/dashboard/src/pages/BillingPage.tsx` holds zero billing state in `localStorage`/`sessionStorage`/`indexedDB` and fetches everything via `/api/billing/overview`.
