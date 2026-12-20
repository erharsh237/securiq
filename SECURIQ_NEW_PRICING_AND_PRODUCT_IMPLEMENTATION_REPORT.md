# Securiq — New Two-Plan Pricing & Product Implementation Report

## 1. Business Model Transition Summary

The **Free** plan has been discontinued across the backend, database schema, marketing website, onboarding flow, and dashboard. Securiq now offers **two subscription plans**, both with a **7-day free trial**:

| Capability | Seed ($149/mo · ₹12,499/mo) | Scale ($399/mo · ₹32,999/mo) |
| --- | --- | --- |
| Free trial | 7 days | 7 days |
| AWS account limit | **3** | **5** |
| Manual security assessments | Yes | Yes |
| Automated / scheduled threat detection | No (blocked server-side) | Yes |
| Security score & findings | Yes | Yes |
| Assessment history & remediation guidance | Yes | Yes |
| Slack notifications | No (blocked server-side) | Yes |
| Email security alerts | No (blocked server-side) | Yes |
| In-app security event notifications | Basic | Yes |
| API key management (`sq_live_...`, SHA-256 hashed) | No (blocked server-side) | Yes |
| Securiq REST API (`/api/v1/*`) | No (blocked server-side) | Yes |
| Outgoing signed HTTPS webhooks | No (blocked server-side) | Yes |

## 2. Database Migration

Apply the new migration in Supabase SQL Editor:

