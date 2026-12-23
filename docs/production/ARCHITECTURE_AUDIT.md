# Securiq Architecture Audit

## 1. System Topology
- **Marketing (`src/`):** React + Vite static SPA.
- **Customer Dashboard (`apps/dashboard/src/`):** React + Vite SPA communicating exclusively with Express backend (`/api/*`) using Supabase Bearer JWT + `x-org-id`.
- **Admin Console (`apps/admin-console/src/`):** React + Vite SPA backed by Vercel serverless WebAuthn session verification (`api/auth/session.js`).
- **Backend (`backend/src/`):** Node.js + Express + TypeScript (`app.ts`), Supabase Postgres/Auth, AWS SDK (`STS AssumeRole`), Razorpay, Resend, Upstash Redis.

## 2. Server-Side Persistence Verification
- **Customer Dashboard (`apps/dashboard/src/`):** **0** `localStorage`, `sessionStorage`, `indexedDB`, or `document.cookie` calls (enforced by `backend/tests/qa_architecture.test.mjs`).
  - Active org selection: React state initialized from `GET /api/organizations`.
  - Onboarding progress: Stored in Supabase Auth user metadata + `PATCH /api/organizations/onboarding`.
  - Website audit history: Loaded from `GET /api/website-audit/history`.
- **Admin Console (`apps/admin-console/src/`):** Uses `localStorage` only for UI dark/light theme (`ThemeContext.jsx`) and `sessionStorage` for Supabase auth adapter / passkey verification UI flag (`LoginModal.jsx`), while actual admin authorization is enforced server-side via HttpOnly signed session cookies (`api/auth/session.js`).

## 3. Lifecycle & Operability
- Health & Readiness: `GET /health` and `GET /ready` in `backend/src/app.ts`.
- Graceful Shutdown: `SIGTERM` and `SIGINT` handlers close the HTTP server cleanly with a 10s force-exit safeguard.
