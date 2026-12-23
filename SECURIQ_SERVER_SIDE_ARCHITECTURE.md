# Securiq Server-Side Architecture

## 1. Architectural Rule
All application state, authorization, subscription entitlements, AWS credentials, and persistent business records reside server-side in Supabase Postgres and the Express backend (`backend/src`). The browser (`apps/dashboard`) acts strictly as a presentation layer using React in-memory state and authenticated API requests.

## 2. Authentication & Session Flow
- **Customer Dashboard (`apps/dashboard`):** Uses Supabase Auth JWTs passed via `Authorization: Bearer <access_token>` and organization context via `x-org-id` (`apps/dashboard/src/api/client.ts`).
- **Admin Console (`apps/admin-console`):** Uses WebAuthn passkeys verified server-side and an HttpOnly signed session cookie (`api/auth/session.js`).
- **Backend Verification:** Every protected route invokes `requireAuth` (`backend/src/middleware/auth.ts`), verifies the token via Supabase Auth, and validates organization membership and role via `authorizeOrganization` / `requireOrgAdmin`.

## 3. State Persistence Mapping
| State Domain | Storage Location | API / Mechanism |
|---|---|---|
| User Profile & Onboarding Step | Supabase Auth metadata + `organizations` table | `supabase.auth.updateUser` + `PATCH /api/organizations/onboarding` |
| Active Organization Selection | React state (initialized from `/api/organizations`) | `GET /api/organizations` |
| AWS Accounts & STS ExternalIds | `aws_accounts` table (encrypted/server-side only) | `/api/aws/*` |
| Security Scans & Findings | `scan_runs`, `findings` tables | `/api/scan/*`, `/api/findings/*` |
| Monitoring Jobs & Security Events | `monitoring_jobs`, `security_events` tables | `/api/monitoring/*` |
| Website Audits | `website_audits` table | `/api/website-audit/*` |
| Plan, Trial & Billing Entitlements | `organizations`, `billing_subscriptions`, `payment_webhook_events` | `backend/src/billing/entitlements/index.ts`, `/api/billing/*` |
| API Keys & Webhooks | `api_keys` (SHA-256 hashed), `webhooks` | `/api/api-keys/*`, `/api/webhooks/*` |

## 4. Browser Storage Elimination
`apps/dashboard/src` has **0** calls to `localStorage`, `sessionStorage`, `indexedDB`, or `document.cookie`, enforced continuously by `backend/tests/qa_architecture.test.mjs`.