- [006_two_plan_trials_api_webhooks.sql](file:///e:/securiq/backend/supabase/migrations/006_two_plan_trials_api_webhooks.sql)
  - Adds `trial_started_at`, `trial_ends_at`, `trial_status`, and `subscription_status` to `public.organizations`.
  - Normalizes legacy `plan_tier = 'free'` rows to `'seed'` (expired trial) and enforces `CHECK (plan_tier IN ('seed', 'scale'))`.
  - Creates RLS-protected tables with indexes: `api_keys`, `webhook_endpoints`, `webhook_deliveries`, `security_events`, `notifications`, `notification_preferences`.

## 3. Backend Changes

- **Entitlements & Trial Lifecycle:**
  - [backend/src/billing/entitlements/index.ts](file:///e:/securiq/backend/src/billing/entitlements/index.ts) — `seed` (3 accounts, manual only) and `scale` (5 accounts, automated monitoring, alerts, API, webhooks).
  - [backend/src/middleware/auth.ts](file:///e:/securiq/backend/src/middleware/auth.ts) — `PlanTier = 'seed' | 'scale'`, `normalizePlanTier`, `computeEffectiveTrialState`.
  - [backend/src/routes/awsAccounts.ts](file:///e:/securiq/backend/src/routes/awsAccounts.ts) — `PLAN_ACCOUNT_LIMITS = { seed: 3, scale: 5 }`.
  - [backend/src/services/scanService.ts](file:///e:/securiq/backend/src/services/scanService.ts) — Removed 30-day Free cooldown; blocks `scheduled` trigger for `seed`; emits Slack alerts, security events, and signed webhooks for `scale` only.
  - [backend/src/monitoring/monitoringOrchestrator.ts](file:///e:/securiq/backend/src/monitoring/monitoringOrchestrator.ts) — Automated reconciliation loop runs strictly for `scale` orgs with active trial or active subscription.
  - [backend/src/routes/organizations.ts](file:///e:/securiq/backend/src/routes/organizations.ts) — Org creation starts a 7-day trial for `seed` or `scale`; added `POST /api/organizations/start-trial`, `GET /api/organizations/notifications`, `PUT /api/organizations/notification-preferences`; Slack webhook endpoints require `scale`.
  - [backend/src/routes/billing.ts](file:///e:/securiq/backend/src/routes/billing.ts) — `GET /api/billing/plans` returns only `seed` and `scale` (with `trialDays: 7`).
  - [backend/src/routes/findings.ts](file:///e:/securiq/backend/src/routes/findings.ts), [backend/src/routes/report.ts](file:///e:/securiq/backend/src/routes/report.ts), [backend/src/routes/websiteAudit.ts](file:///e:/securiq/backend/src/routes/websiteAudit.ts) — Removed obsolete `free` tier gates; Slack digest sending now requires `scale`.
- **API Keys, Webhooks & REST API v1 (Scale only):**
  - [backend/src/services/apiKeys.ts](file:///e:/securiq/backend/src/services/apiKeys.ts) & [backend/src/routes/apiKeys.ts](file:///e:/securiq/backend/src/routes/apiKeys.ts) — Generate (shown once, SHA-256 hashed), list, revoke, and rotate keys.
  - [backend/src/services/webhooks.ts](file:///e:/securiq/backend/src/services/webhooks.ts) & [backend/src/routes/webhooks.ts](file:///e:/securiq/backend/src/routes/webhooks.ts) — Public HTTPS-only SSRF-safe validation, HMAC-SHA256 `X-Securiq-Signature`, delivery logging.
  - [backend/src/routes/v1Api.ts](file:///e:/securiq/backend/src/routes/v1Api.ts) — Mounted at `/api/v1`: `GET /accounts`, `GET /findings`, `GET /scans`, `GET /events`, `GET /score`.
  - Wired into [backend/src/app.ts](file:///e:/securiq/backend/src/app.ts).

## 4. Marketing Website & Dashboard Changes

- **Marketing Site (`securiq.co`):**
  - [src/config/regionalPricing.js](file:///e:/securiq/src/config/regionalPricing.js) — Removed `free`; updated `seed` (3 accounts, manual) and `scale` (5 accounts, automated + notifications + API + webhooks).
  - [src/components/ui/pricing.tsx](file:///e:/securiq/src/components/ui/pricing.tsx) — Clean centered 2-column grid (`md:grid-cols-2 max-w-4xl mx-auto`) when displaying 2 plans.
  - [src/pages/PricingPage.jsx](file:///e:/securiq/src/pages/PricingPage.jsx) — Exactly 2 cards, 2-plan comparison table, `Start 7-Day Free Trial` CTAs.
  - [src/components/SecuriqPipelineHero.tsx](file:///e:/securiq/src/components/SecuriqPipelineHero.tsx) — Updated hero headline, subheadline, and primary CTA (`Start 7-Day Free Trial`).
  - [src/components/HomeDetailsSection.jsx](file:///e:/securiq/src/components/HomeDetailsSection.jsx) — Updated FAQs + added Scale API & Webhooks section (`Your Security Data. Connected to Your Workflow.`).
  - [src/App.jsx](file:///e:/securiq/src/App.jsx) — Removed Free offer from JSON-LD `SoftwareApplication.offers`.
- **Dashboard (`app.securiq.co`):**
  - [apps/dashboard/src/context/AuthContext.tsx](file:///e:/securiq/apps/dashboard/src/context/AuthContext.tsx) — Updated `plan_tier` to `'seed' | 'scale'` with trial fields and `createOrganization(name, planTier)`.
  - [apps/dashboard/src/components/WorkspaceNav.tsx](file:///e:/securiq/apps/dashboard/src/components/WorkspaceNav.tsx) — Shows `SEED` / `SCALE` + `TRIAL` badge; adds `Notifications` (`/notifications`) and `API & Webhooks` (`/integrations/api`) as Scale-locked items.
  - [apps/dashboard/src/pages/OnboardingPage.tsx](file:///e:/securiq/apps/dashboard/src/pages/OnboardingPage.tsx) — Choose Seed or Scale to start your 7-day free trial during org creation.
  - [apps/dashboard/src/pages/Dashboard.tsx](file:///e:/securiq/apps/dashboard/src/pages/Dashboard.tsx) — Trial countdown banner, Seed manual-assessment messaging (`X/3`), Scale automated-monitoring & API/webhook cards (`X/5`).
  - [apps/dashboard/src/pages/BillingPage.tsx](file:///e:/securiq/apps/dashboard/src/pages/BillingPage.tsx) — Shows only Seed & Scale with 7-day trial status.
  - New pages: [ApiWebhooksPage.tsx](file:///e:/securiq/apps/dashboard/src/pages/ApiWebhooksPage.tsx) and [NotificationsPage.tsx](file:///e:/securiq/apps/dashboard/src/pages/NotificationsPage.tsx), registered in [apps/dashboard/src/App.tsx](file:///e:/securiq/apps/dashboard/src/App.tsx).

## 5. Verification Results

- `npm run build:marketing`: **PASS** (2.01s)
- `npm run build:dashboard`: **PASS** (1.53s)
- `npm run build:backend` (`tsc`): **PASS** (0 errors)
- Backend unit/integration tests:
  - Initial run of all 6 suites: 36/37 passed (1 legacy assertion in `autonomous_engineer.test.mjs` checked removed `free` plan).
  - Updated `autonomous_engineer.test.mjs` to assert two-plan `seed` / `scale` limits.
  - New suite [backend/tests/two_plan_model.test.mjs](file:///e:/securiq/backend/tests/two_plan_model.test.mjs): **PASS** (7/7 tests).

## 6. Manual Setup Before Testing

1. Run [006_two_plan_trials_api_webhooks.sql](file:///e:/securiq/backend/supabase/migrations/006_two_plan_trials_api_webhooks.sql) in your Supabase SQL Editor.
2. Confirm `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in `backend/.env` when testing paid plan conversion.
3. Start all apps locally with `npm run start:all` (marketing `:6001`, dashboard `:5173`, backend `:6002`).
