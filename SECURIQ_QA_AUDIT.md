# Securiq Software Engineering QA Audit

**Audit Date:** 2026-12-23
**Repository:** `e:\securiq` (`main`)

## 1. Architecture Inventory
- **Marketing Site (`/`):** React + Vite (`src/`, built via `npm run build:marketing`).
- **Customer Dashboard (`/apps/dashboard`):** React + Vite (`apps/dashboard/src/`, built via `npm run build:dashboard`). Communicates with backend via authenticated `Authorization: Bearer <token>` and `x-org-id` headers (`apps/dashboard/src/api/client.ts`).
- **Admin Console (`/apps/admin-console`):** React + Vite (`apps/admin-console/src/`, built via `npm run build:admin`) with Vercel Edge/Serverless session verification (`api/auth/session.js`).
- **Backend API (`/backend`):** Node.js + Express + TypeScript (`backend/src/app.ts`, built via `tsc`, compiled to `backend/dist/`). Uses Supabase Postgres + Auth, AWS SDK (`STS AssumeRole`), Razorpay billing, Resend email, and Upstash Redis rate limiting (with in-memory fallback).

## 2. Browser Storage & Client-Side State Audit
Scanned `apps/dashboard/src` and `apps/admin-console/src` for `localStorage`, `sessionStorage`, `indexedDB`, and `document.cookie`:

| Location | Key / Usage | Classification | Action Taken |
|---|---|---|---|
| `apps/dashboard/src/context/AuthContext.tsx` | `securiq-app-active-org` (`localStorage`) | Prohibited application state persistence | **Removed**; active org is held in React state and derived from `/api/organizations` on load. |
| `apps/dashboard/src/pages/WebsiteAuditPage.tsx` | `securiq_guest_website_audits_v1` (`localStorage`) | Prohibited business data persistence | **Removed**; audit history is loaded exclusively from `/api/website-audit/history`. |
| `apps/dashboard/src/pages/Dashboard.tsx` | `securiq_guest_website_audits_v1` (`localStorage`) | Prohibited business data persistence | **Removed**; latest audit is loaded exclusively from authenticated server endpoints. |
| `apps/dashboard/src/pages/OnboardingPage.tsx` | `securiq_onboarding_step_v1` (`localStorage`) | Prohibited workflow state persistence | **Removed**; step initializes from `user?.user_metadata?.onboarding_step` and persists via `supabase.auth.updateUser` + `PATCH /api/organizations/onboarding`. |
| `apps/admin-console/src/lib/ThemeContext.jsx` | Theme preference (`localStorage`) | Pure UI theme preference | Documented (non-sensitive UI preference). |
| `apps/admin-console/src/lib/supabase.js` | Supabase auth adapter (`sessionStorage`) | Auth client storage adapter | Documented; admin console backend session cookie is verified server-side via `api/auth/session.js`. |

## 3. Security & Entitlement Audit Summary
- **Multi-Tenant Isolation:** Row-Level Security (RLS) policies and helper functions hardened in `backend/supabase/migrations/010_security_remediation.sql` (previously applied/committed). Backend routes validate `requireAuth` and `authorizeOrganization` / `requireOrgAdmin`.
- **Plan Entitlements (Seed vs Scale):** Centralized in `backend/src/billing/entitlements/index.ts`. Enforces Seed (₹12,499/mo, max 3 AWS accounts, manual scans only) vs Scale (₹32,999/mo, max 5 AWS accounts, automated monitoring, API keys, webhooks) and 7-day trial expiration server-side.
- **AWS Cross-Account Trust:** Uses `STS AssumeRole` with `ExternalId` and `sts:GetCallerIdentity` verification (`backend/src/aws/awsClient.ts`).
- **SSRF & Webhook Security:** Blocks loopback, metadata (`169.254.169.254`), RFC1918, CGNAT, ULA, IPv4-mapped IPv6, and credentialed URLs; signs payloads with HMAC-SHA256 and enforces 3x retry (`backend/src/routes/webhooks.ts`, `backend/src/routes/websiteAudit.ts`).
- **Input & Payload Hardening:** `express.json({ limit: '256kb' })`, malformed JSON returns `400`, oversized payload returns `413` without stack trace, `X-Powered-By` disabled, `X-Request-Id` attached, security headers (`HSTS`, `CSP`, `Permissions-Policy`) enforced (`backend/src/app.ts`).

## 4. Remaining Gaps Requiring Live External Credentials
- Live 2-user cross-tenant RLS integration tests against a live Supabase project.
- Live AWS `STS AssumeRole` integration test against a real AWS IAM role.
- Live Razorpay sandbox webhook signature end-to-end delivery test.
- Live Resend email delivery test with a verified sending domain.
