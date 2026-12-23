# Securiq Subscription Lifecycle

1. **Trial Activation (7 Days):** `POST /api/organizations/start-trial` or `/api/trials/activate` sets `trial_started_at`, `trial_ends_at = +7 days`, `trial_status = 'active'`, `subscription_status = 'trialing'`.
2. **Trial Plan Switching (Non-Resetting):** `POST /api/organizations/switch-trial-plan` upgrades/downgrades `plan_tier` between `seed` and `scale` while preserving the original `trial_ends_at`.
3. **Trial Expiration:** `computeEffectiveTrialState` automatically transitions `trial_ends_at <= now` to `trialStatus: 'expired'`, `subscriptionStatus: 'expired'`, `hasActiveAccess: false`. Existing AWS accounts and findings are preserved.
4. **Paid Activation & Renewal:** `/api/billing/verify` and Razorpay `/api/billing/webhook` (`payment.captured`, `subscription.charged`) set `subscription_status: 'active'`, `trial_status: 'converted'`, compute `next_billing_at`, and insert a `paid` invoice into `billing_invoices`.
5. **Failed Payment / Past Due:** `payment.failed` / `subscription.halted` sets `subscription_status: 'past_due'` and records a `failed` invoice.
6. **Cancellation, Downgrade & Reactivation:** `/api/billing/cancel`, `/api/billing/downgrade`, and `/api/billing/reactivate` require `requireOrgAdmin` and record audit logs without disconnecting AWS accounts or deleting historical findings.
