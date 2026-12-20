# Securiq Pre-Manual-Testing Setup Checklist

**Generated:** 2026-12-16  
**Scope:** Full-repository discovery (`e:\securiq` — Marketing root, `apps/dashboard`, `backend`, `api`)  
**Purpose:** Exhaustive inventory of every external service, credential, environment variable, DNS record, webhook, database migration, legal/business input, and manual vs. application responsibility before manual testing and production launch.

---

## 1. Executive Summary & Two-List Separation

To avoid confusing **manual operator setup** with **application code work**, this audit separates both:

### List A — Things You (Founder / Developer) Must Configure Manually
1. **Supabase Project:** Run all 5 SQL migrations (`001`–`005`) in Supabase SQL Editor, configure Auth Email & Redirect URLs, and copy Project URL + `anon` + `service_role` keys into `.env` files.
2. **AWS Control Plane & Test Account:** Supply `SECURIQ_AWS_ACCOUNT_ID` + IAM credentials (`AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` or host IAM role) with `sts:AssumeRole` permission, and deploy/test a customer read-only IAM role via CloudFormation.
3. **Resend (Email Provider):** Verify `securiq.co` DNS (SPF, DKIM, DMARC) in Resend and supply `RESEND_API_KEY` + `EMAIL_FROM` (and optionally configure Resend as Supabase Custom SMTP for production password-reset emails).
4. **Razorpay:** Activate Test Mode (and International Payments for USD/non-INR currencies), supply `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and configure the webhook URL.
5. **Vercel & Domains:** Configure separate Vercel projects/domains (`securiq.co`, `app.securiq.co`, `trust.securiq.co`) and backend hosting (`api.securiq.co`), set env vars per environment, and add DNS records.
6. **Legal & Business Inputs:** Confirm legal entity details, Grievance Officer contact, GST/tax rules, and commercial pricing review in `src/data/policies.js` and `src/config/regionalPricing.js`.

### List B — Application Implementation Status (Already Built vs. Still Missing in Code)
- **Already Implemented in Code:**
  - Multi-tenant RLS (`001`–`005` migrations, `is_org_member`, `is_org_admin`), `requireAuth`, `requireOrgAdmin`, `429` rate limiting, security headers.
  - Auth flows: `/signup`, `/login`, `/forgot-password`, `/reset-password`, Google/GitHub OAuth redirect wiring, DPDP `GET /api/account/export` & `DELETE /api/account`.
  - AWS read-only `STS AssumeRole` (`ExternalId`, 900s TTL), CloudFormation YAML generation/validation, Seed Top 10 deterministic checks, Terraform/CLI snippets, `Verify Fix`.
  - 1-Click Website Security Audit + side-by-side Malware/Magecart Skimmer scanner (`Free` locked, instant unlock on `Seed+`).
  - Razorpay Order creation, signature verification (with order-notes anti-tampering), and webhook HMAC + replay protection.
  - Resend welcome email sender (`sendPaidOnboardingEmail`) and Slack webhook alerts + Weekly Founder Digest.
- **Not Yet Implemented in Code (External App/Credentials Alone Won't Enable These):**
  - **GitHub PR Auto-Fixes (`GithubAutomationPage.tsx`):** Pre-Deploy Terraform Guard (`POST /api/fix/analyze-terraform`) works today, **but** GitHub App OAuth installation, repo selection, and automated PR creation are **not** yet implemented in `backend/`.
  - **Razorpay Recurring Subscriptions (`POST /v1/subscriptions`):** `backend/src/routes/billing.ts` currently creates one-time **Orders** (`POST /v1/orders`). Switching to auto-renewing Razorpay Subscriptions requires adding a subscription creation route if recurring auto-charge is desired.
  - **Auto-Provisioning Trigger on Checkout:** `provisionPaidUserAndOrg` (`backend/src/services/accountProvisioning.ts`) is implemented, but paid-checkout-from-marketing → `provisionPaidUserAndOrg` still uses the Early Access modal in production (`PricingPage.jsx`) until Razorpay Checkout is wired live.
  - **Distributed Rate Limiter / Webhook Store:** `security.ts` and `billing.ts` use in-memory stores (fine for single-instance testing; requires Redis/Postgres backing for multi-instance production).

---

## 2. Complete External Service Inventory

| Service | Used by Code? | Purpose in Securiq | Status |
|---|---|---|---|
| **Supabase (Auth + PostgreSQL)** | **Yes** (`backend`, `apps/dashboard`, `src/`) | User auth, JWT verification, PostgreSQL DB, RLS tenant isolation | **P0** |
| **AWS (STS + Read-Only APIs)** | **Yes** (`backend/src/config/awsClient.ts`, collectors) | Cross-account `AssumeRole` + IAM/S3/EC2/RDS/CloudTrail scanning | **P0** (for AWS flows) |
| **Vercel (Frontend Hosting + `/api/*`)** | **Yes** (`vercel.json`, `apps/dashboard/vercel.json`, `api/`) | Hosts `securiq.co`, `app.securiq.co`, `trust.securiq.co`, and serverless `api/` | **P1** |
| **Resend (Transactional Email)** | **Yes** (`backend/src/services/emailService.ts`) | Sends paid onboarding credentials email; optional Supabase SMTP | **P1** (P2 if testing Free only) |
| **Razorpay (Payments)** | **Yes** (`backend/src/routes/billing.ts`, `api/razorpay/*`) | Order creation, checkout signature verification, webhook plan sync | **P1** |
| **Formspree (`mnpvdvda`)** | **Yes** (`src/components/EarlyAccessModal.jsx`) | Receives early-access waitlist submissions in production | **P1** |
| **Sentry & GA4** | **Yes** (`src/lib/sentry.ts`, `src/lib/analytics.ts`) | Marketing error reporting (Sentry DSN) & consent-gated GA4 (`G-7WK5E5YY8B`) | **P3** (Hardcoded IDs, active on Vercel `production`) |
| **OpenAI-Compatible LLM** | **Optional** (`backend/src/intelligence/aiProvider.ts`) | Optional enrichment; falls back to deterministic explanations if unset | **P2** |
| **Slack Incoming Webhooks** | **Customer-supplied** (`organizations.slack_webhook_url`) | Critical regression alerts & Weekly Founder Digest | **P2** |
| **GitHub App / OAuth** | **Auth OAuth only via Supabase; PR App NOT built** | Login OAuth via Supabase; automated PR creation is roadmap | **P2** |

---

## 3. Exhaustive Environment Variable Inventory

*Every variable below was verified via codebase search (`process.env.*` / `import.meta.env.*`).*

| Variable | Service | Purpose | Required? | Used in | Safe for Frontend? | Obtain From |
|---|---|---|---|---|---|---|
| `VITE_SUPABASE_URL` | Supabase | Frontend Supabase project URL | **P0** | `apps/dashboard`, root `.env` | Yes | Supabase → Project Settings → API |
| `VITE_SUPABASE_ANON_KEY` | Supabase | Frontend Supabase anon/publishable key | **P0** | `apps/dashboard`, root `.env` | Yes | Supabase → Project Settings → API |
| `VITE_API_BASE_URL` | Backend API | Dashboard API base (`http://localhost:6002` / `https://api.securiq.co`) | **P0** | `apps/dashboard/src/api/client.ts` | Yes | Your backend host URL |
| `VITE_MARKETING_URL` | Routing | Back-to-site & `/terms` link (`http://localhost:6001` / `https://securiq.co`) | **P0** | `apps/dashboard/src/Login.tsx` | Yes | Marketing URL |
| `VITE_APP_URL` | Routing | Dev redirect from pricing to dashboard (`http://localhost:5173`) | **P0** | `src/pages/PricingPage.jsx` | Yes | Dashboard URL |
| `VITE_VERCEL_ENV` | Vercel / Sentry / GA4 | Distinguishes `production` vs `preview` vs `local` | **P1** | `src/lib/sentry.ts`, `src/lib/analytics.ts` | Yes | Auto-injected by Vercel (prefix `VITE_`) |
| `PORT` | Express | Backend HTTP port (default `6002`) | **P0** | `backend/src/app.ts` | No (Backend) | Config (`6002`) |
| `FRONTEND_URL` | CORS / Provisioning | Comma-separated allowed CORS origins | **P0** | `backend/src/app.ts`, `accountProvisioning.ts` | No (Backend) | `http://localhost:5173,http://localhost:6001` |
| `APP_PUBLIC_URL` | Provisioning | Public dashboard URL in welcome emails (`https://app.securiq.co`) | **P1** | `backend/src/services/accountProvisioning.ts` | No (Backend) | Dashboard URL *(missing from `.env.example`!)* |
| `SUPABASE_URL` | Supabase | Backend Supabase project URL | **P0** | `backend/src/config/supabase.ts` | No (Backend) | Supabase → Project Settings → API |
| `SUPABASE_ANON_KEY` | Supabase | Backend JWT verification client key | **P0** | `backend/src/config/supabase.ts` | No (Backend) | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase | Admin DB access (bypasses RLS) — **SECRET** | **P0** | `backend/src/config/supabase.ts` | **NEVER** | Supabase → Project Settings → API |
| `SECURIQ_AWS_ACCOUNT_ID` | AWS | 12-digit Control Plane Account ID in CloudFormation trust policy | **P0** (AWS) | `backend/src/routes/awsAccounts.ts` | No (Backend) | AWS Account Settings |
| `AWS_REGION` | AWS | Default AWS SDK region (default `us-east-1`) | **P0** (AWS) | `awsClient.ts`, `awsAdapter.ts`, `scanService.ts` | No (Backend) | AWS Region |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | AWS | Standard AWS SDK v3 credentials for `sts:AssumeRole` (or IAM role on host) — **SECRET** | **P0** (AWS) | AWS SDK v3 (`STSClient`) | **NEVER** | AWS IAM *(missing from `.env.example`!)* |
| `SECURIQ_EVENT_INGESTION_SECRET` | EventBridge | Shared secret for `x-securiq-event-secret` header — **SECRET** | **P2** | `backend/src/monitoring/eventIngestion.ts` | **NEVER** | Generate 32+ char random string *(missing from `.env.example`!)* |
| `RESEND_API_KEY` | Resend | Sends paid onboarding emails — **SECRET** | **P1** | `backend/src/services/emailService.ts` | **NEVER** | Resend Dashboard → API Keys *(missing from `.env.example`!)* |
| `EMAIL_FROM` | Resend | Sender header (default `Securiq <onboarding@securiq.co>`) | **P1** | `backend/src/services/emailService.ts` | No (Backend) | Verified Resend domain *(missing from `.env.example`!)* |
| `RAZORPAY_KEY_ID` | Razorpay | Merchant Key ID (`rzp_test_...` / `rzp_live_...`) | **P1** | `backend/src/routes/billing.ts`, `api/razorpay/*` | Public ID only | Razorpay Dashboard → API Keys |
| `RAZORPAY_KEY_SECRET` | Razorpay | Order/signature verification secret — **SECRET** | **P1** | `backend/src/routes/billing.ts`, `api/razorpay/*` | **NEVER** | Razorpay Dashboard → API Keys |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay | Webhook HMAC verification secret — **SECRET** | **P1** | `backend/src/routes/billing.ts`, `api/razorpay/webhook.js` | **NEVER** | Razorpay Dashboard → Webhooks |
| `ADMIN_API_KEY` | Marketing API | Protects `POST /api/admin/pricing` — **SECRET** | **P2** | `api/admin/pricing.js` | **NEVER** | Generate random admin secret *(missing from `.env.example`!)* |
| `AI_API_URL` / `AI_API_KEY` / `AI_MODEL` | Optional LLM | Optional AI explanation enrichment — **SECRET** | **P2** | `backend/src/intelligence/aiProvider.ts` | **NEVER** | OpenAI-compatible provider *(missing from `.env.example`!)* |
| `DISABLE_BACKGROUND_ORCHESTRATOR` / `RECONCILIATION_POLL_MS` | Worker | Disables or tunes 15-min reconciliation loop | **P3** | `backend/src/monitoring/monitoringOrchestrator.ts` | No (Backend) | Config (`true` or ms) |

---

## 4. Database & Supabase Setup (Exact Order)

1. **Create Supabase Project** (separate projects for `staging/test` and `production`).
2. **Run SQL Migrations in Supabase → SQL Editor in exact order:**
   - [ ] `backend/supabase/migrations/001_initial_schema.sql` (`pgcrypto` extension, `organizations`, `organization_members`, `aws_accounts`, `scan_runs`, `compliance_rules`, `findings`, `is_org_member()`, RLS)
   - [ ] `backend/supabase/migrations/002_autonomous_engineer_schema.sql` (`cloud_assets`, `asset_relationships`, `monitoring_events`, `finding_events`, `investigations`, `audit_logs`, monitoring & lifecycle columns)
   - [ ] `backend/supabase/migrations/003_website_security_audit.sql` (`website_audits` table + RLS)
   - [ ] `backend/supabase/migrations/004_trust_directory.sql` (`trust_directory_listed` column)
   - [ ] `backend/supabase/migrations/005_security_hardening.sql` (`is_org_admin()` + composite performance indexes)
3. **Seed `compliance_rules` Check:** Verify `compliance_rules` has rows for `IAM-01..03`, `S3-01..02`, `EC2-01..02`, `RDS-01..02`, `LOG-01` before running AWS scans (foreign key on `findings.rule_id`).
4. **Authentication Settings (Supabase → Authentication):**
   - [ ] **Providers → Email:** Enabled. Toggle **OFF** *Confirm email* for local manual testing (toggle **ON** for production with SMTP).
   - [ ] **Providers → Google / GitHub (if testing OAuth):** Add Client ID & Secret from Google Cloud / GitHub OAuth App.
   - [ ] **URL Configuration:** Site URL `http://localhost:5173` (prod: `https://app.securiq.co`); Redirect URLs: `http://localhost:5173/**`, `https://app.securiq.co/**`.
   - [ ] **SMTP Settings (Production P1):** Configure Resend SMTP (`smtp.resend.com`, port `465`, user `resend`, pass `RESEND_API_KEY`) so Forgot Password emails deliver reliably.

---

## 5. AWS Setup Instructions

### A. Securiq Control Plane (Your AWS Account — Required for Live AWS Scans)
- [ ] Create/identify your Securiq AWS Control Plane account (`SECURIQ_AWS_ACCOUNT_ID`).
- [ ] Create an IAM user or ECS/EC2/Lambda execution role with permission **only** to call `sts:AssumeRole` on customer roles (`Resource: arn:aws:iam::*:role/Securiq*` or `*` with `sts:ExternalId` condition).
- [ ] Provide `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY` (local dev) or attached IAM Role (production) to `backend/`.

### B. Customer AWS Test Account (For Manual Testing)
- [ ] Open `/onboarding` or `/connect`, copy the server-generated `ExternalId`, and click **Launch Read-Only Stack in AWS**.
- [ ] Deploy the CloudFormation stack (attaches read-only `SecurityAudit` + `ViewOnlyAccess` with `sts:ExternalId` condition; **no write permissions**).
- [ ] *(Optional P2)* Configure an EventBridge Rule forwarding `AWS API Call via CloudTrail` to `POST https://<api-host>/api/monitoring/events/ingest` with `x-securiq-event-secret`.

---

## 6. Resend, Razorpay & Vercel Setup

### Resend (P1)
- [ ] Create Resend account → **Domains → Add Domain** (`securiq.co`) → add SPF, DKIM, and DMARC DNS records → verify domain.
- [ ] Create API key (`Sending access`) → set `RESEND_API_KEY` and `EMAIL_FROM=Securiq <onboarding@securiq.co>` in `backend/.env`.

### Razorpay (P1)
- [ ] Switch Razorpay Dashboard to **Test Mode** → **Account & Settings → API Keys** → generate `RAZORPAY_KEY_ID` (`rzp_test_...`) & `RAZORPAY_KEY_SECRET`.
- [ ] **Webhooks → + Add New Webhook**: URL `https://<api-host>/api/billing/webhook`, Secret → `RAZORPAY_WEBHOOK_SECRET`, Events: `payment.captured`, `subscription.charged`, `subscription.cancelled`.
- [ ] Enable **International Payments (USD)** in Razorpay before testing non-INR checkout.

### Vercel & Backend Hosting (P1)
- [ ] **Marketing Project (`securiq.co`):** Root `.`, Build `npm run build:marketing`, Output `dist`, `vercel.json` handles SPA + CSP headers (`connect-src` allows `api.country.is`, `api.razorpay.com`, `formspree.io`, GA4, Sentry).
- [ ] **Dashboard Project (`app.securiq.co` & `trust.securiq.co`):** Root `apps/dashboard`, Build `npm run build`, Output `apps/dashboard/dist`, `apps/dashboard/vercel.json` handles SPA rewrites.
- [ ] **Backend (`api.securiq.co`):** Deploy `backend/` to a persistent Node host (Render, Railway, Fly.io, AWS ECS) — **not** Vercel Serverless — because `monitoringOrchestrator.ts` runs a persistent background polling loop and `awsAdapter` runs multi-region AWS SDK calls.

---

## 7. DNS Records Inventory

| Record Type | Host / Name | Expected Value | Service | Purpose | Priority |
|---|---|---|---|---|---|
| `A` / `CNAME` | `@` / `www` | Obtain from Vercel (`cname.vercel-dns.com` / `76.76.21.21`) | Vercel | Marketing site `securiq.co` | **P1** |
| `CNAME` | `app` | `cname.vercel-dns.com` (from Vercel) | Vercel | SaaS Dashboard `app.securiq.co` | **P1** |
| `CNAME` | `trust` | `cname.vercel-dns.com` (from Vercel) | Vercel | Hosted Trust Center `trust.securiq.co` | **P1** |
| `CNAME` / `A` | `api` | Obtain from backend host (Render/Railway/ALB) | Backend API | Express API `api.securiq.co` | **P1** |
| `TXT` | `securiq.co` (or send subdomain) | Obtain from Resend (`v=spf1 include:amazonses.com ...`) | Resend | SPF email authentication | **P1** |
| `TXT` / `CNAME` | `resend._domainkey` (or 3 DKIM records) | Obtain from Resend | Resend | DKIM email signing | **P1** |
| `TXT` | `_dmarc` | `v=DMARC1; p=quarantine; rua=mailto:security@securiq.co` | Email / DNS | DMARC anti-spoofing policy | **P1** |

---

## 8. Implemented Webhooks & Callbacks

| Provider | Endpoint / URL | Method | Verification & Secret | Expected Events | Idempotency |
|---|---|---|---|---|---|
| **Razorpay** | `/api/billing/webhook` (Backend) | `POST` | `x-razorpay-signature` HMAC-SHA256 (`RAZORPAY_WEBHOOK_SECRET`) | `payment.captured`, `subscription.charged`, `subscription.cancelled` | `x-razorpay-event-id` (`processedWebhookEvents` Set) |
| **Razorpay (Serverless)** | `/api/razorpay/webhook` (Vercel root) | `POST` | `x-razorpay-signature` (`RAZORPAY_WEBHOOK_SECRET`) | Order/payment webhook events | Event verification |
| **AWS EventBridge** | `/api/monitoring/events/ingest` (Backend) | `POST` | `x-securiq-event-secret` timing-safe (`SECURIQ_EVENT_INGESTION_SECRET`) | `AWS API Call via CloudTrail` | DB `UNIQUE(aws_account_id, provider_event_id)` |
| **Supabase Auth** | `http://localhost:5173/onboarding`, `/reset-password` | `GET` (redirect) | Supabase JWT / PKCE | OAuth & Password Reset callbacks | N/A |

---

## 9. Master Priority Checklist (P0 → P3)

### P0 — Mandatory Before Manual Testing Starts
- [ ] Run SQL migrations `001`–`005` in Supabase SQL Editor and verify `compliance_rules` table is seeded.
- [ ] Turn **OFF** *Confirm email* in Supabase Auth (or configure SMTP) and add `http://localhost:5173/**` to Redirect URLs.
- [ ] Populate `.env`, `apps/dashboard/.env`, and `backend/.env` with valid Supabase URL/keys, `PORT=6002`, `FRONTEND_URL`.
- [ ] *(If testing AWS)* Set `SECURIQ_AWS_ACCOUNT_ID` + AWS control-plane IAM credentials in `backend/.env` and have a test AWS account ready.
- [ ] Start all services with `npm run start:all` and verify `http://localhost:6002/health` returns `{"ok":true}`.

### P1 — Mandatory Before Production Launch
- [ ] Create separate Production Supabase project and apply `001`–`005` migrations.
- [ ] Deploy Marketing (`securiq.co`), Dashboard (`app.securiq.co` + `trust.securiq.co`), and Backend (`api.securiq.co`) with production env vars.
- [ ] Verify Resend domain (`SPF`, `DKIM`, `DMARC`) and configure Supabase Custom SMTP + `RESEND_API_KEY`.
- [ ] Configure Razorpay Live keys, webhook URL, and International Payments activation.
- [ ] Legal/owner sign-off on Privacy Policy, Terms, Refund Policy, Grievance Officer details, and GST/tax treatment.

### P2 — Optional / Conditional Features
- [ ] Set `SECURIQ_EVENT_INGESTION_SECRET` + AWS EventBridge rule for real-time event monitoring.
- [ ] Set `AI_API_URL` + `AI_API_KEY` if external LLM enrichment is desired (deterministic mode works without it).
- [ ] Configure Slack incoming webhook inside `/integrations/slack` (Seed+ feature).
- [ ] Set `ADMIN_API_KEY` if using `/api/admin/pricing`.

### P3 — Recommended Operational Improvements
- [ ] Move in-memory `createRateLimiter` (`security.ts`) and `processedWebhookEvents` (`billing.ts`) to Redis/Postgres before multi-instance backend scaling.
- [ ] Enable Supabase automated daily backups and Vercel `VITE_VERCEL_ENV` production/preview separation.

---

## 10. Information Requiring Securiq Owner Decisions
1. **Legal Entity & Grievance Officer:** Confirm registered Indian entity address, support email, and Grievance Officer contact in `src/data/policies.js`.
2. **Billing Model:** Confirm whether Seed/Scale will stay on Razorpay **Orders** (currently implemented) or switch to **Subscriptions** (auto-renewing).
3. **Resend Domain & SMTP:** Confirm who controls DNS for `securiq.co` to add Resend SPF/DKIM/Vercel CNAME records.
4. **Control Plane AWS Account:** Confirm which 12-digit AWS account ID will act as `SECURIQ_AWS_ACCOUNT_ID`.
