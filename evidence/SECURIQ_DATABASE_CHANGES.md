# Securiq Database Changes & Migrations

## 1. Migrations Added Across the Two-Plan & DEV Trial Transition
1. **`backend/supabase/migrations/006_two_plan_trials_api_webhooks.sql`**
   - Alters `public.organizations`: adds `trial_started_at`, `trial_ends_at`, `trial_status`, `subscription_status`; normalizes legacy `plan_tier = 'free'` to `'seed'` (expired); adds `CHECK (plan_tier IN ('seed', 'scale'))` and status check constraints.
   - Creates RLS-protected tables with indexes (`is_org_member(org_id)`):
     - `public.api_keys` (`key_hash` UNIQUE, partial index where `revoked_at IS NULL`)
     - `public.webhook_endpoints`
     - `public.webhook_deliveries`
     - `public.security_events`
     - `public.notifications`
     - `public.notification_preferences`
2. **`backend/supabase/migrations/007_trial_activations_and_onboarding.sql`**
   - Creates `public.trial_activations` with unique case-insensitive email index (`LOWER(email)`), `user_id` index, `temp_password_hash` (SHA-256 only), `email_delivery_status` check constraint, and self-select RLS policy (`auth.uid() = user_id`).
   - Alters `public.organizations`: adds `company_name`, `company_website`, `industry`, `company_size`, `onboarding_step`, `onboarding_completed_at`.

## 2. Account Erasure & Cleanup
- `DELETE /api/account` (`backend/src/routes/account.ts`) explicitly:
  - Deletes sole-owner organizations (cascading `aws_accounts`, `scan_runs`, `findings`, `api_keys`, `webhook_endpoints`, `webhook_deliveries`, `security_events`, `notifications`, `notification_preferences`).
  - For shared organizations, removes only the deleting user's membership and logs an anonymized `account.member_erased` audit record.
  - Revokes any active `api_keys` created by `user_id`.
  - Deletes the user's `trial_activations` record.
  - Deletes the Supabase Auth user record.

## 3. Manual Execution Required on DEV Supabase
Execute migrations in order in the **DEV** Supabase SQL Editor:
1. `006_two_plan_trials_api_webhooks.sql`
2. `007_trial_activations_and_onboarding.sql`
