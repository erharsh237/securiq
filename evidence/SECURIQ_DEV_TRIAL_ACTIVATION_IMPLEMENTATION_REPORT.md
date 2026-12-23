# Securiq DEV — Trial Activation, Account Provisioning & Onboarding Implementation Report

## 1. Environment Isolation (DEV vs PROD)

| Surface | DEV (`import.meta.env.DEV`) | PROD (`import.meta.env.PROD`) |
| --- | --- | --- |
| Header CTA | `Get Started` (smooth scrolls to `#pricing`) | `Get early access` (opens Early Access modal) |
| Hero CTA | `Click Here` → inline email + Seed/Scale dropdown → `Start 7-Day Free Trial` | `Get early access` (opens Early Access modal) |
| Pricing Card CTAs | `Start 7 Days Free Trial` → inline email + Submit bound to card plan | `Get early access` (opens Early Access modal) |
| Trial Activation API | `POST /api/trials/activate` (uses DEV Supabase & DEV `RESEND_API_KEY`) | Not triggered from PROD marketing UI |
| Dashboard Auth | Login-only (`/signup` redirects to `/login`) | Unchanged / not deployed |

## 2. Database Migration

Apply [007_trial_activations_and_onboarding.sql](file:///e:/securiq/backend/supabase/migrations/007_trial_activations_and_onboarding.sql) in your **DEV** Supabase SQL Editor (after `006_two_plan_trials_api_webhooks.sql`):
- Creates `public.trial_activations` with unique case-insensitive email index, `user_id`, `org_id`, `username`, `plan_tier`, `source`, `trial_started_at`, `trial_ends_at`, `trial_status`, `temp_password_hash` (SHA-256 only, never plaintext), `temp_password_expires_at`, `temp_password_consumed_at`, `email_delivery_status`, `email_error`, and self-select RLS policy.
- Adds `company_name`, `company_website`, `industry`, `company_size`, `onboarding_step`, and `onboarding_completed_at` to `public.organizations`.

## 3. Backend Implementation

- [backend/src/routes/trials.ts](file:///e:/securiq/backend/src/routes/trials.ts) — `POST /api/trials/activate` (rate-limited via `expensiveOpLimiter` in [app.ts](file:///e:/securiq/backend/src/app.ts)):
  - Validates email & plan (`seed` | `scale`), blocks duplicate emails (`409 ACCOUNT_EXISTS`).
  - Generates unique username (`sq_<local>_<hex>`) and cryptographically secure 14-char temporary password (hashed with SHA-256, never logged or returned in API response).
  - Creates user in Supabase Auth with `must_change_password: true`.
  - Records UTC 7-day trial window (`trial_started_at` / `trial_ends_at`).
  - Sends welcome email via Resend and stores honest `email_delivery_status` (`sent` | `pending_config` | `failed`).
  - Rolls back the Auth user if activation ledger insert fails.
- [backend/src/services/emailService.ts](file:///e:/securiq/backend/src/services/emailService.ts) — Responsive branded HTML email (`Welcome to Securiq — Your 7-Day Free Trial Is Activated`) via Resend REST API.
- [backend/src/routes/organizations.ts](file:///e:/securiq/backend/src/routes/organizations.ts) — Accepts workspace company metadata on `POST /api/organizations` and persists step/completion via `PATCH /api/organizations/onboarding`.

## 4. Marketing Website (DEV-only UX)

- [src/components/Header.jsx](file:///e:/securiq/src/components/Header.jsx) — `Get Started` in DEV smoothly scrolls to `#pricing`; `Get early access` in PROD.
- [src/components/ui/revops-pipeline-hero.tsx](file:///e:/securiq/src/components/ui/revops-pipeline-hero.tsx) & [src/components/SecuriqPipelineHero.tsx](file:///e:/securiq/src/components/SecuriqPipelineHero.tsx) — Optional `ctaSlot` renders the DEV inline `Click Here` → Email + Plan dropdown (`Seed` / `Scale` with configured prices) → `Start 7-Day Free Trial` form.
- [src/components/ui/pricing.tsx](file:///e:/securiq/src/components/ui/pricing.tsx) & [src/pages/PricingPage.jsx](file:///e:/securiq/src/pages/PricingPage.jsx) — Optional `renderPlanAction` renders the DEV inline `Start 7 Days Free Trial` → Email + Submit bound to each card's plan.
- [src/components/TrialActivatedModal.jsx](file:///e:/securiq/src/components/TrialActivatedModal.jsx) — Confetti success modal (`Your plan has been activated!`), shown only after backend `201` confirmation, never displays the temporary password.

## 5. Dashboard Login-Only & 4-Step Onboarding

- [apps/dashboard/src/App.tsx](file:///e:/securiq/apps/dashboard/src/App.tsx) & [apps/dashboard/src/Login.tsx](file:///e:/securiq/apps/dashboard/src/Login.tsx) — `/signup` redirects to `/login` and the public `Sign Up` tab is hidden. Forgot/Reset password remains active.
- [apps/dashboard/src/pages/OnboardingPage.tsx](file:///e:/securiq/apps/dashboard/src/pages/OnboardingPage.tsx) — Complete **4-step onboarding** with progress bar, Back/Continue, and browser-refresh persistence:
  1. **User Profile & Password** (read-only registered email, first/last name, mandatory password replacement when `must_change_password` is true).
  2. **Workspace Creation** (workspace name, company name, website/industry/size optional, plan selection prefilled from activation metadata).
  3. **AWS Account Setup** (read-only explanation, server-generated ExternalId, CloudFormation Quick-Create URL, RoleArn validation, retry or skip with honest pending state).
  4. **Final Dashboard Summary** (plan-specific summary, marks onboarding complete via `PATCH /api/organizations/onboarding` and redirects to `/dashboard`).

## 6. Verification & Tests

- Unit/integration tests added in [backend/tests/trial_activation.test.mjs](file:///e:/securiq/backend/tests/trial_activation.test.mjs) (username uniqueness, temp password strength & SHA-256 hash, welcome email HTML content, honest `pending_config` when `RESEND_API_KEY` is unset).
- Builds and tests verified in terminal output (see session summary).

## 7. Required DEV Environment Variables

- `backend/.env`:
  - `SUPABASE_URL` (DEV project)
  - `SUPABASE_SERVICE_ROLE_KEY` (DEV project)
  - `RESEND_API_KEY` (DEV Resend key — optional for local testing; reports `pending_config` honestly if unset)
  - `RESEND_FROM_EMAIL` (e.g. `Securiq <onboarding@securiq.co>`)
  - `DASHBOARD_URL` (default `http://localhost:5173` in DEV)
  - `SUPPORT_EMAIL` (default `support@securiq.co`)
- Note: Automatic post-trial charging is **not** enabled; trials expire cleanly at `trial_ends_at` until the customer explicitly subscribes.
