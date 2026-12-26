# Securiq Launch Hardening Plan

**Branch:** `launch-hardening`
**Date:** 2026-12-26
**Baseline:** `f5f8e63`

## 1. Architecture & Stack Map
- **Marketing Site (`/`):** React + Vite SPA (`src/`), deployed on Vercel (`securiq.co` / `staging` -> `testing-98349829348.securiq.co`).
- **Customer Dashboard (`apps/dashboard`):** React + Vite SPA (`app.securiq.co`), authenticated via Supabase Auth Bearer JWT + `x-org-id`, zero browser storage, 60-min inactivity auto-logout.
- **Admin Console (`apps/admin-console` + `api/`):** React + Vite SPA (`ops.securiq.co`) + Vercel serverless functions (`api/auth/session.js`, `api/owner.js`, `api/feedback.js`, `api/razorpay/*`, `api/trials/activate.js`).
- **Backend API (`backend/`):** Node.js + Express + TypeScript (`backend/src/app.ts`), deployed on Render, backed by Supabase Postgres (migrations `001`–`013`), AWS SDK (`STS AssumeRole`), Razorpay, Resend, and Upstash Redis.
- **Background Jobs:** `monitoringOrchestrator.ts` (`monitoring_jobs` table) + Scale real-time EventBridge ingestion (`eventIngestion.ts` + `realtimeBus.ts` + `/api/monitoring/stream`).

## 2. Threat Model & Discovery Checklist
- [x] **Branch & Safety Rules:** Working on `launch-hardening`; local/test verification only.
- [x] **Phase 0 Discovery:** Mapped routes, roles (`owner`, `admin`, `member`), migrations (`001`–`013`), and serverless handlers (`api/*`).
- [ ] **Finding LH-01 (`api/feedback.js`):** Enforce CSRF `sec-fetch-site` check and verify `Authorization: Bearer` JWT to derive `userId`/`userEmail` server-side instead of trusting client-supplied `body.userId`.
- [ ] **Finding LH-02 (`backend/src/routes/findings.ts`, `assets.ts`):** Cap unbounded `findings`, `cloud_assets`, and `asset_relationships` DB queries with bounded `.limit(...)` to prevent memory/DB exhaustion.
- [ ] **Finding LH-03 (`api/razorpay/create-order.js`):** Add rate limiting (`checkRateLimit`) and safe malformed-JSON `try/catch` (`400`) to prevent unhandled `500` stack-trace errors and order-creation abuse.
- [ ] **Phase 2 & 3 Verification:** Add regression tests, run full `npm test`, `npm run lint:dashboard`, `npm run typecheck`, `npm run build:all`, `npm audit --omit=dev` across all 4 workspaces, and produce `LAUNCH_REPORT.md`.
