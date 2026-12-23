# Securiq Route Access Security Audit (`app.securiq.co` & Backend API)

**Audit Date:** 2026-12-23
**Policy Model:** **Deny-by-default** — every non-public frontend route requires `<RequireAuth>` and every non-public backend API route enforces server-side authentication (`requireAuth`, `requireApiKey`/`verifyApiKey`, `verifyRazorpay`, or `SECURIQ_EVENT_INGESTION_SECRET`).

## 1. Frontend Route Inventory (`apps/dashboard/src/App.tsx`)

### Approved Public Frontend Routes
| Route | Purpose | Access Policy |
|---|---|---|
| `/` | Redirects to `/login` | Public |
| `/login` | Customer login | Public |
| `/signup` | Redirects to `/login` | Public |
| `/forgot-password` | Password reset request | Public |
| `/reset-password` | Password reset completion | Public |
| `/website-audit` | Redirects to `/scan` (which requires auth) | Public redirect to protected route |
| `/trust` | Public Trust Directory (only lists orgs with `trust_directory_listed = true`) | Public |
| `/trust/:slug` | Public Trust Page (only serves orgs with `trust_page_enabled = true`) | Public |
| `*` | `NotFoundPage` | Public fallback |

### Protected Frontend Routes (All Wrapped in `<RequireAuth>`)
- All `/u/:accountId/*` routes (`onboarding`, `connect`, `dashboard`, `dashboard/findings`, `dashboard/accounts`, `dashboard/recommendations`, `dashboard/assessments`, `dashboard/events`, `dashboard/notifications`, `dashboard/monitoring`, `dashboard/webhooks`, `dashboard/api-keys`, `dashboard/team`, `dashboard/billing`, `dashboard/settings`, `accounts`, `findings`, `scans`, `assets`, `monitoring`, `activity`, `reports`, `report`, `integrations/slack`, `integrations/api`, `notifications`, `integrations/github`, `trust-center`, `settings`, `billing`, `scan`)
- All legacy unprefixed routes (`/onboarding`, `/connect`, `/dashboard/*`, `/accounts`, `/findings`, `/scans`, `/assets`, `/monitoring`, `/activity`, `/reports`, `/report`, `/integrations/*`, `/notifications`, `/trust-center`, `/settings`, `/billing`, `/scan`), which `<RequireAuth>` canonicalizes to `/u/:accountId/...` for the authenticated `user.id` only (preventing cross-user URL spoofing).
- **Unauthenticated Redirect & Open-Redirect Defense:** `<RequireAuth>` redirects unauthenticated visitors to `/login?returnTo=<encoded-internal-path>`. `apps/dashboard/src/Login.tsx` validates `returnTo` strictly (must start with `/`, must not start with `//`, must not contain `\` or `://`, and must not loop to `/login` or `/signup`).

## 2. Backend API Route Inventory (`backend/src/app.ts` & `backend/src/routes/*.ts`)
- **All `/api/*` Responses:** Set `Cache-Control: no-store, no-cache, must-revalidate, private` and `Pragma: no-cache` (`backend/src/app.ts`) so logged-out users cannot retrieve cached API responses via browser back-button or shared proxies.
- **Protected Routes (`requireAuth` + `authorizeOrganization` / `requireOrgAdmin`):**
  - `/api/account/*` (`GET /export`, `DELETE /`)
  - `/api/organizations/*` (`GET /`, `POST /`, `GET /settings`, `PATCH /settings`, `POST /slack-test`, `POST /start-trial`, `GET /notifications`, `PUT /notification-preferences`, `GET /members`, `PATCH /members/:userId`, `DELETE /members/:userId`, `PATCH /onboarding`)
  - `/api/aws/*` (`GET /onboarding`, `GET /accounts`, `POST /connect`, `DELETE /accounts/:id`)
  - `/api/assets`, `/api/findings`, `/api/scan/*`, `/api/fix/*`, `/api/investigations/*`, `/api/activity`
  - `/api/monitoring/health`, `/api/monitoring/reconcile`
  - `/api/report/summary`, `/api/report/trust-toggle`, `/api/report/questionnaire`, `/api/report/digest`, `/api/report/digest/send`
  - `/api/api-keys/*`, `/api/webhooks/*`, `/api/website-audit/scan`, `/api/website-audit/history`
  - `/api/billing/plans`, `/api/billing/create-order`, `/api/billing/verify` (`requireOrgAdmin` for mutations)
- **Alternate Cryptographic Auth Routes:**
  - `/api/v1/*` (except `GET /api/v1` discovery): `verifyApiKey` (`sq_live_` SHA-256) + scope enforcement.
  - `/api/billing/webhook`: Razorpay HMAC-SHA256 signature verification (`rawBody`) + `payment_webhook_events` replay deduplication.
  - `/api/monitoring/events/ingest`: `SECURIQ_EVENT_INGESTION_SECRET` verification.
- **Approved Public API Endpoints:**
  - `GET /health`, `GET /ready`, `GET /api/aws/cloudformation.yaml`, `GET /api/v1`, `GET /api/report/public/:slug`, `GET /api/report/public-directory`, `POST /api/website-audit/free-scan` (SSRF-guarded + `expensiveOpLimiter`), `POST /api/trials/activate` (`expensiveOpLimiter`), `POST /api/early-access`.

## 3. Automated Verification Results (`backend/tests/route_access_security.test.mjs`)
Executed via `npm test` (included in `.github/workflows/ci.yml`):
- **60/60 tests passed, 0 failed, 0 skipped.**
- Confirmed deny-by-default `<RequireAuth>` coverage across all discovered `App.tsx` routes.
- Confirmed `returnTo` preservation and open-redirect sanitization.
- Confirmed HTTP `401` and `Cache-Control: no-store` across 28 protected backend endpoints over live Express HTTP requests.
- Confirmed approved public endpoints (`/health`, `/ready`, `/api/aws/cloudformation.yaml`, `/api/v1`) remain reachable.

## 4. Remaining Limitations
- Live browser Playwright navigation tests against deployed `https://app.securiq.co` (with live Supabase session expiration/revocation and 2-org switching) require live Supabase test user credentials and are not run in the offline CI runner.
